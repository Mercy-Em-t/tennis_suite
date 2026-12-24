import { describe, it, expect } from 'vitest';
import { getTenantPrisma, scopeTenantArgs } from '../tenantAwarePrisma';

describe('tenantAwarePrisma (Decision D5)', () => {
  it('throws when tournamentId is empty', () => {
    expect(() => getTenantPrisma('')).toThrow('tournamentId is required for tenant isolation');
  });

  it('injects tournamentId into Team and Transaction read/write queries', () => {
    const teamFind = scopeTenantArgs('Team', 'findMany', { where: { status: 'ACTIVE' } }, 't_1');
    expect(teamFind.where).toEqual({ status: 'ACTIVE', tournamentId: 't_1' });

    const txFind = scopeTenantArgs('Transaction', 'findMany', undefined, 't_1');
    expect(txFind.where).toEqual({ tournamentId: 't_1' });

    const txCreate = scopeTenantArgs(
      'Transaction',
      'create',
      { data: { amount: 1500, teamName: 'Aces' } },
      't_1'
    );
    expect(txCreate.data).toEqual({ amount: 1500, teamName: 'Aces', tournamentId: 't_1' });
  });

  it('scopes PoolTeam via pool.tournamentId and never injects data.tournamentId', () => {
    const poolTeamFind = scopeTenantArgs(
      'PoolTeam',
      'findMany',
      { where: { seed: 1 } },
      't_99'
    );
    expect(poolTeamFind.where).toEqual({ seed: 1, pool: { tournamentId: 't_99' } });

    const poolTeamCreate = scopeTenantArgs(
      'PoolTeam',
      'create',
      { data: { poolId: 'p_1', teamId: 'tm_1' } },
      't_99'
    );
    expect(poolTeamCreate.data).toEqual({ poolId: 'p_1', teamId: 'tm_1' });
    expect(poolTeamCreate.data.tournamentId).toBeUndefined();
  });
});
