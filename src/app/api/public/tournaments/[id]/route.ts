import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

const PUBLIC_TEAM_SELECT = {
  id: true,
  franchiseName: true,
  logoUrl: true,
  categories: true,
  status: true,
};

function sanitizePublicTeam(team: any) {
  if (!team || typeof team !== 'object') return team;
  const { stripeSessionId: _stripe, paymentStatus: _pay, ...safe } = team;
  void _stripe;
  void _pay;
  return safe;
}

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const slugOrId = params.id;

    const tournament = await prisma.tournament.findFirst({
      where: {
        OR: [
          { slug: slugOrId },
          { id: slugOrId },
        ],
      },
      include: {
        matches: {
          include: {
            teamA: { select: PUBLIC_TEAM_SELECT },
            teamB: { select: PUBLIC_TEAM_SELECT },
            court: true,
          }
        },
        teams: { select: PUBLIC_TEAM_SELECT },
        pools: {
          where: { isPublished: true },
          include: {
            poolTeams: {
              include: { team: { select: PUBLIC_TEAM_SELECT } },
            },
          },
        },
      }
    });

    if (!tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    const safeTournament = {
      ...tournament,
      teams: (tournament.teams || []).map(sanitizePublicTeam),
      matches: (tournament.matches || []).map((m: any) => ({
        ...m,
        teamA: sanitizePublicTeam(m.teamA),
        teamB: sanitizePublicTeam(m.teamB),
      })),
      pools: (tournament.pools || [])
        .filter((p: any) => p.isPublished === true)
        .map((p: any) => ({
          ...p,
          poolTeams: (p.poolTeams || []).map((pt: any) => ({
            ...pt,
            team: sanitizePublicTeam(pt.team),
          })),
        })),
    };

    return NextResponse.json({ success: true, tournament: safeTournament });
  } catch (error) {
    console.error('[public/tournaments/GET]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
