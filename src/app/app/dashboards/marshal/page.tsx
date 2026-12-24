import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Marshal index: lists tournaments where the signed-in user is an APPROVED
 * MARSHALL (admins see all), and links to the per-tournament dispatcher.
 */
export default async function MarshalIndexPage() {
  const token = (await cookies()).get('auth_token')?.value;
  const payload = token ? await verifyToken(token) : null;
  if (!payload?.sub) redirect('/login');

  const isAdmin = (payload.roles || []).some((r: string) => r.toUpperCase() === 'ADMIN');
  const tournaments = await prisma.tournament.findMany({
    where: isAdmin
      ? {}
      : { staff: { some: { userId: payload.sub, role: 'MARSHALL', status: 'APPROVED' } } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
    take: 50,
  });

  return (
    <div style={{ padding: 48, color: '#fff', minHeight: '100vh' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Court Marshal Hub</h1>
      <p style={{ color: '#8b949e', marginTop: 16 }}>Select a tournament to dispatch matches.</p>
      <ul style={{ marginTop: 32, display: 'grid', gap: 12, listStyle: 'none', padding: 0 }}>
        {tournaments.length === 0 && <li style={{ color: '#8b949e' }}>No approved marshal assignments yet.</li>}
        {tournaments.map((t) => (
          <li key={t.id}>
            <Link href={`/app/dashboards/marshal/${t.id}`} style={{ color: '#58a6ff' }}>
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
