import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { verifyToken } from '@/lib/auth';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`audit:${ip}`);
    if (!allowed) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const internalSecret = process.env.INTERNAL_AUDIT_SECRET || process.env.JWT_SECRET || '';
    const providedSecret = request.headers.get('x-internal-audit-secret') || '';
    const hasValidSecret = !!internalSecret && providedSecret === internalSecret;

    let hasValidSession = false;
    if (!hasValidSecret) {
      const cookieStore = await cookies();
      const token = cookieStore.get('auth_token')?.value;
      if (token) {
        hasValidSession = !!(await verifyToken(token));
      }
    }

    if (!hasValidSecret && !hasValidSession) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    const auditLog = await prisma.auditLog.create({
      data: {
        userId: body.userId || null,
        action: body.action || 'UNKNOWN',
        details: JSON.stringify({
          message: body.details || '',
          role: body.role || 'UNKNOWN',
          resource: body.resource || 'UNKNOWN',
          ipAddress: body.ipAddress || 'UNKNOWN',
          userAgent: body.userAgent || 'UNKNOWN',
        }),
      },
    });

    return NextResponse.json({ success: true, log: auditLog });
  } catch (error: unknown) {
    logger.error('[api/audit] Failed to create audit log', {}, error);
    return NextResponse.json({ error: 'Failed to record audit log' }, { status: 500 });
  }
}
