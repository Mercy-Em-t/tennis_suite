import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    // 1. Authenticate FIRST (before parsing body)
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!payload.roles.some((r) => ['DIRECTOR', 'ADMIN', 'HOST'].includes(r))) {
      return NextResponse.json({ error: 'Forbidden. Delegate access required.' }, { status: 403 });
    }

    // 2. Parse and validate body
    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { matchId, newWinnerId, reason } =
      bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (!matchId || !newWinnerId || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        teamA: true,
        teamB: true,
        tournament: { select: { hostId: true } },
      },
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    // 3. Enforce tenant scoping for non-ADMIN callers
    const isAdmin = payload.roles.includes('ADMIN');
    const isOwningHost =
      payload.roles.includes('HOST') && match.tournament?.hostId === payload.sub;
    let isTournamentStaff = false;
    if (!isAdmin && !isOwningHost) {
      const staff = await prisma.staff.findFirst({
        where: {
          userId: payload.sub,
          tournamentId: match.tournamentId,
          status: 'APPROVED',
          role: { in: ['ADMIN', 'DIRECTOR'] },
        },
        select: { id: true },
      });
      isTournamentStaff = Boolean(staff);
    }

    if (!isAdmin && !isOwningHost && !isTournamentStaff) {
      return NextResponse.json(
        { error: 'Forbidden. You do not have permission to override this tournament match.' },
        { status: 403 }
      );
    }

    if (match.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Only COMPLETED matches can be overridden.' },
        { status: 400 }
      );
    }

    if (newWinnerId !== match.teamAId && newWinnerId !== match.teamBId) {
      return NextResponse.json(
        { error: 'newWinnerId must be one of the teams participating in this match.' },
        { status: 400 }
      );
    }

    // Attempt to parse score and flip sets if applicable
    let updatedScoreStr = match.scoreState;
    if (match.scoreState) {
      try {
        const score = JSON.parse(match.scoreState as string);
        if (newWinnerId === match.teamAId && score.setsA < score.setsB) {
          const temp = score.setsA;
          score.setsA = score.setsB;
          score.setsB = temp;
        } else if (newWinnerId === match.teamBId && score.setsB < score.setsA) {
          const temp = score.setsA;
          score.setsA = score.setsB;
          score.setsB = temp;
        }
        updatedScoreStr = JSON.stringify(score);
      } catch {
        // ignore parse error
      }
    }

    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: {
        winnerId: newWinnerId,
        scoreState: updatedScoreStr,
      },
      include: { teamA: true, teamB: true },
    });

    const winnerName =
      newWinnerId === match.teamAId ? match.teamA?.franchiseName : match.teamB?.franchiseName;
    const oldWinnerName =
      match.winnerId === match.teamAId ? match.teamA?.franchiseName : match.teamB?.franchiseName;

    await prisma.auditLog.create({
      data: {
        action: 'SCORE_CORRECTED',
        details: `Delegate overridden match ${matchId}. Winner changed from ${oldWinnerName || 'None'} to ${winnerName}. Reason: ${reason}`,
        tournamentId: match.tournamentId,
        userId: payload.sub,
      },
    });

    return NextResponse.json({
      success: true,
      match: updatedMatch,
    });
  } catch (error) {
    console.error('[api/delegate/override]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
