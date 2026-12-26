import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '@/lib/auth/require-auth';
import { sendRawEmail } from '@/lib/mail/dispatch';
import { parseJsonBody } from '@/lib/http/parse-json';
import { escapeHtml } from '@/lib/schemas';
import { logger } from '@/lib/logger';

class ForbiddenTenantError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenTenantError';
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const authResult = await requireTournamentAccess(id, ['REFEREE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { poolTeamId, teamId, sourcePoolId, targetPoolId, targetPoolTeamIds } =
      bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    let emailNotificationData: any = null;

    await prisma.$transaction(async (tx) => {
      // 1. Move from Unassigned to Pool
      if (!sourcePoolId && targetPoolId) {
        const pool = await tx.pool.findUnique({
          where: { id: targetPoolId },
          include: {
            poolTeams: {
              include: {
                team: { include: { players: { select: { email: true } } } },
              },
            },
          },
        });
        if (!pool || pool.tournamentId !== id) {
          throw new ForbiddenTenantError('Target pool does not belong to this tournament.');
        }

        const teamToMove = await tx.team.findUnique({
          where: { id: teamId },
          include: { players: { select: { email: true } } },
        });
        if (!teamToMove || teamToMove.tournamentId !== id) {
          throw new ForbiddenTenantError('Team does not belong to this tournament.');
        }

        const newPt = await tx.poolTeam.create({
          data: {
            poolId: targetPoolId,
            teamId: teamId,
            seed: 999,
            isLateAssign: true,
          },
        });

        if (targetPoolTeamIds && Array.isArray(targetPoolTeamIds)) {
          const updatedIds = targetPoolTeamIds.map((tid: string) => (tid === teamId ? newPt.id : tid));
          for (let i = 0; i < updatedIds.length; i++) {
            const res = await tx.poolTeam.updateMany({
              where: { id: updatedIds[i], poolId: targetPoolId },
              data: { seed: i + 1 },
            });
            if (res.count !== 1) {
              throw new ForbiddenTenantError('Pool team does not belong to target pool.');
            }
          }
        }

        if (pool.status === 'COMMITTED') {
          const recipients = Array.from(
            new Set(
              [
                ...pool.poolTeams.flatMap((pt) => pt.team.players.map((p) => p.email)),
                ...(teamToMove.players.map((p) => p.email) ?? []),
              ].filter(Boolean)
            )
          );
          emailNotificationData = {
            poolName: pool.name,
            addedTeamName: teamToMove.franchiseName || 'A new participant',
            existingTeams: pool.poolTeams.map((pt) => pt.team.franchiseName),
            recipients,
          };

          const existingTeamsInPool = pool.poolTeams.map((pt) => pt.teamId);
          for (const existingTeamId of existingTeamsInPool) {
            await tx.match.create({
              data: {
                tournamentId: id,
                stage: 'POOL',
                poolId: targetPoolId,
                status: 'PENDING',
                teamAId: existingTeamId,
                teamBId: teamId,
              },
            });
          }
        }
      }
      // 2. Move from Pool to Unassigned
      else if (sourcePoolId && !targetPoolId) {
        const pt = await tx.poolTeam.findUnique({
          where: { id: poolTeamId },
          include: { pool: { select: { tournamentId: true } } },
        });
        if (!pt || pt.pool.tournamentId !== id) {
          throw new ForbiddenTenantError('Pool team does not belong to this tournament.');
        }
        await tx.poolTeam.delete({
          where: { id: poolTeamId },
        });
      }
      // 3. Move from Pool to Pool
      else if (sourcePoolId && targetPoolId && sourcePoolId !== targetPoolId) {
        const p1 = await tx.pool.findUnique({ where: { id: sourcePoolId } });
        const p2 = await tx.pool.findUnique({
          where: { id: targetPoolId },
          include: {
            poolTeams: {
              include: {
                team: { include: { players: { select: { email: true } } } },
              },
            },
          },
        });
        if (!p1 || p1.tournamentId !== id || !p2 || p2.tournamentId !== id) {
          throw new ForbiddenTenantError('Source or target pool does not belong to this tournament.');
        }

        const existingPt = await tx.poolTeam.findUnique({
          where: { id: poolTeamId },
          select: { id: true, poolId: true },
        });
        if (!existingPt || existingPt.poolId !== sourcePoolId) {
          throw new ForbiddenTenantError('Pool team does not belong to source pool.');
        }

        await tx.poolTeam.update({
          where: { id: poolTeamId },
          data: { poolId: targetPoolId },
        });

        if (targetPoolTeamIds && Array.isArray(targetPoolTeamIds)) {
          for (let i = 0; i < targetPoolTeamIds.length; i++) {
            const res = await tx.poolTeam.updateMany({
              where: { id: targetPoolTeamIds[i], poolId: targetPoolId },
              data: { seed: i + 1 },
            });
            if (res.count !== 1) {
              throw new ForbiddenTenantError('Pool team does not belong to target pool.');
            }
          }
        }

        if (p2.status === 'COMMITTED') {
          const addedTeam = await tx.team.findUnique({
            where: { id: teamId },
            include: { players: { select: { email: true } } },
          });
          if (!addedTeam || addedTeam.tournamentId !== id) {
            throw new ForbiddenTenantError('Team does not belong to this tournament.');
          }
          const recipients = Array.from(
            new Set(
              [
                ...p2.poolTeams.flatMap((pt) => pt.team.players.map((p) => p.email)),
                ...(addedTeam.players.map((p) => p.email) ?? []),
              ].filter(Boolean)
            )
          );
          emailNotificationData = {
            poolName: p2.name,
            addedTeamName: addedTeam.franchiseName || 'A new participant',
            existingTeams: p2.poolTeams.map((pt) => pt.team.franchiseName),
            recipients,
          };

          const existingTeamsInPool = p2.poolTeams.map((pt) => pt.teamId);
          for (const existingTeamId of existingTeamsInPool) {
            await tx.match.create({
              data: {
                tournamentId: id,
                stage: 'POOL',
                poolId: targetPoolId,
                status: 'PENDING',
                teamAId: existingTeamId,
                teamBId: teamId,
              },
            });
          }
        }
      }
    });

    if (emailNotificationData && emailNotificationData.recipients?.length > 0) {
      const safeAddedTeam = escapeHtml(String(emailNotificationData.addedTeamName));
      const safePoolName = escapeHtml(String(emailNotificationData.poolName));
      const safeExistingItems = emailNotificationData.existingTeams
        .map((name: string) => `<li>${escapeHtml(String(name))}</li>`)
        .join('');
      const safeSubjectPool = String(emailNotificationData.poolName).replace(/[\r\n]+/g, ' ');

      const html = `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
            <h2 style="color: #22d3ee;">Pool Roster Update</h2>
            <p><strong>${safeAddedTeam}</strong> has just been appended to <strong>${safePoolName}</strong> as a late registration!</p>
            <p>The revised pool roster is now:</p>
            <ul>
              ${safeExistingItems}
              <li><strong>${safeAddedTeam} (LATE)</strong></li>
            </ul>
            <p>Match schedules will be updated shortly.</p>
          </div>
        `;
      for (const recipient of emailNotificationData.recipients) {
        sendRawEmail({
          to: recipient,
          subject: `Update: New Player Added to ${safeSubjectPool}`,
          html,
        }).catch((e) => logger.error('[pools/move] Recipient send failed', { recipient }, e));
      }
      logger.info('Late registration email sent to pool participants', {
        poolName: emailNotificationData.poolName,
        recipients: emailNotificationData.recipients.length,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof ForbiddenTenantError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    logger.error('[pools/move/PATCH] Failed', {}, error);
    return NextResponse.json({ error: error.message || 'Move failed' }, { status: 500 });
  }
}
