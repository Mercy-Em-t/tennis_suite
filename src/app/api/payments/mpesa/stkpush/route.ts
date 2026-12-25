import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';
import { checkoutLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { parseJsonBody } from '@/lib/http/parse-json';
import { MpesaStkPushInputSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await checkoutLimiter.limit(`stkpush:${ip}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many payment requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const authResult = await requireAuth();
    if (authResult instanceof NextResponse) return authResult;

    const gatewayApiKey = process.env.GATEWAY_API_KEY;
    if (!gatewayApiKey) {
      return NextResponse.json(
        { error: 'Payment gateway is not configured.' },
        { status: 503 }
      );
    }

    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = MpesaStkPushInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing or invalid payment fields.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { phoneNumber, tournamentId, name, categories, email } = parsed.data;

    const tournament = await prisma.tournament.findFirst({
      where: { OR: [{ id: tournamentId }, { slug: tournamentId }] },
      select: { id: true, name: true, registrationFee: true },
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
    }

    if (!tournament.registrationFee || tournament.registrationFee <= 0) {
      return NextResponse.json(
        { error: 'Tournament registration fee is not configured.' },
        { status: 400 }
      );
    }

    const authoritativeAmount = tournament.registrationFee;
    const sourceReference = randomBytes(6).toString('hex').toUpperCase();
    const appBaseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://sports.tmsavannah.com').replace(
      /\/+$/,
      ''
    );

    const gatewayRes = await fetch('https://pay.tmsavannah.com/api/mpesa-initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gatewayApiKey}`,
      },
      body: JSON.stringify({
        source_app: 'sports',
        source_reference: sourceReference,
        amount: authoritativeAmount,
        phone_number: phoneNumber,
        webhook_url: `${appBaseUrl}/api/payments/mpesa/callback`,
        customer_email: email,
      }),
    });

    const mpesaRes = await gatewayRes.json();
    if (!gatewayRes.ok || !mpesaRes.success) {
      throw new Error(mpesaRes.error || mpesaRes.message || 'Gateway STK Push failed');
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount: authoritativeAmount,
        phoneNumber,
        merchantRequestId: mpesaRes.MerchantRequestID,
        checkoutRequestId: mpesaRes.CheckoutRequestID,
        sourceReference,
        tournamentId: tournament.id,
        teamName: name,
        categories: JSON.stringify({ list: categories, email }),
      },
    });

    return NextResponse.json({
      success: true,
      checkoutRequestId: mpesaRes.CheckoutRequestID,
      transactionId: transaction.id,
    });
  } catch (error: any) {
    console.error('[stkpush]', error);
    return NextResponse.json({ error: error.message || 'STK Push failed' }, { status: 500 });
  }
}
