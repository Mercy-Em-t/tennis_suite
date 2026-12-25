import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { logger } from '@/lib/logger';



export async function POST(request: Request) {
  const authResult = await requireAuth(['REFEREE', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  const parsed = await parseJsonBody<{
    matchId?: string;
    action?: string;
    details?: string;
    pauseReason?: string;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const { matchId, action, details, pauseReason } = parsed.data || {};
  if (typeof matchId !== 'string' || !matchId.trim() || typeof action !== 'string' || !action.trim()) {
    return NextResponse.json({ error: 'matchId and action are required' }, { status: 400 });
  }

  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true, tournamentId: true },
    });
    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    const access = await requireTournamentAccess(match.tournamentId, ['REFEREE', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    if (action === 'MATCH_PAUSED') {
      await prisma.match.update({
        where: { id: matchId },
        data: { 
          status: 'REQUIRES_INTERVENTION',
          pauseReason: pauseReason || 'MANUAL_OVERRIDE'
        }
      });
    }

    const log = await prisma.auditLog.create({
      data: {
        matchId,
        tournamentId: match.tournamentId,
        userId: authResult.id,
        action,
        details: details || '',
      }
    });

    return NextResponse.json({ success: true, log });
  } catch (error) {
    logger.error('[disputes] Failed to process dispute', {}, error);
    return NextResponse.json({ error: 'Failed to process dispute or audit log' }, { status: 400 });
  }
}
