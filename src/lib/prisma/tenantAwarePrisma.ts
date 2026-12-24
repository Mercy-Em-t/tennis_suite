import { prisma } from '../prisma';

const MODELS_WITH_TOURNAMENT_ID = [
  'Team',
  'Pool',
  'Match',
  'Court',
  'Staff',
  'AuditLog',
  'PreOrder',
  'PlayerStat',
  'FanPrediction',
  'RainmakerFee',
  'PartnerPayout',
  'LedgerEntry',
  'SponsorROI',
  'Equipment',
  'BallCan',
  'FreeAgent',
  'IncidentReport',
  'Transaction',
];

const POOL_TEAM_SCOPED_OPS = [
  'findFirst',
  'findMany',
  'count',
  'updateMany',
  'deleteMany',
];

export function scopeTenantArgs(
  model: string,
  operation: string,
  args: any,
  tournamentId: string
) {
  if (model === 'PoolTeam') {
    if (POOL_TEAM_SCOPED_OPS.includes(operation)) {
      const nextArgs = args ? { ...args } : {};
      nextArgs.where = {
        ...(nextArgs.where || {}),
        pool: {
          ...((nextArgs.where && nextArgs.where.pool) || {}),
          tournamentId,
        },
      };
      return nextArgs;
    }
    return args;
  }

  if (!MODELS_WITH_TOURNAMENT_ID.includes(model)) {
    return args;
  }

  if (
    [
      'findUnique',
      'findFirst',
      'findMany',
      'count',
      'update',
      'updateMany',
      'delete',
      'deleteMany',
    ].includes(operation)
  ) {
    const nextArgs = args ? { ...args } : {};
    nextArgs.where = {
      ...(nextArgs.where || {}),
      tournamentId,
    };
    return nextArgs;
  }

  if (operation === 'create') {
    const nextArgs = args ? { ...args } : {};
    nextArgs.data = {
      ...(nextArgs.data || {}),
      tournamentId,
    };
    return nextArgs;
  }

  if (operation === 'createMany') {
    const nextArgs = args ? { ...args } : {};
    if (Array.isArray(nextArgs.data)) {
      nextArgs.data = nextArgs.data.map((item: any) => ({
        ...item,
        tournamentId,
      }));
    }
    return nextArgs;
  }

  return args;
}

export function getTenantPrisma(tournamentId: string) {
  if (!tournamentId) {
    throw new Error('tournamentId is required for tenant isolation');
  }

  // Create an extension that automatically injects tournamentId into where/data clauses
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const scopedArgs = scopeTenantArgs(model, operation, args, tournamentId);
          return query(scopedArgs);
        },
      },
    },
  });
}
