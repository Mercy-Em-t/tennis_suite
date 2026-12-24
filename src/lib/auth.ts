import { SignJWT, jwtVerify } from 'jose';

function getJwtSecret(): Uint8Array {
  const rawSecret = process.env.JWT_SECRET;
  if (!rawSecret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be configured in production');
  }
  return new TextEncoder().encode(
    rawSecret || 'fallback-super-secret-key-for-development'
  );
}

export interface TennisSuiteToken {
  sub: string;
  roles: string[];
  context: {
    activeRole: string;
    organizationId: string | null;
    activeTournamentId: string | null;
    assignedCourtId: string | null;
    hasClub?: boolean;
  };
}

export async function signToken(payload: TennisSuiteToken) {
  return new SignJWT(payload as any)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<TennisSuiteToken | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as TennisSuiteToken;
  } catch (_error) {
    return null;
  }
}
