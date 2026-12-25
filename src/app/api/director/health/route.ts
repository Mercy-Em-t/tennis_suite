import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/require-auth';

export async function GET(request: Request) {
  try {
    const authResult = await requireAuth(['DIRECTOR', 'DELEGATE', 'ADMIN']);
    if (authResult instanceof NextResponse) return authResult;

    const { searchParams } = new URL(request.url);
    const tournamentId = searchParams.get('tournamentId');

    if (!tournamentId) {
      return NextResponse.json({ success: false, error: 'Tournament context is required' }, { status: 400 });
    }

    // Aggregate health metrics
    const activeMatches = await prisma.match.count({
      where: { tournamentId, status: 'IN_PROGRESS' }
    });

    const activeDisputes = await prisma.incidentReport.count({
      where: { tournamentId, incidentType: 'DISPUTE' }
    });

    const recentAudits = await prisma.auditLog.count({
      where: { 
        tournamentId,
        createdAt: { gte: new Date(Date.now() - 1000 * 60 * 60) } // Last hour
      }
    });

    return NextResponse.json({ 
      activeMatches,
      activeDisputes,
      interventionsLastHour: recentAudits,
      systemStatus: activeDisputes > 3 ? 'WARNING' : 'HEALTHY'
    });
  } catch (error) {
    console.error('Health API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
