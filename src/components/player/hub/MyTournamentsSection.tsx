import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Swords, Trophy } from 'lucide-react';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MyTournamentItem, MyTournamentsTab } from '@/lib/player/hubHelpers';

interface MyTournamentsSectionProps {
  hasRawTournaments: boolean;
  totalTournamentsCount: number;
  filteredTournaments: MyTournamentItem[];
  activeTab: MyTournamentsTab;
  onTabChange: (tab: MyTournamentsTab) => void;
}

const TABS: MyTournamentsTab[] = ['ACTIVE', 'UPCOMING', 'PAST'];

export function MyTournamentsSection({
  hasRawTournaments,
  totalTournamentsCount,
  filteredTournaments,
  activeTab,
  onTabChange,
}: MyTournamentsSectionProps) {
  return (
    <section>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h2
          style={{
            fontSize: '1.5rem',
            color: 'var(--text-main)',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Swords size={24} color="var(--primary)" />
          My Tournaments
        </h2>
        <Link
          href="/app/dashboards/player/tournaments/history"
          style={{
            color: 'var(--primary)',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          View All →
        </Link>
      </div>

      {hasRawTournaments && (
        <div
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '24px',
            background: 'rgba(255,255,255,0.02)',
            padding: '4px',
            borderRadius: '8px',
            width: 'fit-content',
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: 'none',
                background: activeTab === tab ? 'var(--primary)' : 'transparent',
                color: activeTab === tab ? '#000' : 'var(--text-muted)',
                fontWeight: activeTab === tab ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      )}

      {totalTournamentsCount === 0 ? (
        <div
          style={{
            background: 'rgba(255,255,255,0.02)',
            borderRadius: '16px',
            border: '1px dashed rgba(255,255,255,0.1)',
            padding: '40px',
            textAlign: 'center',
          }}
        >
          <Trophy
            size={48}
            color="var(--text-muted)"
            style={{ margin: '0 auto 16px auto', opacity: 0.5 }}
          />
          <h3 style={{ margin: '0 0 8px 0', color: '#fff', fontSize: '1.25rem' }}>
            No Tournaments Yet
          </h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
            You haven&apos;t joined any tournaments. Discover new events below to start
            your journey.
          </p>
          <DynamicButton
            variant="primary"
            onClick={() =>
              document
                .getElementById('discover-section')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            Discover and Join Tournaments
          </DynamicButton>
        </div>
      ) : filteredTournaments.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
          No {activeTab.toLowerCase()} tournaments found.
        </p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '20px',
          }}
        >
          {filteredTournaments.map((t, idx) => {
            const isUpcoming = !t.isActive && t.registrationPhase !== 'CLOSED';
            return (
              <Link
                href={`/app/dashboards/player/tournaments/${t.tournamentId}`}
                key={t.tournamentId}
                style={{ textDecoration: 'none' }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    backdropFilter: 'blur(20px)',
                    borderRadius: '16px',
                    border: '1px solid rgba(255,255,255,0.05)',
                    padding: '24px',
                    position: 'relative',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                  whileHover={{
                    y: -4,
                    borderColor: 'var(--primary)',
                    background: 'rgba(255,255,255,0.04)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '16px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        color: '#fff',
                        fontSize: '1.25rem',
                        fontWeight: 700,
                      }}
                    >
                      {t.tournamentName}
                    </h3>
                    <StatusBadge
                      status={t.isActive ? 'success' : isUpcoming ? 'info' : undefined}
                    >
                      {t.isActive
                        ? 'Ongoing'
                        : isUpcoming
                          ? t.registrationPhase === 'EARLY' ||
                            t.registrationPhase === 'LATE'
                            ? 'Reg Open'
                            : 'Upcoming'
                          : 'Past'}
                    </StatusBadge>
                  </div>
                  <p
                    style={{
                      color: 'var(--text-muted)',
                      margin: '0 0 20px 0',
                      fontSize: '0.9rem',
                    }}
                  >
                    Playing as:{' '}
                    <span style={{ color: '#fff', fontWeight: 600 }}>
                      {t.franchiseName}
                    </span>
                  </p>

                  <div
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span style={{ color: 'var(--text-muted)' }}>Matches Played</span>
                      <span style={{ color: '#fff', fontWeight: 700 }}>
                        {t.matchesPlayed}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span style={{ color: 'var(--text-muted)' }}>Next Match</span>
                      <span
                        style={{
                          color:
                            t.nextMatchText === 'REPORT TO COURT'
                              ? '#f85149'
                              : '#fff',
                          fontWeight: 700,
                          animation:
                            t.nextMatchText === 'REPORT TO COURT'
                              ? 'pulse 2s infinite'
                              : 'none',
                        }}
                      >
                        {t.nextMatchText}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
