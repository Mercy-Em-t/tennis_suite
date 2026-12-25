import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { matchEventEmitter } from '@/lib/eventEmitter';
import { logger } from '@/lib/logger';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> }
) {
  try {
    const { matchId } = await params;

    const targetMatch = await prisma.match.findUnique({
      where: { id: matchId },
      include: { teamA: true, teamB: true },
    });

    if (!targetMatch) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }

    // Authenticate & authorize BEFORE parsing/validating request body
    const authResult = await requireTournamentAccess(targetMatch.tournamentId, ['REFEREE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { umpireId, action } =
      bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (action !== 'ASSIGN' && action !== 'REVOKE') {
      return NextResponse.json(
        { error: 'Invalid action. Must be ASSIGN or REVOKE.' },
        { status: 400 }
      );
    }

    if (action === 'ASSIGN' && !umpireId) {
      return NextResponse.json({ error: 'umpireId is required to delegate.' }, { status: 400 });
    }

    if (targetMatch.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Cannot delegate a completed match.' }, { status: 400 });
    }

    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: {
        umpireId: action === 'ASSIGN' ? umpireId : null,
      },
      include: { teamA: true, teamB: true },
    });

    matchEventEmitter.emit(`matchUpdated:${matchId}`, updatedMatch);

    logger.info(
      `Match ${matchId} umpiring rights ${action === 'ASSIGN' ? 'delegated to' : 'revoked from'} ${umpireId}`
    );

    return NextResponse.json({
      success: true,
      message: `Umpire role successfully ${action === 'ASSIGN' ? 'delegated' : 'revoked'}.`,
      match: updatedMatch,
    });
  } catch (error: any) {
    logger.error('[matches/delegate/POST]', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
