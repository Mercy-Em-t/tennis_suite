import { prisma } from '@/lib/prisma';




/**
 * Pillar 30: "Looking for Group" (LFG) Matchmaking Engine
 * Algorithms to balance teams based on solo player stats.
 */
export async function generateBlindDraw(tournamentId: string) {
  const freeAgents = await prisma.freeAgent.findMany({
    where: { tournamentId, status: 'AVAILABLE' }
  });

  if (freeAgents.length < 2) return { error: 'Not enough players for a blind draw' };

  // Advanced Algorithm: Sort by skill level, then pair top seed with bottom seed
  const sorted = [...freeAgents].sort((a, b) => b.skillLevel - a.skillLevel);

  function isWithinThreshold(
    playerA: { skillLevel: number; createdAt?: Date | null },
    playerB: { skillLevel: number; createdAt?: Date | null }
  ): boolean {
    if (
      !Number.isFinite(playerA.skillLevel) ||
      !Number.isFinite(playerB.skillLevel) ||
      playerA.skillLevel <= 0 ||
      playerB.skillLevel <= 0
    ) {
      return false;
    }

    const diff = Math.abs(playerA.skillLevel - playerB.skillLevel);

    // Find who has been waiting longer (treat missing createdAt as joined now -> 0 wait)
    const nowMs = Date.now();
    const waitAMs = playerA.createdAt instanceof Date ? playerA.createdAt.getTime() : nowMs;
    const waitBMs = playerB.createdAt instanceof Date ? playerB.createdAt.getTime() : nowMs;
    const waitMinutes = Math.max(0, (nowMs - Math.min(waitAMs, waitBMs)) / 60000);

    // Base threshold is 10%. Expand by 2% every 5 minutes in queue.
    const expandedThreshold = 0.1 + Math.floor(waitMinutes / 5) * 0.02;
    // Cap at 30% to prevent extreme mismatches
    const finalThresholdPct = Math.min(expandedThreshold, 0.3);

    const threshold = playerA.skillLevel * finalThresholdPct;
    return diff <= threshold;
  }

  type FreeAgentRow = (typeof sorted)[number];
  const pairings: Array<{ player1: FreeAgentRow; player2: FreeAgentRow }> = [];
  const unmatched: FreeAgentRow[] = [];
  let left = 0;
  let right = sorted.length - 1;

  while (left < right) {
    if (isWithinThreshold(sorted[left], sorted[right])) {
      pairings.push({ player1: sorted[left], player2: sorted[right] });
    } else {
      unmatched.push(sorted[left], sorted[right]);
    }
    left++;
    right--;
  }

  // Preserve the middle player when pool size is odd
  if (left === right) {
    unmatched.push(sorted[left]);
  }

  // Update their status atomically to DRAFTED
  if (pairings.length > 0) {
    await prisma.$transaction(async (tx) => {
      for (const pair of pairings) {
        await tx.freeAgent.updateMany({
          where: {
            id: { in: [pair.player1.id, pair.player2.id] },
            tournamentId,
            status: 'AVAILABLE',
          },
          data: { status: 'DRAFTED' },
        });
      }
    });
  }

  return { success: true, pairings, unmatched };
}
