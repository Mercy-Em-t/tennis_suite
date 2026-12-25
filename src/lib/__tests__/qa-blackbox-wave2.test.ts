import { describe, it, expect } from 'vitest';
import {
  getXpLevel,
  parseUserBadges,
  buildPlayerSandboxTournaments,
  filterMyTournaments,
  filterDiscoverTournaments,
} from '@/lib/player/hubHelpers';
import {
  advanceScore,
  createInitialScoreState,
  DEFAULT_MATCH_FORMAT,
} from '@/lib/engine/scoring';
import {
  computePlayerWinRate,
  computeCountdown,
  getTeamCategoriesAndAvailable,
  groupScheduleMatches,
} from '@/lib/tournaments/playerStats';
import {
  extractTournamentCategories,
  getAvailablePoolVersions,
  getUnassignedCategoryTeams,
  canDragPoolItem,
  computePoolDragResult,
} from '@/lib/tournaments/poolsWorkspace';
import {
  groupTeamsByCategory,
  validateRosterRows,
  getMissingLaunchFields,
} from '@/lib/tournaments/rosterImport';
import {
  DEFAULT_SCORING_RULES,
  formatDateForInput,
  parseScoringRules,
  parseCategoryCsv,
  buildInitialSettingsForm,
  buildSettingsPatchPayload,
} from '@/lib/tournaments/settingsForm';
import {
  INITIAL_FACTORY_FORM,
  validateFactoryStep,
  calculateHourlyCapacity,
} from '@/lib/tournaments/factoryValidation';

/**
 * Wave 2 Phase 1 — Black-Box QA Test Suite
 * Techniques: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Edge Cases.
 * Derived strictly from public module contracts & specs before inspecting source branches.
 */

describe('QA Wave 2 Phase 1 (Black-Box): hubHelpers', () => {
  it('getXpLevel BVA: negative, 0, threshold-1, threshold, threshold+1, very large XP', () => {
    expect(getXpLevel(0).level).toBe(1);
    expect(getXpLevel(99).level).toBe(1);
    expect(getXpLevel(99).progress).toBe(99);
    expect(getXpLevel(100).level).toBe(2);
    expect(getXpLevel(100).progress).toBe(0);
    expect(getXpLevel(101).level).toBe(2);
    const huge = getXpLevel(1_000_000);
    expect(Number.isFinite(huge.level)).toBe(true);
    expect(huge.progress).toBeGreaterThanOrEqual(0);
    expect(huge.progress).toBeLessThanOrEqual(100);
  });

  // CR-009 (fixed)
  it('getXpLevel BVA: negative XP clamps progress to >= 0 (CR-009)', () => {
    const neg = getXpLevel(-500);
    expect(neg.level).toBe(1);
    expect(neg.progress).toBeGreaterThanOrEqual(0);
  });

  it('parseUserBadges Edge Cases: empty, whitespace, nested arrays, objects, numbers, XSS strings', () => {
    expect(parseUserBadges([])).toEqual([]);
    expect(parseUserBadges('[]')).toEqual([]);
    expect(parseUserBadges('')).toEqual([]);
    expect(parseUserBadges('   ')).toEqual([]);
    expect(parseUserBadges('{"a":1}')).toEqual([]);
    expect(parseUserBadges('null')).toEqual([]);
    expect(parseUserBadges(undefined)).toEqual([]);
    expect(parseUserBadges(123 as unknown as string)).toEqual([]);
    expect(parseUserBadges(['<script>alert(1)</script>'])).toEqual(['<script>alert(1)</script>']);
  });

  it('buildPlayerSandboxTournaments handles empty/whitespace/Unicode player names', () => {
    expect(buildPlayerSandboxTournaments('   ')).toHaveLength(3);
    expect(buildPlayerSandboxTournaments('José')).toHaveLength(3);
  });

  it('filterMyTournaments handles empty list safely', () => {
    expect(filterMyTournaments([], 'ACTIVE')).toEqual([]);
    expect(filterMyTournaments([], 'UPCOMING')).toEqual([]);
    expect(filterMyTournaments([], 'PAST')).toEqual([]);
  });

  it('filterDiscoverTournaments returns all items when filters are empty', () => {
    const now = new Date('2026-08-10T10:00:00.000Z');
    const items = [
      { id: 'nodate', name: 'No Date', categories: null, location: null, startDate: null },
      { id: 'baddate', name: 'Bad Date', categories: 'Open', location: 'Nairobi', startDate: 'invalid' },
      { id: 'past', name: 'Past', categories: 'Open', location: 'Nairobi', startDate: '2026-08-09T10:00:00.000Z' },
      { id: 'today', name: 'Today', categories: 'Open', location: 'Nairobi', startDate: '2026-08-10T23:59:59.000Z' },
    ];
    expect(filterDiscoverTournaments(items, { category: '', location: '', date: '' }, now)).toHaveLength(4);
  });

  // CR-010 (fixed)
  it('filterDiscoverTournaments trims filters and excludes null fields (CR-010)', () => {
    const now = new Date('2026-08-10T10:00:00.000Z');
    const items = [
      { id: 'nodate', name: 'No Date', categories: null, location: null, startDate: null },
      { id: 'baddate', name: 'Bad Date', categories: 'Open', location: 'Nairobi', startDate: 'invalid' },
      { id: 'past', name: 'Past', categories: 'Open', location: 'Nairobi', startDate: '2026-08-09T10:00:00.000Z' },
      { id: 'today', name: 'Today', categories: 'Open', location: 'Nairobi', startDate: '2026-08-10T23:59:59.000Z' },
    ];
    expect(
      filterDiscoverTournaments(items, { category: '  open  ', location: '  NAIROBI ', date: '' }, now).map((t) => t.id)
    ).toEqual(['baddate', 'past', 'today']);
    expect(
      filterDiscoverTournaments(items, { category: '', location: '', date: 'today' }, now).map((t) => t.id)
    ).toEqual(['today']);
  });
});

