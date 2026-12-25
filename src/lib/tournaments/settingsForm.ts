export const DEFAULT_CATEGORIES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  "Mixed Doubles",
] as const;

export interface ScoringRulesConfig {
  setsToWin: string;
  gamesPerSet: string;
  tiebreakAt: string;
  advantage: string;
}

export const DEFAULT_SCORING_RULES: ScoringRulesConfig = {
  setsToWin: '2',
  gamesPerSet: '6',
  tiebreakAt: '6',
  advantage: 'Standard',
};

export function formatDateForInput(d: string | null | undefined): string {
  if (!d) return '';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function parseScoringRules(raw: string | null | undefined): ScoringRulesConfig {
  if (!raw || typeof raw !== 'string') {
    return { ...DEFAULT_SCORING_RULES };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_SCORING_RULES };
    }
    return {
      setsToWin:
        parsed.setsToWin !== undefined && parsed.setsToWin !== null
          ? String(parsed.setsToWin)
          : DEFAULT_SCORING_RULES.setsToWin,
      gamesPerSet:
        parsed.gamesPerSet !== undefined && parsed.gamesPerSet !== null
          ? String(parsed.gamesPerSet)
          : DEFAULT_SCORING_RULES.gamesPerSet,
      tiebreakAt:
        parsed.tiebreakAt !== undefined && parsed.tiebreakAt !== null
          ? String(parsed.tiebreakAt)
          : DEFAULT_SCORING_RULES.tiebreakAt,
      advantage:
        parsed.advantage !== undefined && parsed.advantage !== null
          ? String(parsed.advantage)
          : DEFAULT_SCORING_RULES.advantage,
    };
  } catch {
    return { ...DEFAULT_SCORING_RULES };
  }
}

export function parseCategoryCsv(raw: string | null | undefined): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
}

export function buildInitialSettingsForm(
  t: Record<string, any>
): Record<string, string> {
  return {
    name: t.name ?? '',
    location: t.location ?? '',
    startDate: formatDateForInput(t.startDate),
    endDate: formatDateForInput(t.endDate),
    registrationStart: formatDateForInput(t.registrationStart),
    registrationEnd: formatDateForInput(t.registrationEnd),
    formatType: t.formatType ?? '',
    matchDuration: t.matchDuration != null ? String(t.matchDuration) : '',
    surfaceType: t.surfaceType ?? '',
    maxTeams: t.maxTeams != null ? String(t.maxTeams) : '',
    allowMultiCategory: t.allowMultiCategory ? 'true' : 'false',
    logoUrl: t.logoUrl ?? '',
    sponsorUrl: t.sponsorUrl ?? '',
    contactEmail: t.contactEmail ?? '',
    contactPhone: t.contactPhone ?? '',
    registrationFee: t.registrationFee != null ? String(t.registrationFee) : '',
  };
}

export interface BuildSettingsPatchPayloadArgs {
  form: Record<string, string>;
  contactEmailType: 'default' | 'custom';
  hostEmail?: string;
  scoringRules: ScoringRulesConfig;
  categories: string[];
}

function parseOptionalDate(d: string | undefined): string | null {
  if (!d) return null;
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? null : dt.toISOString();
}

function parseOptionalInt(value: string | undefined): number | undefined {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  const parsed = parseInt(trimmed, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function buildSettingsPatchPayload({
  form,
  contactEmailType,
  hostEmail,
  scoringRules,
  categories,
}: BuildSettingsPatchPayloadArgs) {
  return {
    ...form,
    allowMultiCategory: form.allowMultiCategory === 'true',
    maxTeams: parseOptionalInt(form.maxTeams),
    matchDuration: parseOptionalInt(form.matchDuration),
    registrationFee: parseOptionalInt(form.registrationFee),
    startDate: parseOptionalDate(form.startDate),
    endDate: parseOptionalDate(form.endDate),
    registrationStart: parseOptionalDate(form.registrationStart),
    registrationEnd: parseOptionalDate(form.registrationEnd),
    contactEmail: contactEmailType === 'default' ? hostEmail : form.contactEmail,
    scoringRules: JSON.stringify(scoringRules),
    categories: categories.join(', '),
  };
}
