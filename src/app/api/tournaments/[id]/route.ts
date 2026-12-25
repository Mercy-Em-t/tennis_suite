import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { generateUniqueSlug } from '@/lib/slug';
import { parseJsonBody } from '@/lib/http/parse-json';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Accept either a slug (e.g. "summer-open-2026") or a raw cuid
    const slugOrId = params.id;
    const tournament = await prisma.tournament.findFirst({
      where: {
        OR: [
          { slug: slugOrId },
          { id: slugOrId },
        ],
      },
      include: {
        host: { select: { email: true } },
        matches: {
          include: {
            teamA: true,
            teamB: true,
            court: true,
          }
        },
        teams: true,
        courts: {
          include: { referee: true, marshall: true }
        },
        staff: {
          include: {
            user: {
              select: { id: true, name: true, email: true, role: true, avatarUrl: true },
            },
          },
        },
        pools: {
          include: { poolTeams: { include: { team: true } } }
        }
      }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Contextual Authorization Check
    const isGlobalAdmin = payload.roles.includes('ADMIN');
    const isHost = tournament.hostId === payload.sub;
    const isStaff = tournament.staff.some((s: any) => s.userId === payload.sub);

    if (!isGlobalAdmin && !isHost && !isStaff) {
       return NextResponse.json({ error: 'Forbidden. You do not have permission to view this tournament dashboard.' }, { status: 403 });
    }

    // Calculate completion ratio and average match duration
    const totalMatches = tournament.matches.length;
    const completedMatches = tournament.matches.filter(m => m.status === 'COMPLETED');
    const completedCount = completedMatches.length;
    const completionPercentage = totalMatches === 0 ? 0 : Math.round((completedCount / totalMatches) * 100);

    const avgDuration = completedCount > 0
      ? Math.round(completedMatches.reduce((acc, m) => acc + m.durationSec, 0) / completedCount)
      : 0;

    return NextResponse.json({
      success: true,
      tournament,
      stats: {
        totalMatches,
        completedMatches: completedCount,
        completionPercentage,
        avgDurationSec: avgDuration
      }
    });
  } catch (error) {
    console.error('[tournaments/id/GET]', error);
    return NextResponse.json({ error: 'Failed to fetch tournament data' }, { status: 500 });
  }
}

export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const cookieHeader = request.headers.get('cookie') || '';
    const tokenMatch = cookieHeader.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const body = bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    // Resolve tournament by slug or cuid
    const existing = await prisma.tournament.findFirst({
      where: { OR: [{ slug: params.id }, { id: params.id }] },
      select: { id: true, name: true, slug: true, lifecyclePhase: true, hostId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Contextual Authorization Check
    const isGlobalAdmin = payload.roles.includes('ADMIN');
    const isHost = existing.hostId === payload.sub;

    if (!isGlobalAdmin && !isHost) {
      return NextResponse.json({ error: 'Forbidden. Only the host or an admin can modify this tournament.' }, { status: 403 });
    }

    // Freeze mutations if archived (unless an ADMIN is explicitly unlocking it)
    if (
      existing.lifecyclePhase === 'ARCHIVED' &&
      !(isGlobalAdmin && body.lifecyclePhase === 'POST_TOURNAMENT')
    ) {
      return NextResponse.json({ error: 'This tournament is archived and read-only.' }, { status: 403 });
    }

    // Explicit allowlist to prevent mass assignment of hostId, clubId, id, poolGenerationCount, etc.
    const ALLOWED_PATCH_FIELDS = [
      'name',
      'sportType',
      'formatType',
      'isActive',
      'isArchived',
      'globalState',
      'globalMessage',
      'registrationPhase',
      'currentStage',
      'lifecyclePhase',
      'championId',
      'maxTeams',
      'startDate',
      'endDate',
      'registrationStart',
      'registrationEnd',
      'location',
      'matchDuration',
      'scoringRules',
      'categories',
      'allowMultiCategory',
      'surfaceType',
      'logoUrl',
      'sponsorUrl',
      'contactEmail',
      'contactPhone',
      'prizeMoney',
      'stationInfo',
      'registrationFee',
    ] as const;

    const sanitizedData: Record<string, unknown> = {};
    for (const key of ALLOWED_PATCH_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
        sanitizedData[key] = body[key];
      }
    }

    // If the name is changing, regenerate the slug
    const slugUpdate: { slug?: string } = {};
    if (body.name && body.name !== existing.name) {
      slugUpdate.slug = await generateUniqueSlug(body.name, existing.id);
    }

    const updated = await prisma.tournament.update({
      where: { id: existing.id },
      data: { ...sanitizedData, ...slugUpdate }
    });

    return NextResponse.json({ success: true, tournament: updated });
  } catch (error) {
    console.error('[tournaments/id/PATCH]', error);
    return NextResponse.json({ error: 'Failed to update tournament' }, { status: 500 });
  }
}