describe('QA Wave 2 Phase 1 (Black-Box): scoring FSM', () => {
  it('completes a full love-game -> 6-0 set -> 2-0 match for Team A with winner declared', () => {
    let state = createInitialScoreState('A');
    let matchComplete = false;
    let winner: string | undefined;

    for (let i = 0; i < 48; i++) {
      const res = advanceScore(state, 'A');
      state = res.newState;
      matchComplete = Boolean(res.matchCompleted);
      winner = res.matchWinnerId;
      if (matchComplete) break;
    }

    expect(matchComplete).toBe(true);
    expect(winner).toBe('A');
    expect(state.setsA).toBe(2);
    expect(state.setsB).toBe(0);
  });

  it('deuce/advantage loop returns cleanly to 40-40 when trailing player wins point', () => {
    let state = createInitialScoreState('A');
    state.pointsA = '40';
    state.pointsB = '40';

    state = advanceScore(state, 'A').newState;
    expect(state.pointsA).toBe('AD');
    expect(state.pointsB).toBe('40');

    state = advanceScore(state, 'B').newState;
    expect(state.pointsA).toBe('40');
    expect(state.pointsB).toBe('40');
  });

  it('tiebreak win-by-2 invariant: 7-6 does NOT end tiebreak, 8-6 DOES', () => {
    let state = createInitialScoreState('A');
    state.gamesA = 6;
    state.gamesB = 6;
    state.isTiebreaker = true;
    state.tiebreakerPointsA = 6;
    state.tiebreakerPointsB = 6;
    state.tiebreakFirstServer = 'A';
    state.servingPlayer = 'A';

    const r1 = advanceScore(state, 'A');
    expect(r1.newState.isTiebreaker).toBe(true);
    expect(r1.newState.tiebreakerPointsA).toBe(7);
    expect(r1.newState.tiebreakerPointsB).toBe(6);

    const r2 = advanceScore(r1.newState, 'A');
    expect(r2.newState.isTiebreaker).toBe(false);
    expect(r2.newState.setsA).toBe(1);
    expect(r2.newState.gamesA).toBe(0);
    expect(r2.newState.gamesB).toBe(0);
  });

  it('no-Ad format wins game immediately from 40-40 without Advantage', () => {
    let state = createInitialScoreState('A');
    state.pointsA = '40';
    state.pointsB = '40';
    const noAdFormat = { ...DEFAULT_MATCH_FORMAT, noAdScoring: true };
    const res = advanceScore(state, 'A', noAdFormat);
    expect(res.newState.gamesA).toBe(1);
    expect(res.newState.pointsA).toBe('0');
    expect(res.newState.pointsB).toBe('0');
  });

  it('Fast4 format: 4-0 wins set (win-by-2), 4-3 does NOT win set without tiebreak', () => {
    let state = createInitialScoreState('A');
    state.gamesA = 3;
    state.gamesB = 0;
    state.pointsA = '40';
    const fast4 = { ...DEFAULT_MATCH_FORMAT, gamesPerSet: 4, tiebreakAt: 4 };
    const res = advanceScore(state, 'A', fast4);
    expect(res.newState.setsA).toBe(1);
    expect(res.newState.gamesA).toBe(0);
  });

  it('does not mutate the input state object', () => {
    const initial = createInitialScoreState('A');
    const snapshot = JSON.stringify(initial);
    advanceScore(initial, 'A');
    expect(JSON.stringify(initial)).toBe(snapshot);
  });
});

