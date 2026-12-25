import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      tournamentId?: string;
      scoringRules?: string;
      reason?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { tournamentId, scoringRules, reason } = parsed.data || {};
    if (!tournamentId || !scoringRules || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const access = await requireTournamentAccess(tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { scoringRules }
      });

      await tx.auditLog.create({
        data: {
          action: 'SETTINGS_OVERRIDE',
          details: `Changed scoring rules to ${scoringRules}. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Settings API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
