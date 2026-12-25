import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import MarshalClient from './MarshalClient';
import { notFound, redirect } from 'next/navigation';

export default async function MarshalPage({ params }: { params: Promise<{ tournamentId: string }> }) {
  const { tournamentId } = await params;

  const token = (await cookies()).get('auth_token')?.value;
  const payload = token ? await verifyToken(token) : null;
  if (!payload?.sub) redirect('/login');

  const isAdmin = (payload.roles || []).some((r: string) => r.toUpperCase() === 'ADMIN');
  if (!isAdmin) {
    const assignment = await prisma.staff.findFirst({
      where: {
        tournamentId,
        userId: payload.sub,
        role: { in: ['MARSHALL', 'MARSHAL'] },
        status: 'APPROVED',
      },
      select: { id: true },
    });
    if (!assignment) redirect('/app/dashboards/marshal?error=forbidden');
  }

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId }
  });

  if (!tournament) notFound();

  const courts = await prisma.court.findMany({
    where: { tournamentId },
    include: {
      matches: {
        where: {
          status: { in: ['IN_PROGRESS', 'WARMUP', 'READY'] }
        },
        include: {
          teamA: true,
          teamB: true
        }
      }
    }
  });

  const scheduledMatches = await prisma.match.findMany({
    where: {
      tournamentId,
      status: 'SCHEDULED'
    },
    include: {
      teamA: true,
      teamB: true
    }
  });

  return (
    <MarshalClient 
      tournamentId={tournamentId} 
      courts={courts} 
      scheduledMatches={scheduledMatches} 
    />
  );
}
