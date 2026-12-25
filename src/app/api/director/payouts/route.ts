import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      tournamentId?: string;
      payoutData?: Array<{ id?: string }>;
      reason?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { tournamentId, payoutData, reason } = parsed.data || {};
    if (!tournamentId || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const access = await requireTournamentAccess(tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      // 1. Verify tournament is actually in a completed state before authorizing payouts
      const tournament = await tx.tournament.findUnique({ where: { id: tournamentId } });
      if (!tournament || tournament.currentStage !== 'FINALS') {
        throw new HttpError(409, 'Tournament is not in a final state. Payouts locked.');
      }

      // 2. Loop through partner/sponsor payouts and update status (scoped to tournamentId)
      if (payoutData && Array.isArray(payoutData)) {
        for (const payout of payoutData) {
          if (!payout?.id || typeof payout.id !== 'string') {
            throw new HttpError(400, 'Invalid payout entry id');
          }
          const result = await tx.partnerPayout.updateMany({
            where: { id: payout.id, tournamentId },
            data: { status: 'PAID' }
          });
          if (result.count === 0) {
            throw new HttpError(403, 'Forbidden: Payout does not belong to this tournament');
          }
        }
      }

      await tx.auditLog.create({
        data: {
          action: 'PAYOUTS_UNLOCKED',
          details: `Prize pool and partner payouts triggered. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Payouts API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
