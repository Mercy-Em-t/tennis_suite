import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tournamentId = searchParams.get('tournamentId');

    if (!tournamentId) {
      return NextResponse.json(
        { success: false, error: 'Tournament context is required' },
        { status: 400 }
      );
    }

    const match = await prisma.match.findFirst({
      where: { tournamentId },
      orderBy: { updatedAt: 'desc' },
      include: {
        teamA: { select: { id: true, franchiseName: true, logoUrl: true } },
        teamB: { select: { id: true, franchiseName: true, logoUrl: true } },
      },
    });

    if (!match) {
      return NextResponse.json({ error: 'No active match found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        matchId: match.id,
        scoreState: match.scoreState,
        teamA: match.teamA,
        teamB: match.teamB,
        status: match.status,
      },
      {
        headers: {
          'Cache-Control': 's-maxage=5, stale-while-revalidate=10',
        },
      }
    );
  } catch (error) {
    console.error('[broadcast/latest/GET]', error);
    return NextResponse.json({ error: 'Failed to load broadcast match' }, { status: 500 });
  }
}
