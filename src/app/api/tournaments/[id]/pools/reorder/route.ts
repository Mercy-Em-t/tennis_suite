import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { logger } from '@/lib/logger';

class InvalidPoolTeamError extends Error {}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authResult = await requireTournamentAccess(id, ['REFEREE', 'ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const parsed = await parseJsonBody<{ poolId?: string; poolTeams?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const { poolId, poolTeams } = parsed.data || {};

    if (!poolId || !poolTeams || !Array.isArray(poolTeams)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
    }

    // Verify pool belongs to tournament
    const pool = await prisma.pool.findFirst({
      where: { id: poolId, tournamentId: id }
    });

    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 });
    }

    if (pool.status === 'LOCKED' || pool.isPublished) {
      return NextResponse.json({ error: 'Cannot modify a published pool snapshot.' }, { status: 403 });
    }

    // Persist reorder atomically, scoped strictly to poolId
    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < poolTeams.length; i++) {
        const ptId = poolTeams[i];
        if (typeof ptId !== 'string' || !ptId) {
          throw new InvalidPoolTeamError('Invalid poolTeam id');
        }
        const result = await tx.poolTeam.updateMany({
          where: { id: ptId, poolId },
          data: { seed: i + 1 }
        });
        if (result.count !== 1) {
          throw new InvalidPoolTeamError('Pool team does not belong to this pool.');
        }
      }
    });

    return NextResponse.json({ success: true, message: 'Reordered successfully' });
  } catch (error: any) {
    if (error instanceof InvalidPoolTeamError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    logger.error('[pools/reorder] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Reorder failed' }, { status: 500 });
  }
}
