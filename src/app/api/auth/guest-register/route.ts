import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';
import { hashPassword } from '@/lib/auth/password';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { sendTemplateEmail } from '@/lib/mail/dispatch';
import { parseJsonBody } from '@/lib/http/parse-json';
import { GuestRegisterInputSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`guest-register:${ip}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = GuestRegisterInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Name and valid email are required.', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, email, categories, tournamentId } = parsed.data;
    const franchiseName = parsed.data.franchiseName || parsed.data.teamName || undefined;

    if (franchiseName && (!categories || categories.length === 0)) {
      return NextResponse.json(
        { error: 'At least one category is required when registering a team.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase();
    let canonicalTournamentId: string | undefined;

    if (tournamentId) {
      const tournament = await prisma.tournament.findFirst({
        where: { OR: [{ id: tournamentId }, { slug: tournamentId }] },
      });
      if (!tournament) {
        return NextResponse.json(
          { error: 'Tournament not found.' },
          { status: 404 }
        );
      }
      if (
        tournament.registrationPhase === 'CLOSED' ||
        (tournament.registrationEnd && new Date() > new Date(tournament.registrationEnd))
      ) {
        return NextResponse.json(
          { error: 'Registration is closed for this tournament.' },
          { status: 403 }
        );
      } else if (tournament.registrationPhase === 'PRE_REGISTRATION') {
        return NextResponse.json(
          { error: 'Registration has not opened yet.' },
          { status: 403 }
        );
      }
      canonicalTournamentId = tournament.id;
    }

    // Security fix: never issue a session cookie for an already-existing account without password auth.
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in to continue.' },
        { status: 409 }
      );
    }

    const randomPassword = randomBytes(24).toString('hex');
    const hashedPassword = await hashPassword(randomPassword);
    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash: hashedPassword,
        role: 'PLAYER',
      },
    });

    // Send welcome email asynchronously for newly created accounts
    sendTemplateEmail({
      to: user.email,
      template: 'welcome_email',
      variables: {
        name: user.name,
        brand_name: 'Tennis Suite',
        message:
          'Your guest player account has been successfully created with a temporary password. You can reset it anytime.',
        cta_url: 'https://sports.tmsavannah.com/login',
        cta_label: 'Access Account',
      },
    }).catch((e) => console.error('Failed to send welcome email', e));

    // Sign a canonical token via shared auth helper (no inline secret fallback)
    const token = await signToken({
      sub: user.id,
      roles: [user.role],
      context: {
        activeRole: user.role,
        organizationId: null,
        activeTournamentId: null,
        assignedCourtId: null,
        hasClub: false,
      },
    });

    const cookieStore = await cookies();
    cookieStore.set({
      name: 'auth_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    let checkoutUrl: string | null = null;

    if (franchiseName) {
      let targetTournamentId = canonicalTournamentId;

      if (!targetTournamentId) {
        const activeTournament = await prisma.tournament.findFirst({
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        });
        targetTournamentId = activeTournament?.id;
      }

      if (targetTournamentId) {
        const categoryParam =
          Array.isArray(categories) && categories.length > 0
            ? `&c=${encodeURIComponent(JSON.stringify(categories))}`
            : '';
        checkoutUrl = `/checkout?t=${targetTournamentId}&f=${encodeURIComponent(franchiseName)}${categoryParam}&e=${encodeURIComponent(normalizedEmail)}`;
      }
    }

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      checkoutUrl,
    });
  } catch (error) {
    console.error('[guest-register]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
