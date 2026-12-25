import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

class CrossTenantMatchError extends Error {}

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      incidentId?: string;
      resolutionDetails?: string;
      matchId?: string;
      actionTaken?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { incidentId, resolutionDetails, matchId, actionTaken } = parsed.data || {};
    if (!incidentId || !resolutionDetails) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const incident = await prisma.incidentReport.findUnique({ where: { id: incidentId } });
    if (!incident) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const access = await requireTournamentAccess(incident.tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      await tx.incidentReport.update({
        where: { id: incidentId },
        data: {
          description: incident.description + `\n[RESOLVED BY DELEGATE]: ${resolutionDetails}`
        }
      });

      // If actionTaken involves a match state change, enforce same tournament
      if (actionTaken === 'RESUME_MATCH' && matchId) {
        const result = await tx.match.updateMany({
          where: { id: matchId, tournamentId: incident.tournamentId },
          data: { status: 'IN_PROGRESS', pauseReason: null }
        });
        if (result.count === 0) {
          throw new CrossTenantMatchError('Forbidden: Match does not belong to this tournament');
        }
      }

      await tx.auditLog.create({
        data: {
          action: 'DISPUTE_RESOLVED',
          details: `Dispute ${incidentId} resolved. Action: ${actionTaken}. Notes: ${resolutionDetails}`,
          userId: authResult.id,
          matchId: matchId || null,
          tournamentId: incident.tournamentId
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof CrossTenantMatchError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error('Dispute Resolution API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
