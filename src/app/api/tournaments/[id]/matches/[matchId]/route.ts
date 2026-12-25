import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';

export async function GET(
  _request: Request,
  props: { params: Promise<{ id: string; matchId: string }> }
) {
  try {
    const authResult = await requireAuth();
    if (authResult instanceof NextResponse) return authResult;

    const { id, matchId } = await props.params;

    const tournament = await prisma.tournament.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      select: { id: true },
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
    }

    const match = await prisma.match.findFirst({
      where: { id: matchId, tournamentId: tournament.id },
      include: {
        teamA: true,
        teamB: true,
        court: true,
      },
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, match });
  } catch (error) {
    console.error('[tournaments/matches/GET]', error);
    return NextResponse.json({ error: 'Failed to load match.' }, { status: 500 });
  }
}
