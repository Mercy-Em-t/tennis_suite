import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTemplateEmail } from '@/lib/mail/dispatch';
import { parseJsonBody } from '@/lib/http/parse-json';
import {
  MpesaCallbackPayloadSchema,
  safeParseTransactionCategories,
} from '@/lib/schemas';

const PLATFORM_FEE_RATE = 0.05;

export async function POST(request: Request) {
  try {
    // Verify Gateway Webhook Secret (fail closed if env var is unset)
    const webhookSecret = process.env.GATEWAY_WEBHOOK_SECRET;
    const authHeader = request.headers.get('authorization');
    if (!webhookSecret || authHeader !== `Bearer ${webhookSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid JSON payload' }, { status: 400 });
    }
    const rawBody = bodyResult.data;
    const parsed = MpesaCallbackPayloadSchema.safeParse(rawBody);

    if (!parsed.success) {
      console.error('Invalid Gateway Callback Payload', parsed.error.flatten());
      return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid Payload' });
    }

    const { status, mpesa_receipt, source_reference } = parsed.data;
    const isSuccess = status === 'COMPLETED';

    // Exact correlation via unique sourceReference (or checkoutRequestId fallback)
    const transaction = await prisma.transaction.findFirst({
      where: {
        OR: [
          { sourceReference: source_reference },
          { checkoutRequestId: source_reference },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!transaction) {
      console.warn('Callback received for unknown source_reference', source_reference);
      return NextResponse.json({
        ResultCode: 0,
        ResultDesc: 'Accepted but transaction not found',
      });
    }

    const catData = safeParseTransactionCategories(transaction.categories);
    const categoriesList = catData.list.length > 0 ? catData.list : ['Open'];

    // Atomically transition transaction status and create registered Team(s) + LedgerEntry rows
    const processed = await prisma.$transaction(async (tx) => {
      const updated = await tx.transaction.updateMany({
        where: {
          id: transaction.id,
          status: { not: 'COMPLETED' },
        },
        data: {
          status: isSuccess ? 'COMPLETED' : 'FAILED',
          mpesaReceiptNumber: mpesa_receipt ?? null,
        },
      });

      // Duplicate/replayed callback for an already COMPLETED transaction -> idempotent no-op
      if (updated.count !== 1 || !isSuccess) {
        return false;
      }

      const perTeamGrossBase = Math.floor(transaction.amount / categoriesList.length);
      const remainder = transaction.amount - perTeamGrossBase * categoriesList.length;

      for (let i = 0; i < categoriesList.length; i++) {
        const cat = categoriesList[i];
        const grossAmount = perTeamGrossBase + (i === 0 ? remainder : 0);
        const platformFee = Math.round(grossAmount * PLATFORM_FEE_RATE);
        const hostPayout = grossAmount - platformFee;

        const team = await tx.team.create({
          data: {
            franchiseName: transaction.teamName,
            tournamentId: transaction.tournamentId,
            status: 'ACTIVE',
            paymentStatus: 'REGISTERED',
            categories: JSON.stringify([cat]),
          },
        });

        await tx.ledgerEntry.create({
          data: {
            tournamentId: transaction.tournamentId,
            teamId: team.id,
            grossAmount,
            platformFee,
            hostPayout,
          },
        });
      }

      return true;
    });

    if (processed && catData.email) {
      try {
        const tournament = await prisma.tournament.findUnique({
          where: { id: transaction.tournamentId },
        });
        await sendTemplateEmail({
          to: catData.email,
          template: 'registration_success',
          variables: {
            team_name: transaction.teamName,
            tournament_name: tournament?.name || 'Tournament',
            cta_url: `https://sports.tmsavannah.com/tournaments/${tournament?.id}`,
            cta_label: 'View Tournament',
          },
        });
        console.log(`[MPESA CALLBACK] Registration email sent to ${catData.email}`);
      } catch (emailErr) {
        console.error('Failed to send registration email:', emailErr);
      }
    }

    // Safaricom requires this exact JSON response format to acknowledge receipt
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: 'Accepted',
    });
  } catch (error) {
    console.error('[mpesa/callback] error', error);
    return NextResponse.json(
      { ResultCode: 1, ResultDesc: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
