import { describe, it, expect } from 'vitest';
import {
  extractTournamentCategories,
  getAvailablePoolVersions,
  getUnassignedCategoryTeams,
  canDragPoolItem,
  computePoolDragResult,
} from '../poolsWorkspace';

describe('poolsWorkspace pure helpers', () => {
  it('extracts unique categories from JSON, CSV, and team entries (safe on corrupt JSON)', () => {
    expect(
      extractTournamentCategories({
        categories: '["Singles","Doubles"]',
        teams: [{ categories: '["Mixed"]' }, { categories: '{corrupt' }],
      })
    ).toEqual(['Singles', 'Doubles', 'Mixed']);

    expect(extractTournamentCategories({ categories: 'Open, Seniors', teams: [] })).toEqual([
      'Open',
      'Seniors',
    ]);
    expect(extractTournamentCategories({ categories: null, teams: [] })).toEqual(['Open']);
  });

  it('sorts available pool versions descending numerically', () => {
    const versions = getAvailablePoolVersions(
      [
        { category: 'Open', versionId: 'v1.0' },
        { category: 'Open', versionId: 'v3.0' },
        { category: 'Open', versionId: 'v2.5' },
        { category: 'Mixed', versionId: 'v9.0' },
      ],
      'Open'
    );
    expect(versions).toEqual(['v3.0', 'v2.5', 'v1.0']);
  });

  it('filters unassigned category teams correctly', () => {
    const tournament = {
      teams: [
        { id: 't1', categories: '["Open"]' },
        { id: 't2', categories: '["Open"]' },
        { id: 't3', categories: '["Mixed"]' },
      ],
    };
    const visiblePools = [{ id: 'p1', poolTeams: [{ teamId: 't1' }] }];
    const unassigned = getUnassignedCategoryTeams(tournament, 'Open', visiblePools);
    expect(unassigned.map((u) => u.teamId)).toEqual(['t2']);
  });

  it('gates dragging in read-only and append-only modes', () => {
    const unassigned = [{ id: 't_new' }];
    const visiblePools = [
      {
        id: 'p1',
        poolTeams: [
          { id: 'pt_std', isLateAssign: false },
          { id: 'pt_late', isLateAssign: true },
        ],
      },
    ];

    expect(canDragPoolItem('pt_std', true, false, unassigned, visiblePools)).toBe(false);
    expect(canDragPoolItem('pt_std', false, false, unassigned, visiblePools)).toBe(true);
    expect(canDragPoolItem('pt_std', false, true, unassigned, visiblePools)).toBe(false);
    expect(canDragPoolItem('pt_late', false, true, unassigned, visiblePools)).toBe(true);
    expect(canDragPoolItem('t_new', false, true, unassigned, visiblePools)).toBe(true);
  });

  it('reorders within a pool without mutating input arrays', () => {
    const localPools = [
      {
        id: 'p1',
        category: 'Open',
        versionId: 'v1.0',
        poolTeams: [
          { id: 'pt1', teamId: 't1', seed: 1 },
          { id: 'pt2', teamId: 't2', seed: 2 },
        ],
      },
    ];

    const res = computePoolDragResult({
      localPools,
      visiblePools: localPools,
      unassignedTeams: [],
      activeIdStr: 'pt2',
      overIdStr: 'pt1',
      isAppendOnly: false,
    });

    expect(res.kind).toBe('reorder');
    expect(res.reorderPayload).toEqual({ poolId: 'p1', poolTeams: ['pt2', 'pt1'] });
    expect(res.nextPools[0].poolTeams[0].seed).toBe(1);
    expect(localPools[0].poolTeams[0].id).toBe('pt1'); // original untouched
  });

  it('moves unassigned team into pool with append-only confirmation flag', () => {
    const localPools = [
      { id: 'p1', category: 'Open', versionId: 'v1.0', poolTeams: [{ id: 'pt1', teamId: 't1', seed: 1 }] },
    ];
    const unassigned = [{ id: 't2', teamId: 't2', team: { id: 't2', franchiseName: 'Late Aces' } }];

    const res = computePoolDragResult({
      localPools,
      visiblePools: localPools,
      unassignedTeams: unassigned,
      activeIdStr: 't2',
      overIdStr: 'p1',
      isAppendOnly: true,
      tempId: 'temp-1',
    });

    expect(res.kind).toBe('move');
    expect(res.requiresLateAssignConfirm).toBe(true);
    expect(res.movePayload).toEqual({
      poolTeamId: null,
      teamId: 't2',
      sourcePoolId: null,
      targetPoolId: 'p1',
      targetPoolTeamIds: ['pt1', 't2'],
    });
  });
});
