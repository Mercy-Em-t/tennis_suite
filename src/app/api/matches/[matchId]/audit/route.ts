import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTournamentAccess } from '@/lib/auth/require-auth';

export async function GET(
  _request: Request,
  props: { params: Promise<{ matchId: string }> }
) {
  try {
    const params = await props.params;
    const { matchId } = params;

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { tournamentId: true },
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    const authResult = await requireTournamentAccess(match.tournamentId, [
      'REFEREE',
      'DIRECTOR',
      'ADMIN',
    ]);
    if (authResult instanceof NextResponse) return authResult;

    const logs = await prisma.auditLog.findMany({
      where: { matchId, tournamentId: match.tournamentId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(logs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
