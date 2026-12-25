import { safeParseBadges } from '@/lib/schemas';

export const XP_LEVELS = [0, 100, 250, 500, 900, 1500, 2500] as const;

export type MyTournamentsTab = 'ACTIVE' | 'UPCOMING' | 'PAST';

export interface DiscoverFilters {
  category: string;
  location: string;
  date: string;
}

export interface PlayerHubUser {
  id?: string;
  name: string;
  avatarUrl?: string | null;
  globalXp?: number;
  badges?: unknown;
}

export interface MyTournamentItem {
  tournamentId: string;
  tournamentName: string;
  isActive: boolean;
  registrationPhase?: string;
  franchiseName: string;
  matchesPlayed: number;
  nextMatchText: string;
}

export interface UpcomingTournamentItem {
  id: string;
  name: string;
  formatType?: string;
  location?: string | null;
  startDate?: string | null;
  registrationPhase?: string;
  categories?: string | null;
  allowMultiCategory?: boolean;
}

export function getXpLevel(xp: number) {
  let level = 1;
  let nextThreshold: number = XP_LEVELS[1];
  let prevThreshold: number = XP_LEVELS[0];
  for (let i = 1; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i]) {
      level = i + 1;
      prevThreshold = XP_LEVELS[i];
      nextThreshold = XP_LEVELS[i + 1] ?? XP_LEVELS[i] + 1000;
    } else {
      nextThreshold = XP_LEVELS[i];
      break;
    }
  }
  const progress = Math.max(
    0,
    Math.min(
      ((xp - prevThreshold) / (nextThreshold - prevThreshold)) * 100,
      100
    )
  );
  return { level, nextThreshold, prevThreshold, progress };
}

export function parseUserBadges(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string');
  }
  if (typeof raw === 'string') {
    return safeParseBadges(raw);
  }
  return [];
}

export function buildPlayerSandboxTournaments(userName: string): MyTournamentItem[] {
  return [
    {
      tournamentId: 'mock-sandbox-pools',
      tournamentName: 'Sandbox Rivals (Pools Stage)',
      isActive: true,
      registrationPhase: 'CLOSED',
      franchiseName: `${userName} Team`,
      matchesPlayed: 0,
      nextMatchText: 'REPORT TO COURT',
    },
    {
      tournamentId: 'mock-sandbox-knockouts',
      tournamentName: 'Sandbox Rivals (Knockouts Stage)',
      isActive: true,
      registrationPhase: 'CLOSED',
      franchiseName: `${userName} Team`,
      matchesPlayed: 3,
      nextMatchText: 'SEMI FINALS',
    },
    {
      tournamentId: 'mock-sandbox-complete',
      tournamentName: 'Sandbox Rivals (Completed)',
      isActive: false,
      registrationPhase: 'CLOSED',
      franchiseName: `${userName} Team`,
      matchesPlayed: 6,
      nextMatchText: 'CHAMPION',
    },
  ];
}

export function filterMyTournaments(
  tournaments: MyTournamentItem[],
  tab: MyTournamentsTab
): MyTournamentItem[] {
  return tournaments.filter((t) => {
    const isUpcoming = !t.isActive && t.registrationPhase !== 'CLOSED';
    const isPast = !t.isActive && t.registrationPhase === 'CLOSED';
    if (tab === 'ACTIVE') return t.isActive;
    if (tab === 'UPCOMING') return isUpcoming;
    if (tab === 'PAST') return isPast;
    return true;
  });
}

export function filterDiscoverTournaments(
  tournaments: UpcomingTournamentItem[],
  filters: DiscoverFilters,
  now: Date = new Date()
): UpcomingTournamentItem[] {
  const categoryFilter = filters.category.trim().toLowerCase();
  const locationFilter = filters.location.trim().toLowerCase();
  const dateFilter = filters.date.trim();

  return tournaments.filter((t) => {
    if (categoryFilter) {
      if (!t.categories || !t.categories.toLowerCase().includes(categoryFilter)) {
        return false;
      }
    }
    if (locationFilter) {
      if (!t.location || !t.location.toLowerCase().includes(locationFilter)) {
        return false;
      }
    }
    if (dateFilter) {
      if (!t.startDate) return false;
      const tournamentDate = new Date(t.startDate);
      if (Number.isNaN(tournamentDate.getTime())) return false;
      if (dateFilter === 'today') {
        if (tournamentDate.toISOString().slice(0, 10) !== now.toISOString().slice(0, 10)) return false;
      } else if (dateFilter === 'this_week') {
        const diffTime = tournamentDate.getTime() - now.getTime();
        if (diffTime < 0 || diffTime > 7 * 24 * 60 * 60 * 1000) return false;
      } else if (dateFilter === 'this_month') {
        if (
          tournamentDate.getMonth() !== now.getMonth() ||
          tournamentDate.getFullYear() !== now.getFullYear()
        ) {
          return false;
        }
      }
    }
    return true;
  });
}
