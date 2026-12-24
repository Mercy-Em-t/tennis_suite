import { arrayMove } from '@dnd-kit/sortable';
import { safeParseCategories } from '@/lib/schemas';

export function extractTournamentCategories(tournament: any): string[] {
  if (!tournament) return [];
  const catSet = new Set<string>();

  if (typeof tournament.categories === 'string' && tournament.categories.trim()) {
    const parsed = safeParseCategories(tournament.categories);
    if (parsed.length > 0) {
      parsed.forEach((c) => catSet.add(c));
    } else if (!tournament.categories.trim().startsWith('[')) {
      tournament.categories
        .split(',')
        .map((c: string) => c.trim())
        .filter(Boolean)
        .forEach((c: string) => catSet.add(c));
    }
  }

  if (Array.isArray(tournament.teams)) {
    for (const team of tournament.teams) {
      safeParseCategories(team?.categories).forEach((c) => catSet.add(c));
    }
  }

  if (catSet.size === 0) catSet.add('Open');
  return Array.from(catSet);
}

export function getAvailablePoolVersions(pools: any[] = [], category: string): string[] {
  const versions = new Set<string>();
  for (const p of pools) {
    if (p.category === category && p.versionId) {
      versions.add(p.versionId);
    }
  }
  return Array.from(versions).sort((a, b) => {
    const numA = parseFloat(a.replace('v', '')) || 0;
    const numB = parseFloat(b.replace('v', '')) || 0;
    return numB - numA;
  });
}

export function getUnassignedCategoryTeams(
  tournament: any,
  selectedCategory: string,
  visiblePools: any[] = []
): any[] {
  if (!tournament || !Array.isArray(tournament.teams)) return [];

  const categoryTeams = tournament.teams.filter((t: any) =>
    safeParseCategories(t?.categories).includes(selectedCategory)
  );

  const assignedTeamIds = new Set<string>();
  for (const pool of visiblePools) {
    for (const pt of pool.poolTeams || []) {
      assignedTeamIds.add(pt.teamId);
    }
  }

  return categoryTeams
    .filter((t: any) => !assignedTeamIds.has(t.id))
    .map((t: any) => ({
      id: t.id,
      teamId: t.id,
      team: t,
      seed: '-',
      isLateAssign: false,
      poolId: 'unassigned',
    }));
}

export function canDragPoolItem(
  activeId: string,
  isReadOnly: boolean,
  isAppendOnly: boolean,
  unassignedTeams: any[],
  visiblePools: any[]
): boolean {
  if (isReadOnly) return false;
  if (!isAppendOnly) return true;

  const isUnassigned = unassignedTeams.some((t) => t.id === activeId);
  if (isUnassigned) return true;

  for (const pool of visiblePools) {
    const match = (pool.poolTeams || []).find((pt: any) => pt.id === activeId);
    if (match?.isLateAssign) return true;
  }
  return false;
}

export interface DragResult {
  kind: 'noop' | 'reorder' | 'move';
  nextPools: any[];
  requiresLateAssignConfirm?: boolean;
  reorderPayload?: { poolId: string; poolTeams: string[] };
  movePayload?: {
    poolTeamId: string | null;
    teamId: string;
    sourcePoolId: string | null;
    targetPoolId: string | null;
    targetPoolTeamIds: string[];
  };
}

