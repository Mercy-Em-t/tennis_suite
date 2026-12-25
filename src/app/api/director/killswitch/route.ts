import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { dispatchEmergencySMS } from '@/lib/external/twilio';
import { pushEmergencyNotification } from '@/lib/external/fcm';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const parsed = await parseJsonBody<{
      reason?: string;
      tournamentId?: string;
      action?: string;
    }>(request);
    if (!parsed.ok) return parsed.response;

    const { reason, tournamentId, action = 'SUSPEND' } = parsed.data || {};
    
    if (!tournamentId || typeof tournamentId !== 'string') {
      return NextResponse.json({ error: 'Tenant Context (tournamentId) is required' }, { status: 400 });
    }

    if (action !== 'SUSPEND' && action !== 'RESUME') {
      return NextResponse.json({ error: 'Invalid action (must be SUSPEND or RESUME)' }, { status: 400 });
    }

    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return NextResponse.json({ error: 'Reason code is mandatory' }, { status: 400 });
    }

    const access = await requireTournamentAccess(tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    await prisma.$transaction(async (tx) => {
      const targetState = action === 'SUSPEND' ? 'SUSPENDED' : 'NORMAL';

      // 1. Update the global State for the cascade effect
      await tx.tournament.update({
        where: { id: tournamentId },
        data: { globalState: targetState }
      });

      // 2. If SUSPENDING, pause all active matches
      if (action === 'SUSPEND') {
        await tx.match.updateMany({
          where: { 
            tournamentId,
            status: 'IN_PROGRESS' 
          },
          data: { 
            status: 'REQUIRES_INTERVENTION',
            pauseReason: reason
          }
        });
      }

      let downtimeDetails = '';
      if (action === 'RESUME') {
        const lastSuspension = await tx.auditLog.findFirst({
          where: { action: 'TOURNAMENT_SUSPENDED', tournamentId: tournamentId },
          orderBy: { createdAt: 'desc' }
        });
        if (lastSuspension) {
          const downtimeSec = Math.floor((Date.now() - lastSuspension.createdAt.getTime()) / 1000);
          downtimeDetails = ` Total downtime: ${downtimeSec} seconds.`;
        }
      } else {
        // Mock sending to all active court marshals and players
        await dispatchEmergencySMS(['MARSHAL_1', 'MARSHAL_2'], `EMERGENCY: ${reason}. Proceed to courts immediately.`);
        await pushEmergencyNotification(tournamentId, 'TEMPORARY SUSPENSION', `Play halted: ${reason}`);
      }

      // 3. Create the immutable Audit Log
      await tx.auditLog.create({
        data: {
          action: action === 'SUSPEND' ? 'TOURNAMENT_SUSPENDED' : 'TOURNAMENT_RESUMED',
          details: `Kill Switch ${action}. Reason: ${reason}. Affected: Tournament ${tournamentId}.${downtimeDetails}`,
          userId: authResult.id,
          tournamentId: tournamentId
        }
      });
    });

    return NextResponse.json({ success: true, message: `Tournament ${action === 'SUSPEND' ? 'Suspended' : 'Resumed'} Successfully` });
  } catch (error) {
    console.error('Kill Switch Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
