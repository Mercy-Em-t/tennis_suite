import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { matchEventEmitter } from '@/lib/eventEmitter';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy', {
  apiVersion: '2026-06-24.dahlia',
});

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  if (!webhookSecret) {
    if (process.env.NODE_ENV !== 'development') {
      return NextResponse.json(
        { error: 'Stripe webhook secret is not configured' },
        { status: 503 }
      );
    }
    console.warn('Bypassing Stripe signature verification in development (no secret set).');
    try {
      event = JSON.parse(body) as Stripe.Event;
    } catch {
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
    }
  } else {
    if (!sig) {
      return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
    }
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Webhook signature error';
      console.error(`Webhook Error: ${message}`);
      return NextResponse.json({ error: `Webhook Error: ${message}` }, { status: 400 });
    }
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    const teamId = session.metadata?.teamId;
    const tournamentId = session.metadata?.tournamentId;
    const totalAmount =
      session.amount_total || parseInt(session.metadata?.grossAmount || '0', 10) || 0;

    if (teamId && tournamentId) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          const existingTeam = await tx.team.findUnique({ where: { id: teamId } });
          if (!existingTeam) {
            return { skipped: true, team: null };
          }
          // Idempotency guard: prevent duplicate ledger/fee rows on webhook replay
          if (
            existingTeam.stripeSessionId === session.id ||
            existingTeam.paymentStatus === 'REGISTERED'
          ) {
            return { skipped: true, team: existingTeam };
          }

          // 1. Update Team to REGISTERED
          const updatedTeam = await tx.team.update({
            where: { id: teamId },
            data: {
              paymentStatus: 'REGISTERED',
              stripeSessionId: session.id,
            },
          });

          // 2. Calculate Revenue Splits
          const rainmakerFeePercent = 0.1;
          const partnerPayoutPercent = 0.05;

          const rainmakerAmount = Math.round(totalAmount * rainmakerFeePercent);
          const partnerAmount = Math.round(totalAmount * partnerPayoutPercent);
          const hostPayout = totalAmount - rainmakerAmount - partnerAmount;

          // 3. Write to RainmakerFee ledger
          if (rainmakerAmount > 0) {
            await tx.rainmakerFee.create({
              data: {
                tournamentId,
                brokerName: 'Tennis Suite Platform',
                dealAmount: totalAmount,
                feePercent: rainmakerFeePercent,
                payoutAmount: rainmakerAmount,
              },
            });
          }

          // 4. Write to PartnerPayout ledger
          if (partnerAmount > 0) {
            await tx.partnerPayout.create({
              data: {
                tournamentId,
                partnerName: 'Broadcasting / Videography Team',
                service: 'MEDIA_AND_TELEMETRY',
                amountOwed: partnerAmount,
                status: 'PENDING',
              },
            });
          }

          // 5. Write to LedgerEntry table
          await tx.ledgerEntry.create({
            data: {
              tournamentId,
              teamId,
              grossAmount: totalAmount,
              platformFee: rainmakerAmount + partnerAmount,
              hostPayout,
            },
          });

          return { skipped: false, team: updatedTeam };
        });

        if (!result.skipped && result.team) {
          console.log(
            `[Stripe Webhook] Successfully registered team ${teamId} and recorded ledger entry.`
          );
          matchEventEmitter.emit(`registrationUpdated:${tournamentId}`, {
            type: 'SLOT_OCCUPIED',
            team: result.team,
          });
        }
      } catch (txError) {
        console.error('[Stripe Webhook] Transaction failed:', txError);
        return NextResponse.json({ error: 'Database transaction failed' }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ received: true });
}
