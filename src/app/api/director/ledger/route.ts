import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'DELEGATE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      teamId?: string;
      amount?: number;
      reason?: string;
      tournamentId?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { teamId, amount, reason, tournamentId } = parsed.data || {};
    if (!teamId || !amount || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingTeam = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, tournamentId: true, franchiseName: true },
    });
    if (!existingTeam) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    if (tournamentId && tournamentId !== existingTeam.tournamentId) {
      return NextResponse.json({ error: 'Forbidden: Team does not belong to tournamentId' }, { status: 403 });
    }

    const access = await requireTournamentAccess(existingTeam.tournamentId, ['DIRECTOR', 'DELEGATE', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      const team = await tx.team.update({
        where: { id: teamId },
        data: { paymentStatus: 'REFUNDED' }
      });

      await tx.auditLog.create({
        data: {
          action: 'MANUAL_REFUND_ISSUED',
          details: `Refund of $${amount} issued to team ${team.franchiseName}. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId: existingTeam.tournamentId
        }
      });
    });

    return NextResponse.json({ success: true, message: 'Refund processed successfully.' });
  } catch (error) {
    console.error('Ledger API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