export function computePoolDragResult(params: {
  localPools: any[];
  visiblePools: any[];
  unassignedTeams: any[];
  activeIdStr: string;
  overIdStr: string;
  isAppendOnly: boolean;
  tempId?: string;
}): DragResult {
  const {
    localPools,
    visiblePools,
    unassignedTeams,
    activeIdStr,
    overIdStr,
    isAppendOnly,
    tempId = `temp-${Date.now()}`,
  } = params;

  if (!overIdStr || activeIdStr === overIdStr) {
    return { kind: 'noop', nextPools: localPools };
  }

  let sourceContainer: string | null = null;
  let targetContainer: string | null = null;

  if (unassignedTeams.some((t) => t.id === activeIdStr)) {
    sourceContainer = 'unassigned';
  } else {
    for (const p of visiblePools) {
      if ((p.poolTeams || []).some((pt: any) => pt.id === activeIdStr)) {
        sourceContainer = p.id;
        break;
      }
    }
  }

  if (overIdStr === 'unassigned' || unassignedTeams.some((t) => t.id === overIdStr)) {
    targetContainer = 'unassigned';
  } else {
    for (const p of visiblePools) {
      if (p.id === overIdStr || (p.poolTeams || []).some((pt: any) => pt.id === overIdStr)) {
        targetContainer = p.id;
        break;
      }
    }
  }

  if (!sourceContainer || !targetContainer) {
    return { kind: 'noop', nextPools: localPools };
  }

  const nextPools = localPools.map((p) => ({
    ...p,
    poolTeams: (p.poolTeams || []).map((pt: any) => ({ ...pt })),
  }));

  if (sourceContainer === targetContainer && sourceContainer !== 'unassigned') {
    if (isAppendOnly) {
      return { kind: 'noop', nextPools: localPools };
    }
    const poolIndex = nextPools.findIndex((p) => p.id === sourceContainer);
    if (poolIndex === -1) return { kind: 'noop', nextPools: localPools };
    const oldIndex = nextPools[poolIndex].poolTeams.findIndex((pt: any) => pt.id === activeIdStr);
    const newIndex = nextPools[poolIndex].poolTeams.findIndex((pt: any) => pt.id === overIdStr);
    if (oldIndex === -1 || newIndex === -1) return { kind: 'noop', nextPools: localPools };

    nextPools[poolIndex].poolTeams = arrayMove(
      nextPools[poolIndex].poolTeams,
      oldIndex,
      newIndex
    ).map((pt: any, i: number) => ({ ...pt, seed: i + 1 }));

    return {
      kind: 'reorder',
      nextPools,
      reorderPayload: {
        poolId: sourceContainer,
        poolTeams: nextPools[poolIndex].poolTeams.map((pt: any) => pt.id),
      },
    };
  }

  if (sourceContainer === targetContainer) {
    return { kind: 'noop', nextPools: localPools };
  }

  const requiresLateAssignConfirm =
    isAppendOnly && sourceContainer === 'unassigned' && targetContainer !== 'unassigned';

  let itemToMove: any = null;
  let teamId = '';

  if (sourceContainer === 'unassigned') {
    const found = unassignedTeams.find((t) => t.id === activeIdStr);
    if (found) {
      teamId = found.teamId;
      itemToMove = { id: tempId, teamId: found.teamId, team: found.team, isLateAssign: true };
    }
  } else {
    const poolIndex = nextPools.findIndex((p) => p.id === sourceContainer);
    if (poolIndex === -1) return { kind: 'noop', nextPools: localPools };
    const itemIndex = nextPools[poolIndex].poolTeams.findIndex((pt: any) => pt.id === activeIdStr);
    if (itemIndex === -1) return { kind: 'noop', nextPools: localPools };
    [itemToMove] = nextPools[poolIndex].poolTeams.splice(itemIndex, 1);
    teamId = itemToMove.teamId;
    nextPools[poolIndex].poolTeams = nextPools[poolIndex].poolTeams.map((pt: any, i: number) => ({
      ...pt,
      seed: i + 1,
    }));
  }

  if (targetContainer !== 'unassigned' && itemToMove) {
    const targetPoolIndex = nextPools.findIndex((p) => p.id === targetContainer);
    if (targetPoolIndex !== -1) {
      let insertIndex = nextPools[targetPoolIndex].poolTeams.length;
      if (!isAppendOnly && overIdStr !== targetContainer) {
        const idx = nextPools[targetPoolIndex].poolTeams.findIndex(
          (pt: any) => pt.id === overIdStr
        );
        if (idx !== -1) insertIndex = idx;
      }
      itemToMove.poolId = targetContainer;
      nextPools[targetPoolIndex].poolTeams.splice(insertIndex, 0, itemToMove);
      nextPools[targetPoolIndex].poolTeams = nextPools[targetPoolIndex].poolTeams.map(
        (pt: any, i: number) => ({ ...pt, seed: i + 1 })
      );
    }
  }

  const targetPoolTeamIds =
    targetContainer !== 'unassigned'
      ? (nextPools.find((p) => p.id === targetContainer)?.poolTeams || []).map((pt: any) =>
          pt.id && !String(pt.id).startsWith('temp-') ? pt.id : teamId
        )
      : [];

  return {
    kind: 'move',
    nextPools,
    requiresLateAssignConfirm,
    movePayload: {
      poolTeamId: sourceContainer === 'unassigned' ? null : activeIdStr,
      teamId,
      sourcePoolId: sourceContainer === 'unassigned' ? null : sourceContainer,
      targetPoolId: targetContainer === 'unassigned' ? null : targetContainer,
      targetPoolTeamIds,
    },
  };
}
