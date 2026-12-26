import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth();
    if (authResult instanceof NextResponse) return authResult;
    const { id: userId } = authResult;

    const parsed = await parseJsonBody<{
      tournamentId?: string;
      name?: string;
      categories?: string[] | string;
      sourceReference?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { tournamentId, name, categories, sourceReference } = parsed.data || {};

    if (!tournamentId || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    if (tournament.registrationPhase === 'CLOSED') {
      return NextResponse.json({ error: 'Registration is closed for this tournament.' }, { status: 403 });
    }

    if ((tournament.registrationFee ?? 0) > 0) {
      if (!sourceReference || typeof sourceReference !== 'string') {
        return NextResponse.json({ error: 'Payment verification reference is required.' }, { status: 402 });
      }
      const paidTx = await prisma.transaction.findFirst({
        where: { sourceReference, status: 'COMPLETED' },
        select: { id: true },
      });
      if (!paidTx) {
        return NextResponse.json({ error: 'Completed payment not found.' }, { status: 402 });
      }
    }

    const normalizedCategories = Array.isArray(categories)
      ? categories.map((c) => String(c).trim()).filter(Boolean)
      : typeof categories === 'string' && categories.trim()
        ? [categories.trim()]
        : [];

    // Atomic transaction to create the Team with validated categories
    const newTeam = await prisma.$transaction(async (tx) => {
      return tx.team.create({
        data: {
          franchiseName: name.trim(),
          tournamentId,
          status: 'ACTIVE',
          categories: JSON.stringify(normalizedCategories),
          players: { connect: { id: userId } },
        }
      });
    });

    return NextResponse.json({ success: true, team: newTeam });
  } catch (error) {
    console.error('[checkout/finalize]', error);
    return NextResponse.json({ error: 'Failed to finalize checkout' }, { status: 500 });
  }
}
