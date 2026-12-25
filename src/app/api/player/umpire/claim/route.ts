import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { parseJsonBody } from '@/lib/http/parse-json';

const UmpireClaimInputSchema = z.object({
  tournamentId: z.string().trim().min(1, 'Tournament context is required'),
  pin: z.string().trim().regex(/^[A-Za-z0-9]{6}$/, 'Invalid PIN format'),
});

export async function POST(request: Request) {
  try {
    // 1. Authenticate FIRST (returns 401 before body parsing/validation)
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ error: 'Invalid Token' }, { status: 401 });
    }

    // 2. Rate limit PIN guesses per IP + user
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`umpire-claim:${ip}:${payload.sub}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many claim attempts. Please try again shortly.' },
        { status: 429 }
      );
    }

    // 3. Parse & strictly validate JSON body (rejects arrays like [1,2,3,4,5,6])
    const bodyResult = await parseJsonBody(request);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = UmpireClaimInputSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid PIN format' },
        { status: 400 }
      );
    }

    const { pin, tournamentId } = parsed.data;

    // 4. Lookup match + participating players for conflict-of-interest check
    const match = await prisma.match.findFirst({
      where: { umpireCode: pin, tournamentId },
      include: {
        teamA: { select: { players: { select: { id: true } } } },
        teamB: { select: { players: { select: { id: true } } } },
      },
    });

    if (!match) {
      return NextResponse.json(
        { error: 'No match found for this PIN. Check with your referee.' },
        { status: 404 }
      );
    }

    const rosterIds = [
      ...(match.teamA?.players?.map((p) => p.id) ?? []),
      ...(match.teamB?.players?.map((p) => p.id) ?? []),
    ];
    if (rosterIds.includes(payload.sub)) {
      return NextResponse.json(
        { error: 'Players cannot umpire their own match.' },
        { status: 403 }
      );
    }

    if (match.umpireId && match.umpireId !== payload.sub) {
      return NextResponse.json(
        { error: 'This match has already been claimed by another umpire.' },
        { status: 409 }
      );
    }

    // Idempotent assignment for first claim or reconnect by the same umpire
    await prisma.match.update({
      where: { id: match.id },
      data: { umpireId: payload.sub },
    });

    return NextResponse.json({
      success: true,
      matchId: match.id,
      tournamentId: match.tournamentId,
    });
  } catch (error) {
    console.error('[player/umpire/claim]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
