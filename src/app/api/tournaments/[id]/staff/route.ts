import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { StaffRoleSchema, StaffStatusSchema } from '@/lib/schemas';
import { logger } from '@/lib/logger';

const SELF_APPLY_ROLES = new Set(['REFEREE', 'MARSHALL']);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuth();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { role } = bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (!role || typeof role !== 'string') {
      return NextResponse.json({ error: 'Role is required' }, { status: 400 });
    }

    const normalizedRole = role.trim().toUpperCase();
    if (!SELF_APPLY_ROLES.has(normalizedRole)) {
      return NextResponse.json(
        { error: 'Invalid staff role. Must be REFEREE or MARSHALL.' },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: authResult.id },
      select: { id: true, name: true, email: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const staff = await prisma.staff.create({
      data: {
        name: dbUser.name || dbUser.email,
        role: normalizedRole,
        userId: dbUser.id,
        tournamentId: id,
        status: 'PENDING',
      },
    });

    logger.info(`User ${dbUser.id} applied for ${normalizedRole} in tournament ${id}`);
    return NextResponse.json({ success: true, staff });
  } catch (error: any) {
    logger.error('[staff/apply/POST] Failed', {}, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authResult = await requireTournamentAccess(id, ['ADMIN']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { staffId, status, directEmail, role } =
      bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    // Direct Invite (tenant-scoped & role-validated)
    if (directEmail && role) {
      const parsedRole = StaffRoleSchema.safeParse(String(role).trim().toUpperCase());
      if (!parsedRole.success) {
        return NextResponse.json({ error: 'Invalid staff role.' }, { status: 400 });
      }

      const targetUser = await prisma.user.findUnique({
        where: { email: String(directEmail).trim().toLowerCase() },
        select: { id: true, name: true, email: true },
      });
      if (!targetUser) {
        return NextResponse.json({ error: 'User not found in system' }, { status: 404 });
      }

      const newStaff = await prisma.staff.create({
        data: {
          name: targetUser.name || targetUser.email,
          role: parsedRole.data,
          userId: targetUser.id,
          tournamentId: id,
          status: 'APPROVED',
        },
      });
      return NextResponse.json({ success: true, staff: newStaff });
    }

    // Approve/Reject existing application (tenant-scoped & status-validated)
    if (!staffId || !status) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    const parsedStatus = StaffStatusSchema.safeParse(String(status).trim().toUpperCase());
    if (!parsedStatus.success) {
      return NextResponse.json({ error: 'Invalid staff status.' }, { status: 400 });
    }

    const result = await prisma.staff.updateMany({
      where: { id: staffId, tournamentId: id },
      data: { status: parsedStatus.data },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: 'Staff record not found in this tournament.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, staff: { id: staffId, status: parsedStatus.data } });
  } catch (error: any) {
    logger.error('[staff/PATCH] Failed', {}, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
