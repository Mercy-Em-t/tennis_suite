import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { signToken } from '@/lib/auth';
import { verifyPassword } from '@/lib/auth/password';
import { loginLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { parseJsonBody } from '@/lib/http/parse-json';
import { LoginInputSchema } from '@/lib/schemas';



export async function POST(request: Request) {
  try {
    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = LoginInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Email and password are required.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    // Rate Limiting Protection against Brute Force
    const ip = getIpIdentifier(request);
    // Track both IP and email to prevent distributed credential stuffing on a single account
    const identifier = `${ip}:${normalizedEmail}`;
    const { success } = await loginLimiter.limit(identifier);
    
    if (!success) {
      logger.warn('Login rate limit exceeded', { email: normalizedEmail, ip });
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again in 5 minutes.' },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      // Return a generic message to avoid leaking whether the email exists
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Reject legacy dev-seed rows that were created without a password
    if (!user.passwordHash) {
      logger.warn('Login attempt on account with no password hash', { email });
      return NextResponse.json(
        { error: 'Account requires password setup. Contact an administrator.' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Check if the user is a HOST and has hosted any tournaments
    let organizationId = null;
    if (user.role === 'HOST') {
      const clubCheck = await prisma.tournament.findFirst({ where: { hostId: user.id } });
      if (clubCheck) organizationId = clubCheck.clubId || 'legacy_org';
    }

    const tokenPayload = {
      sub: user.id,
      roles: [user.role],
      context: {
        activeRole: user.role,
        organizationId: organizationId,
        activeTournamentId: null,
        assignedCourtId: null,
        hasClub: !!organizationId
      }
    };

    const token = await signToken(tokenPayload);

    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully',
      role: user.role,
      hasClub: !!organizationId
    });

    response.cookies.set({
      name: 'auth_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    logger.info('User logged in', { userId: user.id, role: user.role });
    return response;
  } catch (error: any) {
    logger.error('[auth/login] Login failed', {}, error);
    
    // "Handle them kindly": Provide a gentle message for database timeouts/connection issues
    if (error?.name === 'PrismaClientInitializationError' || error?.message?.includes('Can\'t reach database server')) {
      return NextResponse.json(
        { error: 'Our database is currently taking a quick breather. Please try logging in again in a few moments.' }, 
        { status: 503 }
      );
    }

    return NextResponse.json({ error: 'An unexpected error occurred during login. Please try again.' }, { status: 500 });
  }
}
