import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '@/lib/auth/require-auth';

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string; teamId: string }> }
) {
  try {
    const params = await props.params;
    const authResult = await requireTournamentAccess(params.id, ['ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const existingTeam = await prisma.team.findFirst({
      where: { id: params.teamId, tournamentId: params.id },
      select: { id: true },
    });
    if (!existingTeam) {
      return NextResponse.json({ error: 'Team not found in tournament' }, { status: 404 });
    }

    const { status } = await request.json();

    const team = await prisma.team.update({
      where: { id: existingTeam.id },
      data: { status },
    });

    return NextResponse.json({ success: true, team });
  } catch (error) {
    console.error('[tournaments/id/teams/teamId/PATCH]', error);
    return NextResponse.json({ error: 'Failed to update team' }, { status: 500 });
  }
}
