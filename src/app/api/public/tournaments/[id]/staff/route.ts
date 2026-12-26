import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth/password';
import { apiLimiter, getIpIdentifier } from '@/lib/rate-limit';
import { parseJsonBody } from '@/lib/http/parse-json';

const ALLOWED_STAFF_APPLICATION_ROLES = ['REFEREE', 'MARSHALL'] as const;

const StaffApplySchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  email: z.string().trim().toLowerCase().email('Valid email is required.'),
  role: z.string().trim().min(1, 'Role is required.'),
});

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const ip = getIpIdentifier(request);
    const { success: allowed } = await apiLimiter.limit(`staff-apply:${ip}`);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429 }
      );
    }

    const params = await props.params;
    const bodyResult = await parseJsonBody<Record<string, unknown>>(request);
    if (!bodyResult.ok) return bodyResult.response;

    const validated = StaffApplySchema.safeParse(bodyResult.data);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Invalid staff application input.', details: validated.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, email: normalizedEmail, role } = validated.data;
    const slugOrId = params.id;

    const normalizedRole = role.toUpperCase();
    if (!(ALLOWED_STAFF_APPLICATION_ROLES as readonly string[]).includes(normalizedRole)) {
      return NextResponse.json(
        { error: 'Invalid staff role. Must be REFEREE or MARSHALL.' },
        { status: 400 }
      );
    }

    const tournament = await prisma.tournament.findFirst({
      where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
      select: { id: true },
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      const randomPassword = randomBytes(24).toString('hex');
      const hashedPassword = await hashPassword(randomPassword);
      user = await prisma.user.create({
        data: {
          name: String(name).trim(),
          email: normalizedEmail,
          passwordHash: hashedPassword,
          role: 'PLAYER',
        },
      });
    }

    const existingStaff = await prisma.staff.findFirst({
      where: {
        userId: user.id,
        tournamentId: tournament.id,
      },
    });

    if (existingStaff) {
      return NextResponse.json(
        { error: 'You have already applied or are already on staff for this tournament.' },
        { status: 400 }
      );
    }

    const staff = await prisma.staff.create({
      data: {
        name: user.name || user.email,
        role: normalizedRole,
        userId: user.id,
        tournamentId: tournament.id,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, staff });
  } catch (error) {
    console.error('[public/tournaments/[id]/staff/POST]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
