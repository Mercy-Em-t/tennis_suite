import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SCORING_RULES,
  formatDateForInput,
  parseScoringRules,
  parseCategoryCsv,
  buildInitialSettingsForm,
  buildSettingsPatchPayload,
} from '../settingsForm';

describe('settingsForm helpers', () => {
  describe('formatDateForInput', () => {
    it('formats a valid date string as local YYYY-MM-DDTHH:mm', () => {
      const dt = new Date(2026, 7, 15, 9, 5);
      expect(formatDateForInput(dt.toISOString())).toBe('2026-08-15T09:05');
    });

    it('returns empty string for null, undefined, or invalid input', () => {
      expect(formatDateForInput(null)).toBe('');
      expect(formatDateForInput(undefined)).toBe('');
      expect(formatDateForInput('not-a-date')).toBe('');
    });
  });

  describe('parseScoringRules', () => {
    it('parses string and numeric JSON values cleanly', () => {
      expect(
        parseScoringRules(
          JSON.stringify({ setsToWin: 3, gamesPerSet: '4', tiebreakAt: 4, advantage: 'No-Ad' })
        )
      ).toEqual({
        setsToWin: '3',
        gamesPerSet: '4',
        tiebreakAt: '4',
        advantage: 'No-Ad',
      });
    });

    it('merges partial rules over defaults', () => {
      expect(parseScoringRules(JSON.stringify({ advantage: 'No-Ad' }))).toEqual({
        ...DEFAULT_SCORING_RULES,
        advantage: 'No-Ad',
      });
    });

    it('falls back to defaults on null or invalid JSON', () => {
      expect(parseScoringRules(null)).toEqual(DEFAULT_SCORING_RULES);
      expect(parseScoringRules('Best of 3')).toEqual(DEFAULT_SCORING_RULES);
      expect(parseScoringRules('[]')).toEqual(DEFAULT_SCORING_RULES);
    });
  });

  describe('parseCategoryCsv', () => {
    it('splits, trims, and removes empty entries', () => {
      expect(parseCategoryCsv(" Men's Singles , , Women's Doubles, ")).toEqual([
        "Men's Singles",
        "Women's Doubles",
      ]);
      expect(parseCategoryCsv(null)).toEqual([]);
    });
  });

  describe('buildInitialSettingsForm', () => {
    it('maps tournament fields to string form state', () => {
      const form = buildInitialSettingsForm({
        name: 'Summer Open',
        location: 'Nairobi',
        matchDuration: 60,
        maxTeams: 32,
        allowMultiCategory: true,
        registrationFee: 1500,
        surfaceType: 'Hard',
      });
      expect(form.name).toBe('Summer Open');
      expect(form.matchDuration).toBe('60');
      expect(form.maxTeams).toBe('32');
      expect(form.allowMultiCategory).toBe('true');
      expect(form.registrationFee).toBe('1500');
      expect(form.startDate).toBe('');
      expect(form.logoUrl).toBe('');
    });
  });

  describe('buildSettingsPatchPayload', () => {
    it('uses host email for default mode and converts ints/dates', () => {
      const payload = buildSettingsPatchPayload({
        form: {
          name: 'Open',
          allowMultiCategory: 'true',
          maxTeams: '16',
          matchDuration: '',
          registrationFee: '500',
          startDate: '2026-08-01T10:00:00.000Z',
          endDate: 'invalid',
          registrationStart: '',
          registrationEnd: '',
          contactEmail: 'custom@example.com',
        },
        contactEmailType: 'default',
        hostEmail: 'host@example.com',
        scoringRules: DEFAULT_SCORING_RULES,
        categories: ["Men's Singles", "Mixed Doubles"],
      });

      expect(payload.contactEmail).toBe('host@example.com');
      expect(payload.allowMultiCategory).toBe(true);
      expect(payload.maxTeams).toBe(16);
      expect(payload.matchDuration).toBeUndefined();
      expect(payload.registrationFee).toBe(500);
      expect(payload.startDate).toBe('2026-08-01T10:00:00.000Z');
      expect(payload.endDate).toBeNull();
      expect(payload.registrationStart).toBeNull();
      expect(payload.categories).toBe("Men's Singles, Mixed Doubles");
      expect(payload.scoringRules).toBe(JSON.stringify(DEFAULT_SCORING_RULES));
    });

    it('keeps custom contact email when selected', () => {
      const payload = buildSettingsPatchPayload({
        form: { allowMultiCategory: 'false', contactEmail: 'org@club.com' },
        contactEmailType: 'custom',
        hostEmail: 'host@example.com',
        scoringRules: DEFAULT_SCORING_RULES,
        categories: [],
      });

      expect(payload.contactEmail).toBe('org@club.com');
      expect(payload.allowMultiCategory).toBe(false);
    });
  });
});
