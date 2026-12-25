import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{ teamId?: string; reason?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { teamId, reason } = parsed.data || {};
    if (!teamId || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const existingTeam = await prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, tournamentId: true, franchiseName: true },
    });
    if (!existingTeam) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const access = await requireTournamentAccess(existingTeam.tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      // 1. Mark team as disqualified
      const team = await tx.team.update({
        where: { id: teamId },
        data: { status: 'DISQUALIFIED' }
      });

      // 2. Find any active or scheduled matches for this team within the same tournament and award walkovers
      const activeMatches = await tx.match.findMany({
        where: {
          tournamentId: existingTeam.tournamentId,
          OR: [{ teamAId: teamId }, { teamBId: teamId }],
          status: { in: ['SCHEDULED', 'PENDING', 'IN_PROGRESS'] }
        }
      });

      for (const match of activeMatches) {
        const winnerId = match.teamAId === teamId ? match.teamBId : match.teamAId;
        
        await tx.match.update({
          where: { id: match.id },
          data: {
            status: 'COMPLETED',
            winnerId: winnerId,
            scoreState: JSON.stringify({ walkover: true }),
            pauseReason: 'OPPONENT_DISQUALIFIED'
          }
        });
      }

      // 3. Log the audit event
      await tx.auditLog.create({
        data: {
          action: 'PARTICIPANT_DISQUALIFIED',
          details: `Team ${team.franchiseName} (${team.id}) disqualified. Reason: ${reason}`,
          userId: authResult.id,
          tournamentId: existingTeam.tournamentId
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Disqualify API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
