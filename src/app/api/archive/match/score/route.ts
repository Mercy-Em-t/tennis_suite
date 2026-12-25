import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { advanceScore, TennisScoreState, createInitialScoreState } from '@/lib/engine/scoring';
import { requireAuth } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { logger } from '@/lib/logger';



export async function POST(request: Request) {
  try {
    // Layer 8: Only REFEREE, HOST, and ADMIN roles may record scores
    const authResult = await requireAuth(['REFEREE', 'ADMIN', 'HOST']);
    if (authResult instanceof NextResponse) return authResult;
    const { id: userId, role } = authResult;

    const parsed = await parseJsonBody<{ matchId?: string; scoringTeam?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { matchId, scoringTeam } = parsed.data || {};
    if (!matchId || (scoringTeam !== 'A' && scoringTeam !== 'B')) {
      return NextResponse.json({ error: 'Missing matchId or invalid scoringTeam (must be A or B)' }, { status: 400 });
    }

    // 1. Fetch current match state
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { teamA: true, teamB: true },
    });

    if (!match || match.status !== 'IN_PROGRESS') {
      return NextResponse.json({ error: 'Match not found or not active' }, { status: 400 });
    }

    // RBAC Security Check
    const isAdmin = role === 'ADMIN';
    const isOwningHost =
      role === 'HOST' &&
      Boolean(
        await prisma.tournament.findFirst({
          where: { id: match.tournamentId, hostId: userId },
          select: { id: true },
        })
      );
    const tournamentStaff =
      !isAdmin && !isOwningHost
        ? await prisma.staff.findFirst({
            where: {
              userId,
              tournamentId: match.tournamentId,
              role: 'REFEREE',
              status: 'APPROVED'
            }
          })
        : null;
    const isTournamentReferee = !!tournamentStaff;

    if (!isAdmin && !isOwningHost && !isTournamentReferee) {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 403 });
    }

    // 2. Determine new score
    let currentState: TennisScoreState = createInitialScoreState();
    try {
      const parsedState =
        typeof match.scoreState === 'string'
          ? JSON.parse(match.scoreState)
          : match.scoreState;
      if (parsedState && parsedState.pointsA !== undefined) currentState = parsedState;
    } catch {}

    // Process point via Engine
    const { newState, matchCompleted, matchWinnerId } = advanceScore(
      currentState,
      scoringTeam
    );

    // 3. Persist new state to database
    const updateData: any = {
      scoreState: JSON.stringify(newState),
      previousScoreState: match.scoreState, // Cache for Undo
      status: matchCompleted ? 'COMPLETED' : 'IN_PROGRESS',
    };

    if (matchCompleted && !match.completedAt) {
      updateData.completedAt = new Date();
    }
    if (!match.startedAt) {
      updateData.startedAt = new Date();
    }

    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: updateData,
    });

    logger.info('Score recorded', {
      matchId,
      scoringTeam,
      matchCompleted,
      recordedBy: authResult.id,
    });

    return NextResponse.json({
      success: true,
      match: updatedMatch,
      matchCompleted,
      matchWinnerId,
    });
  } catch (error) {
    logger.error('[match/score] Failed to record score', {}, error);
    return NextResponse.json({ error: 'Failed to record score' }, { status: 400 });
  }
}
