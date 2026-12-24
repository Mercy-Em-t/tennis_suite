import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkoutLimiter, getIpIdentifier } from '@/lib/rate-limit';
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

    const gatewayApiKey = process.env.GATEWAY_API_KEY;
    if (!gatewayApiKey) {
      return NextResponse.json(
        { error: 'Payment gateway is not configured.' },
        { status: 503 }
      );
    }

    const rawBody = await request.json();
    const parsed = MpesaStkPushInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing or invalid payment fields.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { phoneNumber, amount, tournamentId, name, categories, email } = parsed.data;
    const accountRef = name.substring(0, 12).replace(/[^a-zA-Z0-9]/g, '');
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
        source_reference: accountRef,
        amount,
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
        amount,
        phoneNumber,
        merchantRequestId: mpesaRes.MerchantRequestID,
        checkoutRequestId: mpesaRes.CheckoutRequestID,
        tournamentId,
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
