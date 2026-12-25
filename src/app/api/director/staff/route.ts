import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      courtId?: string;
      refereeId?: string | null;
      marshallId?: string | null;
      reason?: string;
      tournamentId?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { courtId, refereeId, marshallId, reason, tournamentId } = parsed.data || {};
    if (!courtId || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const court = await prisma.court.findUnique({
      where: { id: courtId },
      select: { id: true, tournamentId: true },
    });
    if (!court) {
      return NextResponse.json({ error: 'Court not found' }, { status: 404 });
    }

    if (tournamentId && tournamentId !== court.tournamentId) {
      return NextResponse.json({ error: 'Forbidden: Court does not belong to tournamentId' }, { status: 403 });
    }

    const access = await requireTournamentAccess(court.tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      const dataToUpdate: { refereeId?: string | null; marshallId?: string | null } = {};
      if (refereeId !== undefined) dataToUpdate.refereeId = refereeId;
      if (marshallId !== undefined) dataToUpdate.marshallId = marshallId;

      if (Object.keys(dataToUpdate).length > 0) {
        await tx.court.update({
          where: { id: courtId },
          data: dataToUpdate
        });
      }

      await tx.auditLog.create({
        data: {
          action: 'STAFF_REASSIGNED',
          details: `Staff manually updated on Court ${courtId}. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId: court.tournamentId
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Staff Override API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
