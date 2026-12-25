import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import Stripe from 'stripe';
import { requireAuth } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { logger } from '@/lib/logger';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock', {
  apiVersion: '2026-06-24.dahlia',
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth();
    if (authResult instanceof NextResponse) return authResult;

    const { id: tournamentId } = await params;
    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { teamId } =
      bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (!teamId || typeof teamId !== 'string') {
      return NextResponse.json({ error: 'teamId is required' }, { status: 400 });
    }

    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { players: { select: { id: true } } },
    });
    if (!team || team.tournamentId !== tournamentId) {
      return NextResponse.json({ error: 'Invalid team for this tournament' }, { status: 404 });
    }

    const isRosterPlayer = team.players.some((p) => p.id === authResult.id);
    const isAdmin = authResult.role === 'ADMIN';
    const isHost = authResult.role === 'HOST' && tournament.hostId === authResult.id;
    if (!isRosterPlayer && !isAdmin && !isHost) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (team.paymentStatus === 'REGISTERED') {
      return NextResponse.json({ error: 'Team has already paid.' }, { status: 409 });
    }

    if (!tournament.registrationFee || tournament.registrationFee <= 0) {
      return NextResponse.json(
        { error: 'Tournament registration fee is not configured.' },
        { status: 400 }
      );
    }

    // registrationFee is stored in whole currency units; Stripe expects cents
    const grossAmount = tournament.registrationFee * 100;
    const appBaseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://sports.tmsavannah.com').replace(
      /\/+$/,
      ''
    );

    if (!process.env.STRIPE_SECRET_KEY) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Stripe checkout is not configured' },
          { status: 503 }
        );
      }
      logger.warn('STRIPE_SECRET_KEY is missing. Simulating checkout session generation.');
      return NextResponse.json({
        success: true,
        url: `${appBaseUrl}/sandbox/registration/mock-checkout?teamId=${teamId}&tournamentId=${tournamentId}`,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Registration: ${tournament.name}`,
              description: `Entry fee for team: ${team.franchiseName}`,
            },
            unit_amount: grossAmount,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${appBaseUrl}/sandbox/registration?success=true&teamId=${team.id}`,
      cancel_url: `${appBaseUrl}/sandbox/registration?canceled=true`,
      metadata: {
        tournamentId,
        teamId,
        grossAmount: grossAmount.toString(),
      },
    });

    return NextResponse.json({
      success: true,
      url: session.url,
    });
  } catch (error: any) {
    logger.error('[tournaments/checkout/POST]', error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Checkout failed.' }, { status: 500 });
  }
}
