import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const authResult = await requireAuth();
    if (authResult instanceof NextResponse) return authResult;
    const { id: userId, role } = authResult;

    const parsed = await parseJsonBody<{ confirmation?: unknown }>(request);
    if (!parsed.ok) return parsed.response;

    const { confirmation } = parsed.data || {};

    if (confirmation !== 'DELETE') {
      return NextResponse.json({ error: 'Invalid confirmation string' }, { status: 400 });
    }

    // Soft delete atomically: anonymize PII + record deletion audit log
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          name: 'Deleted User',
          email: `deleted-${userId}@anonymized.local`,
          phone: null,
          passwordHash: '',
          avatarUrl: null,
          socialHandle: null,
          emergencyContact: null,
          availability: '{}',
          badges: '[]',
        }
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'ACCOUNT_DELETED',
          details: JSON.stringify({ message: 'User performed a soft-delete of their account.', role, resource: '/api/user/delete' }),
        }
      });
    });

    logger.info(`User ${userId} successfully soft-deleted their account.`);

    // Invalidate the session token
    const cookieStore = await cookies();
    cookieStore.set('auth_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      expires: new Date(0),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('[api/user/delete] Failed to delete account', {}, error);
    return NextResponse.json({ error: 'Failed to process account deletion' }, { status: 500 });
  }
}
