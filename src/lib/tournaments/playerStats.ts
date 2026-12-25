import { safeParseCategories } from '@/lib/schemas';

export const DEFAULT_TOURNAMENT_CATEGORIES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

export function computePlayerWinRate(schedule: any[] = [], teamId?: string): number {
  if (!schedule.length || !teamId) return 0;
  const completed = schedule.filter((m) => m.status === 'COMPLETED');
  if (completed.length === 0) return 0;
  const wins = completed.filter((m) => m.winnerId === teamId).length;
  return Math.round((wins / completed.length) * 100);
}

export function computeCountdown(
  startDateIso?: string | null,
  nowMs: number = Date.now()
): { d: number; h: number; m: number; s: number } {
  if (!startDateIso) return { d: 0, h: 0, m: 0, s: 0 };
  const targetMs = new Date(startDateIso).getTime();
  if (Number.isNaN(targetMs)) return { d: 0, h: 0, m: 0, s: 0 };
  const distance = targetMs - nowMs;
  if (distance <= 0) return { d: 0, h: 0, m: 0, s: 0 };

  return {
    d: Math.floor(distance / (1000 * 60 * 60 * 24)),
    h: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    m: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
    s: Math.floor((distance % (1000 * 60)) / 1000),
  };
}

export function getTeamCategoriesAndAvailable(
  tournament: { categories?: string | null; allowMultiCategory?: boolean },
  team: { categories?: string | null }
) {
  const teamCategories = safeParseCategories(team?.categories);
  const allCategories = tournament?.categories
    ? tournament.categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
    : DEFAULT_TOURNAMENT_CATEGORIES;

  const availableCategories = allCategories.filter((c) => !teamCategories.includes(c));
  const canAddMore =
    Boolean(tournament?.allowMultiCategory) &&
    teamCategories.length < 3 &&
    availableCategories.length > 0;

  return { teamCategories, allCategories, availableCategories, canAddMore };
}

export function groupScheduleMatches(schedule: any[] = []): Array<{
  label: 'Today' | 'Tomorrow' | 'Upcoming';
  matches: any[];
}> {
  const today = schedule.filter((m, i) => i === 0 || m.status === 'READY');
  const tomorrow = schedule.filter((_, i) => i === 1);
  const upcoming = schedule.filter((_, i) => i > 1);
  return [
    { label: 'Today', matches: today },
    { label: 'Tomorrow', matches: tomorrow },
    { label: 'Upcoming', matches: upcoming },
  ];
}
