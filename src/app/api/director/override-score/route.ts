import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

const ALLOWED_MATCH_STATUSES = new Set([
  'SCHEDULED',
  'PENDING',
  'IN_PROGRESS',
  'PAUSED',
  'REQUIRES_INTERVENTION',
  'COMPLETED',
  'CANCELLED',
  'WALKOVER',
]);

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      matchId?: string;
      newScoreState?: unknown;
      winnerId?: string;
      status?: string;
      reason?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { matchId, newScoreState, winnerId, status, reason } = parsed.data || {};
    if (!matchId || !reason) {
      return NextResponse.json({ error: 'Missing matchId or reasoning' }, { status: 400 });
    }

    if (status !== undefined && !ALLOWED_MATCH_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid match status' }, { status: 400 });
    }

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    const access = await requireTournamentAccess(match.tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    if (winnerId !== undefined && winnerId !== null && winnerId !== match.teamAId && winnerId !== match.teamBId) {
      return NextResponse.json({ error: 'winnerId must match one of the match participants' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Force the score update
      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: {
          scoreState: JSON.stringify(newScoreState || {}),
          winnerId: winnerId || match.winnerId,
          status: status || match.status
        }
      });

      // 2. Log the Override
      await tx.auditLog.create({
        data: {
          action: 'SCORE_CORRECTED',
          details: `Match ${matchId} manually overridden. Reason: ${reason}. New Status: ${updatedMatch.status}`,
          userId: authResult.id,
          matchId: match.id,
          tournamentId: match.tournamentId
        }
      });
      
      // 3. Recalculate Downstream matches if this match is now completed (same tournament only)
      if (updatedMatch.status === 'COMPLETED' && updatedMatch.winnerId && updatedMatch.nextMatchId) {
        const nextMatch = await tx.match.findUnique({ where: { id: updatedMatch.nextMatchId }});
        if (nextMatch && nextMatch.tournamentId === match.tournamentId) {
          const dataToUpdate: { teamAId?: string; teamBId?: string } = {};
          if (!nextMatch.teamAId) dataToUpdate.teamAId = updatedMatch.winnerId;
          else if (!nextMatch.teamBId) dataToUpdate.teamBId = updatedMatch.winnerId;
          
          if (Object.keys(dataToUpdate).length > 0) {
            await tx.match.update({
              where: { id: nextMatch.id },
              data: dataToUpdate
            });
          }
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Override Score API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
