import { z } from 'zod';

// ---------------------------------------------------------------------------
// Canonical Status, Role & Phase Enums (aligned with Spec 01 & 01B Decision D2)
// ---------------------------------------------------------------------------

export const UserRoleSchema = z.enum([
  'PLAYER',
  'HOST',
  'REFEREE',
  'MARSHALL',
  'BROADCASTER',
  'DIRECTOR',
  'ADMIN',
  'DELEGATE',
  'MONITOR',
  'MANAGER',
  'UMPIRE',
  'NETWORK',
]);

export const TournamentLifecyclePhaseSchema = z.enum([
  'PRE_TOURNAMENT',
  'DURING_TOURNAMENT',
  'POST_TOURNAMENT',
  'ARCHIVED',
]);

export const RegistrationPhaseSchema = z.enum([
  'PRE_REGISTRATION',
  'CLOSED',
  'EARLY',
  'LATE',
]);

export const TournamentStageSchema = z.enum([
  'POOL',
  'KNOCKOUTS',
  'SEMI',
  'FINAL',
]);

export const TournamentGlobalStateSchema = z.enum(['NORMAL', 'SUSPENDED']);

export const TeamStatusSchema = z.enum(['ACTIVE', 'WITHDRAWN', 'DISQUALIFIED']);

export const PaymentStatusSchema = z.enum(['PENDING_PAYMENT', 'REGISTERED']);

export const PoolStatusSchema = z.enum([
  'AWAITING_APPROVAL',
  'ACTIVE',
  'PUBLISHED',
  'COMMITTED',
  'LOCKED',
]);

export const MatchStatusSchema = z.enum([
  'PENDING',
  'SCHEDULED',
  'IN_PROGRESS',
  'DISPUTED',
  'COMPLETED',
  'REQUIRES_INTERVENTION',
]);

export const CourtStatusSchema = z.enum([
  'IDLE',
  'WARMUP',
  'IN_PROGRESS',
  'MAINTENANCE',
]);

export const StaffRoleSchema = z.enum(['REFEREE', 'MARSHALL', 'ADMIN']);

export const StaffStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

export const TransactionStatusSchema = z.enum(['PENDING', 'COMPLETED', 'FAILED']);

export const IncidentTypeSchema = z.enum([
  'MEDICAL',
  'CODE_VIOLATION',
  'DISPUTE',
]);

export const CurrencySchema = z.enum(['KES', 'USD']);

// ---------------------------------------------------------------------------
// Embedded JSON-in-String Payload Schemas & Safe Parsers
// ---------------------------------------------------------------------------

export const TennisPointSchema = z.enum(['0', '15', '30', '40', 'AD']);

export const ScoreStateSchema = z.object({
  pointsA: TennisPointSchema.default('0'),
  pointsB: TennisPointSchema.default('0'),
  gamesA: z.number().int().min(0).default(0),
  gamesB: z.number().int().min(0).default(0),
  setsA: z.number().int().min(0).default(0),
  setsB: z.number().int().min(0).default(0),
  isTiebreaker: z.boolean().default(false),
  tiebreakerPointsA: z.number().int().min(0).default(0),
  tiebreakerPointsB: z.number().int().min(0).default(0),
  servingPlayer: z.enum(['A', 'B']).optional(),
  tiebreakFirstServer: z.enum(['A', 'B']).optional(),
});

export type ScoreStateDTO = z.infer<typeof ScoreStateSchema>;

export const TeamCategoriesSchema = z.array(z.string().min(1));

export const TransactionCategoriesObjectSchema = z.object({
  list: z.array(z.string().min(1)).default([]),
  email: z.string().email().optional(),
});

export const TransactionCategoriesSchema = z.union([
  TransactionCategoriesObjectSchema,
  z.array(z.string().min(1)).transform((list) => ({ list, email: undefined })),
]);

export const PoolTeamStatsSchema = z
  .object({
    wins: z.number().int().min(0).default(0),
    losses: z.number().int().min(0).default(0),
    setsWon: z.number().int().min(0).optional(),
    setsLost: z.number().int().min(0).optional(),
    gamesWon: z.number().int().min(0).optional(),
    gamesLost: z.number().int().min(0).optional(),
  })
  .passthrough();

export const UserBadgesSchema = z.array(z.string());

export const UserAvailabilitySchema = z.record(z.string(), z.array(z.string()));

