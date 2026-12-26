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

    const poolsToPublish = await prisma.pool.findMany({
      where: { tournamentId: id, category, versionId }
    });

    if (poolsToPublish.length === 0) {
      return NextResponse.json({ error: 'No pools found to publish' }, { status: 404 });
    }

    const lockedPool = await prisma.pool.findFirst({
      where: { tournamentId: id, category, status: 'LOCKED' },
      select: { id: true },
    });
    if (lockedPool || poolsToPublish.some((p) => p.status === 'LOCKED')) {
      return NextResponse.json({ error: 'Cannot publish over a LOCKED pool snapshot.' }, { status: 409 });
    }

    await prisma.$transaction(async (tx) => {
      // First, unlock all non-LOCKED pools for this category
      await tx.pool.updateMany({
        where: { tournamentId: id, category, status: { not: 'LOCKED' } },
        data: { isPublished: false, status: 'ACTIVE' }
      });

      // Then lock and publish the selected version
      await tx.pool.updateMany({
        where: { tournamentId: id, category, versionId },
        data: { isPublished: true, status: 'PUBLISHED' }
      });
    });

    logger.info('Pool snapshot published', { tournamentId: id, category, versionId });
    return NextResponse.json({ success: true, message: 'Published successfully' });
  } catch (error: any) {
    logger.error('[pools/publish/POST] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Publish failed' }, { status: 500 });
  }
}
