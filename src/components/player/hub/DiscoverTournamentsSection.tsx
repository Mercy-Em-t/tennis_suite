import React from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { DynamicButton } from '@/components/ui/DynamicButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  DiscoverFilters,
  MyTournamentItem,
  UpcomingTournamentItem,
} from '@/lib/player/hubHelpers';

interface DiscoverTournamentsSectionProps {
  filters: DiscoverFilters;
  onFiltersChange: React.Dispatch<React.SetStateAction<DiscoverFilters>>;
  filteredUpcoming: UpcomingTournamentItem[];
  myTournaments: MyTournamentItem[];
  onJoinClick: (tournament: UpcomingTournamentItem) => void;
}

export function DiscoverTournamentsSection({
  filters,
  onFiltersChange,
  filteredUpcoming,
  myTournaments,
  onJoinClick,
}: DiscoverTournamentsSectionProps) {
  return (
    <section id="discover-section">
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
          <CalendarDays size={24} color="var(--primary)" />
          Discover Tournaments
        </h2>
        <Link
          href="/tournaments"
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

      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
          flexWrap: 'wrap',
        }}
      >
        <input
          type="text"
          placeholder="Filter by category..."
          value={filters.category}
          onChange={(e) =>
            onFiltersChange((prev) => ({ ...prev, category: e.target.value }))
          }
          style={{
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '10px 16px',
            borderRadius: '8px',
            color: '#fff',
            outline: 'none',
            flex: 1,
            minWidth: '150px',
          }}
        />
        <input
          type="text"
          placeholder="Filter by location..."
          value={filters.location}
          onChange={(e) =>
            onFiltersChange((prev) => ({ ...prev, location: e.target.value }))
          }
          style={{
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '10px 16px',
            borderRadius: '8px',
            color: '#fff',
            outline: 'none',
            flex: 1,
            minWidth: '150px',
          }}
        />
        <select
          value={filters.date}
          onChange={(e) =>
            onFiltersChange((prev) => ({ ...prev, date: e.target.value }))
          }
          style={{
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.1)',
            padding: '10px 16px',
            borderRadius: '8px',
            color: '#fff',
            outline: 'none',
            flex: 1,
            minWidth: '150px',
            appearance: 'none',
          }}
        >
          <option value="">All Dates</option>
          <option value="today">Today</option>
          <option value="this_week">This Week</option>
          <option value="this_month">This Month</option>
        </select>
        {(filters.category || filters.location || filters.date) && (
          <button
            onClick={() => onFiltersChange({ category: '', location: '', date: '' })}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'var(--text-muted)',
              padding: '10px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>

      {filteredUpcoming.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
          No tournaments match your filters.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredUpcoming.map((t) => (
            <div
              key={t.id}
              onClick={() => (window.location.href = `/tournaments/${t.id}/profile`)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid var(--card-border)',
                borderRadius: '12px',
                padding: '20px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
              onMouseOut={(e) =>
                (e.currentTarget.style.borderColor = 'var(--card-border)')
              }
            >
              <div>
                <h3 style={{ margin: '0 0 8px 0', color: '#fff', fontSize: '1.1rem' }}>
                  {t.name}
                </h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {t.formatType} • {t.location || 'Online'}
                  {t.startDate && ` • ${new Date(t.startDate).toLocaleDateString()}`}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <StatusBadge status="info">{t.registrationPhase}</StatusBadge>
                {myTournaments.some((mt) => mt.tournamentId === t.id) ? (
                  <DynamicButton
                    variant="secondary"
                    onClick={(e) => e.stopPropagation()}
                    style={{ opacity: 0.6, cursor: 'not-allowed' }}
                  >
                    Already Signed Up
                  </DynamicButton>
                ) : (
                  <DynamicButton
                    variant="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onJoinClick(t);
                    }}
                  >
                    Join
                  </DynamicButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
