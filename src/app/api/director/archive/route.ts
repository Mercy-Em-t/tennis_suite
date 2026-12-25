import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

class ArchiveConflictError extends Error {}

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{ tournamentId?: string; reason?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { tournamentId, reason } = parsed.data || {};
    if (!tournamentId || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const access = await requireTournamentAccess(tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      // 1. Validation check: Are all matches completed?
      const uncompletedMatches = await tx.match.count({
        where: { tournamentId, status: { not: 'COMPLETED' } }
      });
      
      if (uncompletedMatches > 0) {
        throw new ArchiveConflictError(`Cannot archive: ${uncompletedMatches} matches are still incomplete.`);
      }

      // 2. Lock the tournament
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { isArchived: true, isActive: false }
      });

      // 3. Log the closure
      await tx.auditLog.create({
        data: {
          action: 'TOURNAMENT_ARCHIVED',
          details: `Tournament permanently closed and archived. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId
        }
      });
    });

    return NextResponse.json({ success: true, message: 'Tournament successfully archived.' });
  } catch (error) {
    if (error instanceof ArchiveConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error('Archive API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
