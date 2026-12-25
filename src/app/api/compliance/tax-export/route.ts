import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, requireTournamentAccess } from '@/lib/auth/require-auth';

function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const authResult = await requireAuth(['ADMIN', 'DIRECTOR', 'HOST']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(request.url);
    const tournamentId = searchParams.get('tournamentId');

    if (!tournamentId) {
      return NextResponse.json({ error: 'tournamentId required' }, { status: 400 });
    }

    const access = await requireTournamentAccess(tournamentId, ['DIRECTOR', 'ADMIN']);
    if (access instanceof NextResponse) return access;

    const ledgers = await prisma.ledgerEntry.findMany({
      where: { tournamentId },
      include: { team: true, tournament: true }
    });

    // Format as a CSV string
    const headers = ['Tournament Name', 'Team Name', 'Gross Paid (Cents)', 'Platform Fee (Cents)', 'Host Payout (Cents)', 'Date'];
    
    const rows = ledgers.map(l => [
      csvCell(l.tournament.name),
      csvCell(l.team.franchiseName),
      l.grossAmount,
      l.platformFee,
      l.hostPayout,
      `"${l.createdAt.toISOString()}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    return NextResponse.json({
      success: true,
      csvContent,
      filename: `tax_export_${tournamentId}.csv`
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
