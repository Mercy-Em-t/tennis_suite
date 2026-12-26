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

    const pools = await prisma.pool.findMany({
      where: { tournamentId: id, category, versionId }
    });

    if (pools.length === 0) {
      return NextResponse.json({ error: 'No pools found to revert' }, { status: 404 });
    }

    if (pools.some((p) => p.status === 'LOCKED')) {
      return NextResponse.json({ error: 'Cannot revert a LOCKED pool snapshot.' }, { status: 409 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.pool.updateMany({
        where: { tournamentId: id, category, versionId, status: { not: 'LOCKED' } },
        data: { isPublished: false, status: 'ACTIVE' }
      });
    });

    logger.info('Pool snapshot reverted', { tournamentId: id, category, versionId });
    return NextResponse.json({ success: true, message: 'Reverted successfully' });
  } catch (error: any) {
    logger.error('[pools/revert/POST] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Revert failed' }, { status: 500 });
  }
}