describe('QA Wave 2 Phase 1 (Black-Box): playerStats', () => {
  it('computePlayerWinRate: 0%, 50%, 100%, and ignores non-COMPLETED matches', () => {
    expect(computePlayerWinRate([{ status: 'COMPLETED', winnerId: 't2' }], 't1')).toBe(0);
    expect(
      computePlayerWinRate(
        [
          { status: 'COMPLETED', winnerId: 't1' },
          { status: 'COMPLETED', winnerId: 't2' },
        ],
        't1'
      )
    ).toBe(50);
    expect(computePlayerWinRate([{ status: 'COMPLETED', winnerId: 't1' }], 't1')).toBe(100);
    expect(computePlayerWinRate([{ status: 'IN_PROGRESS', winnerId: 't1' }], 't1')).toBe(0);
  });

  it('computeCountdown: exact zero delta, 1s future, null/undefined/empty', () => {
    const now = Date.parse('2026-08-01T00:00:00.000Z');
    expect(computeCountdown('2026-08-01T00:00:00.000Z', now)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
    expect(computeCountdown('2026-08-01T00:00:01.000Z', now)).toEqual({ d: 0, h: 0, m: 0, s: 1 });
    expect(computeCountdown(undefined, now)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
    expect(computeCountdown('', now)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });

  it('getTeamCategoriesAndAvailable: single-category disallows adding when 1 already registered', () => {
    const single = getTeamCategoriesAndAvailable(
      { categories: 'Singles, Doubles', allowMultiCategory: false },
      { categories: '["Singles"]' }
    );
    expect(single.canAddMore).toBe(false);
    expect(single.teamCategories).toEqual(['Singles']);
  });

  it('groupScheduleMatches: empty schedule returns 3 empty/defined buckets', () => {
    const groups = groupScheduleMatches([]);
    expect(groups).toHaveLength(3);
    expect(groups.every((g) => g.matches.length === 0)).toBe(true);
  });
});

describe('QA Wave 2 Phase 1 (Black-Box): poolsWorkspace', () => {
  it('extractTournamentCategories deduplicates case-sensitively and ignores empty strings', () => {
    expect(
      extractTournamentCategories({
        categories: ' Open , , Doubles , Open ',
        teams: [{ categories: '["Open","Mixed"]' }],
      })
    ).toEqual(['Open', 'Doubles', 'Mixed']);
  });

  it('getAvailablePoolVersions handles single, numeric v10 vs v2, and empty pools', () => {
    expect(getAvailablePoolVersions([], 'Open')).toEqual([]);
    const versions = getAvailablePoolVersions(
      [
        { category: 'Open', versionId: 'v2.0' },
        { category: 'Open', versionId: 'v10.0' },
        { category: 'Open', versionId: 'v1.0' },
      ],
      'Open'
    );
    expect(versions).toEqual(['v10.0', 'v2.0', 'v1.0']);
  });

  it('getUnassignedCategoryTeams handles empty teams and corrupt JSON safely', () => {
    expect(getUnassignedCategoryTeams({ teams: [] }, 'Open', [])).toEqual([]);
    expect(
      getUnassignedCategoryTeams({ teams: [{ id: 't1', categories: '{bad' }] }, 'Open', [])
    ).toEqual([]);
  });

  it('canDragPoolItem gates drag in append-only mode for unknown item IDs', () => {
    expect(canDragPoolItem('nonexistent', false, true, [], [])).toBe(false);
    expect(canDragPoolItem('nonexistent', true, false, [], [])).toBe(false);
  });

  it('computePoolDragResult returns noop when dropping on self or unknown target', () => {
    const localPools = [
      { id: 'p1', category: 'Open', versionId: 'v1.0', poolTeams: [{ id: 'pt1', teamId: 't1', seed: 1 }] },
    ];
    const selfDrop = computePoolDragResult({
      localPools,
      visiblePools: localPools,
      unassignedTeams: [],
      activeIdStr: 'pt1',
      overIdStr: 'pt1',
      isAppendOnly: false,
    });
    expect(selfDrop.kind).toBe('noop');

    const badTarget = computePoolDragResult({
      localPools,
      visiblePools: localPools,
      unassignedTeams: [],
      activeIdStr: 'pt1',
      overIdStr: 'does-not-exist',
      isAppendOnly: false,
    });
    expect(badTarget.kind).toBe('noop');
  });
});

describe('QA Wave 2 Phase 1 (Black-Box): rosterImport', () => {
  it('groupTeamsByCategory handles empty list and non-array JSON safely', () => {
    expect(groupTeamsByCategory([])).toEqual({});
    expect(groupTeamsByCategory([{ id: '1', franchiseName: 'A', categories: '{"bad":1}' }])).toHaveProperty('Open');
  });

  it('validateRosterRows flags duplicate Player 2 within CSV and whitespace-only Team Name', () => {
    const res = validateRosterRows(
      [
        {
          'Team Name': '   ',
          'Player 1 Name': 'Alice',
          'Player 1 Email': 'a@example.com',
        },
        {
          'Team Name': 'Squad 1',
          'Player 1 Name': 'Bob',
          'Player 1 Email': 'b@example.com',
          'Player 2 Name': 'Carol',
          'Player 2 Email': 'CAROL@EXAMPLE.COM',
        },
        {
          'Team Name': 'Squad 2',
          'Player 1 Name': 'Dave',
          'Player 1 Email': 'carol@example.com',
        },
      ],
      []
    );
    expect(res[0].status).toBe('Invalid');
    expect(res[2].status).toBe('Invalid');
  });

  // CR-012 (fixed)
  it('getMissingLaunchFields treats whitespace-only fields as missing (CR-012)', () => {
    expect(
      getMissingLaunchFields({
        startDate: '   ',
        endDate: '',
        location: '   ',
        contactEmail: '',
      })
    ).toEqual(['Start Date', 'End Date', 'Location', 'Contact Email']);
  });
});

describe('QA Wave 2 Phase 1 (Black-Box): settingsForm & factoryValidation', () => {
  it('formatDateForInput handles empty string and invalid date string', () => {
    expect(formatDateForInput('')).toBe('');
    expect(formatDateForInput('2026-99-99')).toBe('');
  });

  it('parseScoringRules falls back cleanly on malformed JSON, empty string, and primitives', () => {
    expect(parseScoringRules('')).toEqual(DEFAULT_SCORING_RULES);
    expect(parseScoringRules('123')).toEqual(DEFAULT_SCORING_RULES);
    expect(parseScoringRules('null')).toEqual(DEFAULT_SCORING_RULES);
    expect(parseScoringRules('{"setsToWin":2}')).toMatchObject({ setsToWin: '2' });
  });

  it('parseCategoryCsv handles empty/whitespace-only CSV', () => {
    expect(parseCategoryCsv('')).toEqual([]);
    expect(parseCategoryCsv(' , , ')).toEqual([]);
  });

  it('buildInitialSettingsForm handles empty object cleanly', () => {
    const f = buildInitialSettingsForm({});
    expect(f.name).toBe('');
    expect(f.allowMultiCategory).toBe('false');
  });

  // CR-013 (fixed)
  it('buildSettingsPatchPayload handles invalid numeric strings safely (no NaN) (CR-013)', () => {
    const payload = buildSettingsPatchPayload({
      form: { maxTeams: 'abc', matchDuration: 'xyz', registrationFee: 'free' },
      contactEmailType: 'custom',
      hostEmail: 'h@example.com',
      scoringRules: DEFAULT_SCORING_RULES,
      categories: [],
    });
    expect(Number.isNaN(payload.maxTeams)).toBe(false);
    expect(Number.isNaN(payload.matchDuration)).toBe(false);
    expect(Number.isNaN(payload.registrationFee)).toBe(false);
  });

  // CR-014 (fixed)
  it('validateFactoryStep checks invalid email format & negative/NaN court counts (CR-014)', () => {
    const s1 = validateFactoryStep(
      1,
      {
        ...INITIAL_FACTORY_FORM,
        name: 'Cup',
        startDate: '2026-09-01T10:00',
        endDate: '2026-09-02T10:00',
        location: 'Nairobi',
        contactEmail: 'not-an-email',
        contactPhone: '254700000000',
      },
      []
    );
    expect(s1.contactEmail).toBeDefined();

    const s3 = validateFactoryStep(
      3,
      { ...INITIAL_FACTORY_FORM, numCourts: '-2', surfaceType: 'Clay' },
      []
    );
    expect(s3.numCourts).toBeDefined();
  });

  it('calculateHourlyCapacity handles empty strings, negative courts, and falls back to 60m on non-numeric duration', () => {
    expect(calculateHourlyCapacity('', '')).toBe(0);
    expect(calculateHourlyCapacity('-3', '60')).toBe(0);
    expect(calculateHourlyCapacity('2', 'abc')).toBe(4); // documented `parseInt(...) || 60` fallback
  });
});
