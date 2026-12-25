import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';
import { matchEventEmitter } from '@/lib/eventEmitter';

export async function POST(request: Request) {
  const authResult = await requireAuth(['ADMIN', 'HOST', 'DIRECTOR', 'MONITOR']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const parsed = await parseJsonBody<{ currentDirectorId?: string; newDirectorId?: string }>(request);
    if (!parsed.ok) return parsed.response;

    const { currentDirectorId, newDirectorId } = parsed.data || {};

    if (!newDirectorId) {
      return NextResponse.json({ error: 'newDirectorId is required' }, { status: 400 });
    }

    const newDirector = await prisma.user.findUnique({
      where: { id: newDirectorId },
      select: { id: true, name: true, email: true, role: true },
    });
    
    if (!newDirector) {
      return NextResponse.json({ error: 'Director not found' }, { status: 404 });
    }

    const activeDirector = {
      id: newDirector.id,
      name: newDirector.name,
      email: newDirector.email,
      role: newDirector.role,
    };

    // In a real app, we'd update a Tournament's activeDirectorId or ShiftLog.
    // Here we emit a zero-downtime event to update the global dashboard state.
    matchEventEmitter.emit('SHIFT_HANDOVER', {
      previousDirectorId: currentDirectorId,
      activeDirector: {
        id: activeDirector.id,
        name: activeDirector.name,
        email: activeDirector.email,
      },
      timestamp: Date.now()
    });

    return NextResponse.json({
      success: true,
      message: `Shift successfully transferred to ${activeDirector.name}.`,
      activeDirector
    });

  } catch (error) {
    console.error('[operations/shift-handover]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