function safeJsonParse(raw: string | null | undefined): unknown {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function safeParseScoreState(raw: unknown): ScoreStateDTO | null {
  const candidate =
    typeof raw === 'string'
      ? safeJsonParse(raw)
      : raw && typeof raw === 'object'
        ? raw
        : undefined;
  if (candidate === undefined) return null;
  const result = ScoreStateSchema.safeParse(candidate);
  return result.success ? result.data : null;
}

export function safeParseCategories(raw: string | null | undefined): string[] {
  const parsed = safeJsonParse(raw);
  const result = TeamCategoriesSchema.safeParse(parsed);
  return result.success ? result.data : [];
}

export function safeParseTransactionCategories(
  raw: string | null | undefined
): { list: string[]; email?: string } {
  const parsed = safeJsonParse(raw);
  if (parsed === undefined) return { list: [] };
  const result = TransactionCategoriesSchema.safeParse(parsed);
  return result.success ? result.data : { list: [] };
}

export function safeParsePoolTeamStats(raw: string | null | undefined) {
  const parsed = safeJsonParse(raw);
  if (parsed === undefined) return { wins: 0, losses: 0 };
  const result = PoolTeamStatsSchema.safeParse(parsed);
  return result.success ? result.data : { wins: 0, losses: 0 };
}

export function safeParseBadges(raw: string | null | undefined): string[] {
  const parsed = safeJsonParse(raw);
  const result = UserBadgesSchema.safeParse(parsed);
  return result.success ? result.data : [];
}

export function safeParseAvailability(
  raw: string | null | undefined
): Record<string, string[]> {
  const parsed = safeJsonParse(raw);
  const result = UserAvailabilitySchema.safeParse(parsed);
  return result.success ? result.data : {};
}

// ---------------------------------------------------------------------------
// API Request / Webhook Schemas
// ---------------------------------------------------------------------------

export const MpesaCallbackPayloadSchema = z.object({
  gateway_transaction_id: z.string().min(1),
  status: z.string().min(1),
  amount: z.number().optional(),
  mpesa_receipt: z.string().nullable().optional(),
  raw_result_code: z.union([z.string(), z.number()]).optional(),
  raw_result_desc: z.string().optional(),
  source_reference: z.string().min(1),
});

export type MpesaCallbackPayload = z.infer<typeof MpesaCallbackPayloadSchema>;

export const ContactSubmissionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  message: z.string().trim().min(1, 'Message is required').max(5000),
});

export type ContactSubmission = z.infer<typeof ContactSubmissionSchema>;

export const LoginInputSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').max(320),
  password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

const OptionalSkillLevelSchema = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return undefined;
    return Number(trimmed);
  }
  return value;
}, z.number().finite('Skill level must be a valid number').min(0).max(20).optional());

export const RegisterInputSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(320),
  password: z
    .string()
    .refine((val) => val.trim().length >= 8, {
      message: 'Password must be at least 8 non-whitespace characters.',
    }),
  phone: z.string().trim().max(30).optional().nullable(),
  categories: z.array(z.string().trim().min(1)).optional(),
  category: z.string().trim().max(120).optional().nullable(),
  franchiseName: z.string().trim().max(120).optional().nullable(),
  tournamentId: z.string().trim().min(1).optional().nullable(),
  skillLevel: OptionalSkillLevelSchema,
  playstyle: z.string().trim().max(120).optional().nullable(),
  emergencyContact: z.string().trim().max(120).optional().nullable(),
});

export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const GuestRegisterInputSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(320),
  categories: z.array(z.string().trim().min(1)).optional(),
  tournamentId: z.string().trim().min(1).optional().nullable(),
  franchiseName: z.string().trim().max(120).optional().nullable(),
  teamName: z.string().trim().max(120).optional().nullable(),
});

export type GuestRegisterInput = z.infer<typeof GuestRegisterInputSchema>;

export const MpesaStkPushInputSchema = z.object({
  phoneNumber: z.string().trim().min(9, 'Valid phone number is required').max(20),
  amount: z.coerce.number().positive('Amount must be greater than zero').optional(),
  tournamentId: z.string().min(1, 'Tournament ID is required'),
  name: z.string().trim().min(1, 'Name is required').max(120),
  categories: z.array(z.string().min(1)).optional().default([]),
  email: z.string().trim().email().optional(),
});

export type MpesaStkPushInput = z.infer<typeof MpesaStkPushInputSchema>;

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
