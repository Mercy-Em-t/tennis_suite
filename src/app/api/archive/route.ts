import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export async function POST(request: Request) {
  try {
    const baseAuth = await requireAuth();
    if (baseAuth instanceof NextResponse) return baseAuth;

    const parsed = await parseJsonBody<{ tournamentId?: string; championId?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { tournamentId, championId } = parsed.data || {};
    if (typeof tournamentId !== 'string' || !SAFE_ID_PATTERN.test(tournamentId)) {
      return NextResponse.json({ error: 'Valid tournamentId is required' }, { status: 400 });
    }

    const authResult = await requireTournamentAccess(tournamentId, ['ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    // 1. Fetch data to archive
    const matches = await prisma.match.findMany({
      where: { tournamentId }
    });
    
    const auditLogs = await prisma.auditLog.findMany({
      where: { tournamentId }
    });

    // 2. Export to a flat .json file in a mock /tmp cold-storage partition
    const archiveData = JSON.stringify({ matches, auditLogs }, null, 2);
    const tmpDir = path.join(os.tmpdir(), 'tennis_suite_cold_storage');
    const filePath = path.join(tmpDir, `archive_${tournamentId}.json`);
    const resolvedTmpDir = path.resolve(tmpDir);
    const resolvedFilePath = path.resolve(filePath);
    if (!resolvedFilePath.startsWith(resolvedTmpDir + path.sep)) {
      return NextResponse.json({ error: 'Invalid archive path' }, { status: 400 });
    }
    await fs.mkdir(tmpDir, { recursive: true });
    await fs.writeFile(filePath, archiveData, 'utf-8');

    // 3. Purge active relational database for optimized indexing
    await prisma.$transaction(async (tx) => {
      // Clear out the previousScoreState from matches
      await tx.match.updateMany({
        where: { tournamentId },
        data: { previousScoreState: null }
      });

      // Purge raw AuditLog rows
      await tx.auditLog.deleteMany({
        where: { tournamentId }
      });

      // Mark the tournament as archived and set the champion
      return await tx.tournament.update({
        where: { id: tournamentId },
        data: { 
          isActive: false, 
          isArchived: true,
          championId: championId 
        }
      });
    });

    // Mock generating a Wrap-Up Summary for the Newsletter
    // In a real app we would use the tournament returned by tx.tournament.update
    // For simplicity, we just fetch the name separately if needed, or just hardcode a mock for now
    const wrapUpSummary = `The tournament ${tournamentId} has concluded! The champion has been crowned.`;

    return NextResponse.json({ 
      success: true, 
      wrapUpSummary,
      archivePath: filePath
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to archive tournament' }, { status: 400 });
  }
}
