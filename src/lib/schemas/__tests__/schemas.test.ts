import { describe, it, expect } from 'vitest';
import {
  UserRoleSchema,
  RegistrationPhaseSchema,
  TournamentStageSchema,
  PoolStatusSchema,
  MatchStatusSchema,
  safeParseScoreState,
  safeParseCategories,
  safeParseTransactionCategories,
  safeParsePoolTeamStats,
  safeParseBadges,
  safeParseAvailability,
  MpesaCallbackPayloadSchema,
} from '../index';

describe('Canonical Zod Schemas & Safe Parsers', () => {
  it('validates canonical enum values and rejects unknown strings', () => {
    expect(UserRoleSchema.safeParse('REFEREE').success).toBe(true);
    expect(UserRoleSchema.safeParse('DELEGATE').success).toBe(true);
    expect(UserRoleSchema.safeParse('SUPER_WIZARD').success).toBe(false);

    expect(RegistrationPhaseSchema.safeParse('PRE_REGISTRATION').success).toBe(true);
    expect(RegistrationPhaseSchema.safeParse('EARLY').success).toBe(true);
    expect(RegistrationPhaseSchema.safeParse('INVALID').success).toBe(false);

    expect(TournamentStageSchema.safeParse('FINAL').success).toBe(true);
    expect(TournamentStageSchema.safeParse('SEMI').success).toBe(true);
    expect(TournamentStageSchema.safeParse('FINALS').success).toBe(false);

    expect(MatchStatusSchema.safeParse('REQUIRES_INTERVENTION').success).toBe(true);
    expect(MatchStatusSchema.safeParse('READY').success).toBe(false);

    expect(PoolStatusSchema.safeParse('AWAITING_APPROVAL').success).toBe(true);
    expect(PoolStatusSchema.safeParse('PUBLISHED').success).toBe(true);
    expect(PoolStatusSchema.safeParse('COMMITTED').success).toBe(true);
    expect(PoolStatusSchema.safeParse('UNKNOWN').success).toBe(false);
  });

  it('safely parses ScoreState JSON and plain objects without throwing on corrupt payloads', () => {
    const valid = safeParseScoreState(
      JSON.stringify({ pointsA: '30', pointsB: '15', gamesA: 4, gamesB: 3, setsA: 1, setsB: 0 })
    );
    expect(valid).toMatchObject({ pointsA: '30', pointsB: '15', gamesA: 4, isTiebreaker: false });

    const fromObj = safeParseScoreState({
      pointsA: '40',
      pointsB: 'AD',
      gamesA: 5,
      gamesB: 5,
      setsA: 0,
      setsB: 1,
    });
    expect(fromObj).toMatchObject({ pointsA: '40', pointsB: 'AD', setsB: 1 });

    expect(safeParseScoreState('{bad json')).toBeNull();
    expect(safeParseScoreState({ pointsA: '99' })).toBeNull();
    expect(safeParseScoreState(null)).toBeNull();
  });

  it('parses Team categories and both Transaction.categories formats', () => {
    expect(safeParseCategories('["Men\'s Singles","Doubles"]')).toEqual([
      "Men's Singles",
      'Doubles',
    ]);
    expect(safeParseCategories('not-json')).toEqual([]);

    expect(
      safeParseTransactionCategories(
        JSON.stringify({ list: ['Open', 'Mixed'], email: 'player@example.com' })
      )
    ).toEqual({ list: ['Open', 'Mixed'], email: 'player@example.com' });

    // Legacy array shape
    expect(safeParseTransactionCategories('["Open"]')).toEqual({
      list: ['Open'],
      email: undefined,
    });
    expect(safeParseTransactionCategories('{corrupt')).toEqual({ list: [] });
  });

  it('safely parses PoolTeam stats, badges, and availability', () => {
    expect(safeParsePoolTeamStats('{"wins":2,"losses":1,"setsDiff":3}')).toMatchObject({
      wins: 2,
      losses: 1,
      setsDiff: 3,
    });
    expect(safeParsePoolTeamStats(undefined)).toEqual({ wins: 0, losses: 0 });
    expect(safeParseBadges('["FIRST_WIN"]')).toEqual(['FIRST_WIN']);
    expect(safeParseBadges('{}')).toEqual([]);
    expect(safeParseAvailability('{"mon":["09:00-12:00"]}')).toEqual({
      mon: ['09:00-12:00'],
    });
    expect(safeParseAvailability('bad')).toEqual({});
  });

  it('validates MpesaCallbackPayloadSchema', () => {
    expect(
      MpesaCallbackPayloadSchema.safeParse({
        gateway_transaction_id: 'gw_123',
        status: 'COMPLETED',
        mpesa_receipt: 'SGF12345',
        source_reference: 'TeamAlpha',
      }).success
    ).toBe(true);
    expect(MpesaCallbackPayloadSchema.safeParse({ status: 'COMPLETED' }).success).toBe(false);
  });
});
