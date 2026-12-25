import { randomInt } from 'crypto';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { requireTournamentAccess } from '@/lib/auth/require-auth';
import { parseJsonBody } from '@/lib/http/parse-json';

function generatePIN() {
  return randomInt(100000, 1000000).toString();
}

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;

    const match = await prisma.match.findUnique({
      where: { id: params.id },
      select: { id: true, tournamentId: true },
    });

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }

    const authResult = await requireTournamentAccess(match.tournamentId, ['REFEREE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const bodyResult = await parseJsonBody<Record<string, any>>(request);
    if (!bodyResult.ok) return bodyResult.response;
    const { action } = bodyResult.data && typeof bodyResult.data === 'object' ? bodyResult.data : {};

    if (action === 'GENERATE') {
      const pin = generatePIN();
      const updatedMatch = await prisma.match.update({
        where: { id: params.id },
        data: { umpireCode: pin },
      });
      return NextResponse.json({ success: true, pin: updatedMatch.umpireCode });
    }

    if (action === 'REVOKE') {
      await prisma.match.update({
        where: { id: params.id },
        data: { umpireCode: null, umpireId: null },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('[referee/umpire-pin]', error);
    return NextResponse.json({ error: 'Failed to update Umpire PIN' }, { status: 500 });
  }
}
