import { safeParseCategories } from '@/lib/schemas';

export interface CsvPreviewRow {
  original: Record<string, any>;
  index: number;
  teamName: string;
  p1Name: string;
  p1Email: string;
  p2Name: string;
  p2Email: string;
  category: string;
  status: 'Valid' | 'Invalid';
  errors: string[];
}

export function groupTeamsByCategory(teams: any[] = []): Record<string, any[]> {
  const map: Record<string, any[]> = {};
  for (const team of teams) {
    const parsed = safeParseCategories(team?.categories);
    const categories = parsed.length > 0 ? parsed : ['Open'];
    for (const cat of categories) {
      if (!map[cat]) map[cat] = [];
      map[cat].push(team);
    }
  }
  return map;
}

export function validateRosterRows(
  rows: Record<string, any>[],
  existingTeams: any[] = []
): CsvPreviewRow[] {
  const seenTeamNames = new Set<string>();
  const seenEmails = new Set<string>();

  const existingTeamNames = new Set(
    existingTeams
      .map((t) => (t?.franchiseName || '').toLowerCase())
      .filter(Boolean)
  );
  const existingEmails = new Set(
    existingTeams.flatMap((t) =>
      (t?.players || []).map((p: any) => (p?.email || '').toLowerCase()).filter(Boolean)
    )
  );

  return rows.map((row, index) => {
    const teamName = String(row['Team Name'] || '').trim();
    const p1Name = String(row['Player 1 Name'] || '').trim();
    const p1Email = String(row['Player 1 Email'] || '').trim();
    const p2Name = String(row['Player 2 Name'] || '').trim();
    const p2Email = String(row['Player 2 Email'] || '').trim();
    const category = String(row['Category'] || 'Open').trim() || 'Open';

    const errors: string[] = [];
    if (!teamName) errors.push('Missing Team Name');
    if (!p1Name) errors.push('Missing Player 1 Name');
    if (!p1Email) errors.push('Missing Player 1 Email');

    if (teamName) {
      const key = teamName.toLowerCase();
      if (seenTeamNames.has(key)) errors.push('Duplicate Team Name in this CSV');
      seenTeamNames.add(key);
      if (existingTeamNames.has(key)) errors.push('Team Name already registered');
    }

    if (p1Email) {
      const key = p1Email.toLowerCase();
      if (seenEmails.has(key)) errors.push('Duplicate Player 1 in this CSV');
      seenEmails.add(key);
      if (existingEmails.has(key)) errors.push('Player 1 already registered');
    }

    if (p2Email) {
      const key = p2Email.toLowerCase();
      if (seenEmails.has(key)) errors.push('Duplicate Player 2 in this CSV');
      seenEmails.add(key);
      if (existingEmails.has(key)) errors.push('Player 2 already registered');
    }

    return {
      original: row,
      index,
      teamName,
      p1Name,
      p1Email,
      p2Name,
      p2Email,
      category,
      status: errors.length === 0 ? 'Valid' : 'Invalid',
      errors,
    };
  });
}

export function getMissingLaunchFields(tournament: {
  startDate?: any;
  endDate?: any;
  location?: string | null;
  contactEmail?: string | null;
}): string[] {
  const isBlank = (v: unknown) => (typeof v === 'string' ? !v.trim() : !v);
  const missing: string[] = [];
  if (isBlank(tournament.startDate)) missing.push('Start Date');
  if (isBlank(tournament.endDate)) missing.push('End Date');
  if (isBlank(tournament.location)) missing.push('Location');
  if (isBlank(tournament.contactEmail)) missing.push('Contact Email');
  return missing;
}
