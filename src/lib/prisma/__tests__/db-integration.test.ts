import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { scopeTenantArgs } from '../tenantAwarePrisma';

const testDbUrl = process.env.TEST_DATABASE_URL;
const RUN_ID = `vv_${Date.now()}`;

describe.skipIf(!testDbUrl)('PostgreSQL Integration & Tenant Isolation (Decision D8)', () => {
  let db: PrismaClient;
  let hostId = '';
  let t1Id = '';
  let t2Id = '';
  let pool1Id = '';
  let pool2Id = '';
  let team1Id = '';
  let team2Id = '';

  beforeAll(async () => {
    db = new PrismaClient({
      datasources: { db: { url: testDbUrl } },
    });

    const host = await db.user.create({
      data: {
        name: 'DB Test Host',
        email: `${RUN_ID}_host@example.com`,
        role: 'HOST',
        passwordHash: null, // Decision D7: nullable passwordHash allowed
      },
    });
    hostId = host.id;

    const t1 = await db.tournament.create({
      data: {
        name: `${RUN_ID} Tourney 1`,
        slug: `${RUN_ID}-t1`,
        formatType: 'Standard',
        maxTeams: 16,
        hostId,
      },
    });
    const t2 = await db.tournament.create({
      data: {
        name: `${RUN_ID} Tourney 2`,
        slug: `${RUN_ID}-t2`,
        formatType: 'Standard',
        maxTeams: 16,
        hostId,
      },
    });
    t1Id = t1.id;
    t2Id = t2.id;

    const pool1 = await db.pool.create({
      data: { name: 'Pool A', category: 'Open', tournamentId: t1Id },
    });
    const pool2 = await db.pool.create({
      data: { name: 'Pool A', category: 'Open', tournamentId: t2Id },
    });
    pool1Id = pool1.id;
    pool2Id = pool2.id;

    const team1 = await db.team.create({
      data: { franchiseName: `${RUN_ID}_T1`, tournamentId: t1Id },
    });
    const team2 = await db.team.create({
      data: { franchiseName: `${RUN_ID}_T2`, tournamentId: t2Id },
    });
    team1Id = team1.id;
    team2Id = team2.id;

    await db.poolTeam.create({ data: { poolId: pool1Id, teamId: team1Id, seed: 1 } });
    await db.poolTeam.create({ data: { poolId: pool2Id, teamId: team2Id, seed: 1 } });

    await db.transaction.create({
      data: {
        amount: 1500,
        phoneNumber: '254700000001',
        tournamentId: t1Id,
        teamName: `${RUN_ID}_T1`,
        categories: JSON.stringify({ list: ['Open'] }),
      },
    });
    await db.transaction.create({
      data: {
        amount: 1500,
        phoneNumber: '254700000002',
        tournamentId: t2Id,
        teamName: `${RUN_ID}_T2`,
        categories: JSON.stringify({ list: ['Open'] }),
      },
    });
  });

  afterAll(async () => {
    if (!db) return;
    await db.ledgerEntry.deleteMany({ where: { tournamentId: { in: [t1Id, t2Id] } } });
    await db.transaction.deleteMany({ where: { tournamentId: { in: [t1Id, t2Id] } } });
    await db.poolTeam.deleteMany({ where: { poolId: { in: [pool1Id, pool2Id] } } });
    await db.pool.deleteMany({ where: { tournamentId: { in: [t1Id, t2Id] } } });
    await db.team.deleteMany({ where: { tournamentId: { in: [t1Id, t2Id] } } });
    await db.tournament.deleteMany({ where: { id: { in: [t1Id, t2Id] } } });
    await db.user.deleteMany({ where: { email: { startsWith: RUN_ID } } });
    await db.$disconnect();
  });

  it('allows nullable User.passwordHash and enforces unique email', async () => {
    const user = await db.user.findUnique({ where: { id: hostId } });
    expect(user?.passwordHash).toBeNull();

    await expect(
      db.user.create({
        data: { name: 'Dup', email: `${RUN_ID}_host@example.com` },
      })
    ).rejects.toThrow();
  });

  it('enforces @@unique([poolId, teamId]) on PoolTeam', async () => {
    await expect(
      db.poolTeam.create({ data: { poolId: pool1Id, teamId: team1Id, seed: 2 } })
    ).rejects.toThrow();
  });

  it('isolates Team, Transaction, and PoolTeam queries via scopeTenantArgs', async () => {
    const teams = await db.team.findMany(scopeTenantArgs('Team', 'findMany', {}, t1Id));
    expect(teams).toHaveLength(1);
    expect(teams[0].id).toBe(team1Id);

    const txs = await db.transaction.findMany(scopeTenantArgs('Transaction', 'findMany', {}, t1Id));
    expect(txs).toHaveLength(1);
    expect(txs[0].tournamentId).toBe(t1Id);

    const poolTeams = await db.poolTeam.findMany(scopeTenantArgs('PoolTeam', 'findMany', {}, t1Id));
    expect(poolTeams).toHaveLength(1);
    expect(poolTeams[0].teamId).toBe(team1Id);
  });

  it('persists atomic REGISTERED Team + balanced LedgerEntry inside $transaction', async () => {
    const result = await db.$transaction(async (tx) => {
      const team = await tx.team.create({
        data: {
          franchiseName: `${RUN_ID}_PAID`,
          tournamentId: t1Id,
          status: 'ACTIVE',
          paymentStatus: 'REGISTERED',
          categories: JSON.stringify(['Open']),
        },
      });
      const ledger = await tx.ledgerEntry.create({
        data: {
          tournamentId: t1Id,
          teamId: team.id,
          grossAmount: 2000,
          platformFee: 100,
          hostPayout: 1900,
        },
      });
      return { team, ledger };
    });

    expect(result.team.paymentStatus).toBe('REGISTERED');
    expect(result.ledger.platformFee + result.ledger.hostPayout).toBe(result.ledger.grossAmount);
  });
});
