import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { verifyToken, signToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;
    if (!token) return new NextResponse('Unauthorized Session Signature', { status: 401 });

    const currentSession = await verifyToken(token);
    if (!currentSession) return new NextResponse('Invalid Session Signature', { status: 401 });

    const { targetRole } = await request.json();
    if (typeof targetRole !== 'string' || !targetRole.trim()) {
      return new NextResponse('Invalid target role', { status: 400 });
    }
    const normalizedTarget = targetRole.trim().toUpperCase();

    // 1. Assert Legal Boundary: only APPROVED staff assignments may swap roles
    const staffProfile = await prisma.staff.findFirst({
      where: {
        userId: currentSession.sub,
        role: normalizedTarget,
        status: 'APPROVED',
        tournamentId: currentSession.context.activeTournamentId || undefined,
      },
    });

    if (!staffProfile && normalizedTarget !== 'PLAYER') {
      return new NextResponse('Access Violation: Role claims denied at data layer', { status: 403 });
    }

    // 2. Clone core token DNA and cleanly mutate active context
    const freshlyMintedPayload = {
      ...currentSession,
      context: {
        ...currentSession.context,
        activeRole: normalizedTarget,
        assignedCourtId: null,
      },
    };

    const newJwtString = await signToken(freshlyMintedPayload);

    // 3. Re-bake cookie context at edge layer
    const cookieStoreToSet = await cookies();
    cookieStoreToSet.set('auth_token', newJwtString, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return NextResponse.json({ success: true, activeRole: normalizedTarget });
  } catch (error) {
    console.error(error);
    return new NextResponse('Internal Token Exchange Interruption Fault', { status: 500 });
  }
}
