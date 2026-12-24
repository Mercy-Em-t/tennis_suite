'use client';

import React from 'react';
import Papa from 'papaparse';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PRE_TOURNAMENT_STYLES as S } from './types';

interface RosterBucketProps {
  tournament: any;
  categoriesMap: Record<string, any[]>;
  viewMode: 'grid' | 'table';
  onToggleViewMode: () => void;
  mutate: () => void;
}

export function RosterBucket({
  tournament,
  categoriesMap,
  viewMode,
  onToggleViewMode,
  mutate,
}: RosterBucketProps) {
  const exportToCSV = () => {
    const allTeams = tournament.teams || [];
    const csvData = allTeams.map((t: any) => ({
      'Franchise Name': t.franchiseName,
      Category: t.categories,
      Status: t.status || 'ACTIVE',
      'Late Registration': t.isLateRegistration ? 'Yes' : 'No',
      Players: t.players?.map((p: any) => p.name).join(' & ') || '',
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${tournament.name}-registrations.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const updateTeamStatus = async (teamId: string, status: string) => {
    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update team');
      mutate();
    } catch {
      alert('Error updating team status');
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>Roster Bucket</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="secondary" onClick={onToggleViewMode}>
            {viewMode === 'grid' ? 'Switch to Table View' : 'Switch to Grid View'}
          </Button>
          <Button variant="primary" onClick={exportToCSV}>
            Export to CSV
          </Button>
        </div>
      </div>

      {Object.keys(categoriesMap).length === 0 ? (
        <Card
          style={{
            background: '#161b22',
            border: '1px dashed rgba(255,255,255,0.2)',
            padding: '48px',
            textAlign: 'center',
          }}
        >
          <p style={{ color: '#8b949e', margin: 0 }}>No registrations yet.</p>
        </Card>
      ) : viewMode === 'grid' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
          {Object.entries(categoriesMap).map(([category, teams]) => (
            <div key={category}>
              <h3
                style={{
                  color: '#d2a8ff',
                  fontSize: '1.05rem',
                  margin: '0 0 16px',
                  borderBottom: '1px solid rgba(255,255,255,0.07)',
                  paddingBottom: '8px',
                }}
              >
                {category}{' '}
                <span style={{ color: '#8b949e', fontSize: '0.85rem', marginLeft: '8px' }}>
                  ({teams.length} teams)
                </span>
              </h3>
              <div style={S.teamGrid}>
                {teams.map((t: any) => (
                  <Card
                    key={t.id}
                    style={{
                      ...S.teamCard,
                      opacity: t.status === 'WITHDRAWN' || t.status === 'DISQUALIFIED' ? 0.5 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '12px',
                      }}
                    >
                      <strong style={{ fontSize: '1rem', color: '#fff' }}>
                        {t.franchiseName} {t.status === 'WITHDRAWN' && '(Withdrawn)'}
                      </strong>
                      {t.isLateRegistration && <Badge variant="warning">LATE</Badge>}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {t.players?.map((p: any) => (
                        <div key={p.id} style={{ fontSize: '0.875rem', color: '#8b949e' }}>
                          <span style={{ color: '#c9d1d9', fontWeight: 500 }}>{p.name}</span>
                          <br />
                          <span style={{ fontSize: '0.8rem' }}>{p.email}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              color: '#c9d1d9',
              fontSize: '0.9rem',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#8b949e' }}>
                <th style={{ padding: '12px 16px' }}>Team Name</th>
                <th style={{ padding: '12px 16px' }}>Category</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
                <th style={{ padding: '12px 16px' }}>Late Reg?</th>
                <th style={{ padding: '12px 16px' }}>Players</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(tournament.teams || []).map((t: any) => (
                <tr key={t.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#fff' }}>
                    {t.franchiseName}
                  </td>
                  <td style={{ padding: '12px 16px' }}>{t.categories}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge
                      variant={
                        t.status === 'WITHDRAWN' || t.status === 'DISQUALIFIED'
                          ? 'default'
                          : 'success'
                      }
                    >
                      {t.status || 'ACTIVE'}
                    </Badge>
                  </td>
                  <td style={{ padding: '12px 16px' }}>{t.isLateRegistration ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {t.players?.map((p: any) => p.name).join(', ')}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    {(!t.status || t.status === 'ACTIVE') && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Reject / Disqualify ${t.franchiseName}?`)) {
                            updateTeamStatus(t.id, 'DISQUALIFIED');
                          }
                        }}
                        style={{
                          background: 'transparent',
                          color: '#ff7b72',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                        }}
                      >
                        Reject
                      </button>
                    )}
                    {(t.status === 'WITHDRAWN' || t.status === 'DISQUALIFIED') && (
                      <button
                        onClick={() => updateTeamStatus(t.id, 'ACTIVE')}
                        style={{
                          background: 'transparent',
                          color: '#58a6ff',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                        }}
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
