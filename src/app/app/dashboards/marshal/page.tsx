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
      : { staff: { some: { userId: payload.sub, role: { in: ['MARSHALL', 'MARSHAL'] }, status: 'APPROVED' } } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
    take: 50,
  });

  return (
    <div style={{ padding: '40px 48px', color: '#f0f6fc', background: '#0d1117', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <header style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '24px', marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>Court Marshal Hub</h1>
        <p style={{ color: '#8b949e', margin: 0, fontSize: '1rem' }}>Select a tournament to dispatch scheduled matches onto available courts.</p>
      </header>

      {tournaments.length === 0 ? (
        <div style={{ background: '#161b22', border: '1px dashed rgba(255,255,255,0.12)', borderRadius: '14px', padding: '40px', textAlign: 'center', color: '#8b949e' }}>
          No approved marshal assignments yet.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {tournaments.map((t) => (
            <Link
              key={t.id}
              href={`/app/dashboards/marshal/${t.id}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
                background: '#161b22',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '14px',
                padding: '24px',
                textDecoration: 'none',
                color: '#f0f6fc',
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', fontWeight: 800 }}>{t.name}</h2>
                <p style={{ margin: 0, color: '#8b949e', fontSize: '0.875rem' }}>Approved Marshal Assignment</p>
              </div>
              <span style={{ color: '#58a6ff', fontSize: '0.9rem', fontWeight: 700 }}>
                Open Court Dispatcher →
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
