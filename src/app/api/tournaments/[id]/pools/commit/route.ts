import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { logger } from '@/lib/logger';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authResult = await requireTournamentAccess(id, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const parsed = await parseJsonBody<{ category?: string; versionId?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { category, versionId } = parsed.data || {};

    if (!category || !versionId) {
      return NextResponse.json({ error: 'Missing category or versionId' }, { status: 400 });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    const count = await prisma.$transaction(async (tx) => {
      const result = await tx.pool.updateMany({
        where: {
          tournamentId: id,
          category,
          versionId,
          status: { in: ['ACTIVE', 'PUBLISHED'] },
        },
        data: { status: 'COMMITTED' }
      });
      return result.count;
    });

    if (count === 0) {
      return NextResponse.json({ error: 'No committable (ACTIVE/PUBLISHED) pools found.' }, { status: 409 });
    }

    logger.info('Pool snapshot committed (No emails dispatched)', { tournamentId: id, category, versionId });
    return NextResponse.json({ success: true, message: 'Committed successfully. (Emails must be dispatched separately)' });
  } catch (error: any) {
    logger.error('[pools/commit/POST] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Commit failed' }, { status: 500 });
  }
}
