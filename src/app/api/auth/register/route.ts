import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import { signToken } from '@/lib/auth';
import { hashPassword } from '@/lib/auth/password';
import { logger } from '@/lib/logger';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { sendTemplateEmail } from '@/lib/mail/dispatch';
import { parseJsonBody } from '@/lib/http/parse-json';
import { RegisterInputSchema } from '@/lib/schemas';



export async function POST(request: Request) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`register:${ip}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = RegisterInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid registration fields.';
      return NextResponse.json(
        { error: firstIssue, issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      name,
      email,
      password,
      phone,
      categories,
      category,
      franchiseName,
      tournamentId,
      skillLevel,
      playstyle,
      emergencyContact,
    } = parsed.data;

    const normalizedEmail = email.toLowerCase();

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        phone: phone || null,
        category: category || null,
        passwordHash,
        skillLevel: skillLevel ?? null,
        playstyle: playstyle || null,
        emergencyContact: emergencyContact || null,
        role: 'PLAYER',
      },
    });

    let checkoutUrl: string | null = null;

    if (franchiseName) {
      let targetTournamentId = tournamentId;

      if (!targetTournamentId) {
        const activeTournament = await prisma.tournament.findFirst({
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        });
        targetTournamentId = activeTournament?.id;
      }

      if (targetTournamentId) {
        const categoryParam = Array.isArray(categories) && categories.length > 0 
          ? `&c=${encodeURIComponent(JSON.stringify(categories))}` 
          : '';
        checkoutUrl = `/checkout?t=${targetTournamentId}&f=${encodeURIComponent(franchiseName)}${categoryParam}&e=${encodeURIComponent(normalizedEmail)}`;
      }
    }

    // Automatically issue session token on successful registration
    const tokenPayload = {
      sub: user.id,
      roles: [user.role],
      context: {
        activeRole: user.role,
        organizationId: null, // Always null on fresh registration
        activeTournamentId: null,
        assignedCourtId: null,
        hasClub: false
      }
    };

    const token = await signToken(tokenPayload);

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
      checkoutUrl,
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

    logger.info('New user registered', { userId: user.id, role: user.role });

    // Send welcome email asynchronously
    sendTemplateEmail({
      to: user.email,
      template: 'welcome_email',
      variables: {
        name: user.name,
        brand_name: 'Tennis Suite',
        message: 'Your player account has been successfully created. Welcome to the platform!',
        cta_url: 'https://sports.tmsavannah.com/login',
        cta_label: 'Log In Now'
      }
    }).catch(e => logger.error('Failed to send welcome email', {}, e));

    return response;
  } catch (error) {
    logger.error('[auth/register] Registration failed', {}, error);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
