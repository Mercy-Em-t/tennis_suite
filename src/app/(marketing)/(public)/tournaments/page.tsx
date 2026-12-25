import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import styles from '../../landing.module.css';
import { GlassCard } from '@/components/ui/GlassCard';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MarketingNavbar } from '@/components/marketing/MarketingNavbar';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';

export const dynamic = 'force-dynamic';

export default async function TournamentsDirectoryPage() {
  const tournaments = await prisma.tournament.findMany({
    where: {
      lifecyclePhase: { not: 'ARCHIVED' }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className={styles.page}>
      {/* ── Navbar ── */}
      <MarketingNavbar />

      {/* ── Directory Container ── */}
      <main style={{ flex: 1, padding: '120px 24px', position: 'relative', zIndex: 2, maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        <div className={styles.heroBg} />
        <div className={styles.heroGlow} />

        <div style={{ marginBottom: '24px' }}>
          <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <span>←</span> Back to Home
          </Link>
        </div>

        <div style={{ marginBottom: '48px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '16px' }}>Tournament Directory</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
            Browse active, upcoming, and past tournaments hosted on the Tennis Suite platform.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
          {tournaments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No tournaments found.</p>
          ) : (
            tournaments.map(t => (
              <GlassCard key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <StatusBadge 
                    status={
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'warning' :
                      t.registrationPhase === 'CLOSED' ? 'info' : 
                      'success'
                    }
                    pulse={t.isActive}
                  >
                    {
                      t.registrationPhase === 'PRE_REGISTRATION' ? 'Upcoming Registration' :
                      t.registrationPhase === 'CLOSED' ? 'Registration Closed - Onsite Only' : 
                      'Registration Open'
                    }
                  </StatusBadge>
                </div>
                
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {t.name}
                </h3>
                
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                  {t.location || 'Location TBD'} • {t.formatType || 'Open Format'}
                  <br/>
                  {t.prizeMoney ? `Prize Pool: ${t.prizeMoney}` : 'No Prize Pool'}
                </p>

                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>
                  📅 {new Date(t.createdAt).toLocaleDateString()}
                </div>
                
                <div style={{ marginTop: 'auto', paddingTop: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {t.registrationPhase !== 'CLOSED' && t.registrationPhase !== 'PRE_REGISTRATION' && (
                    <Link href={`/tournaments/${t.slug || t.id}/register`} style={{ flex: 1, display: 'flex' }}>
                      <DynamicButton variant="primary" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                        Register
                      </DynamicButton>
                    </Link>
                  )}
                  {t.registrationPhase === 'CLOSED' && (
                    <Link href={`/tournaments/${t.slug || t.id}/profile`} style={{ flex: 1, display: 'flex' }}>
                      <DynamicButton variant="primary" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                        View Brackets
                      </DynamicButton>
                    </Link>
                  )}
                  <Link href={`/live/${t.slug || t.id}`} style={{ flex: 1, display: 'flex' }}>
                    <DynamicButton variant="secondary" icon="📡" style={{ width: '100%', height: '40px', fontSize: '0.85rem', justifyContent: 'center' }}>
                      {t.lifecyclePhase === 'POST_TOURNAMENT' ? 'Watch VOD' : 'Watch Live'}
                    </DynamicButton>
                  </Link>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
