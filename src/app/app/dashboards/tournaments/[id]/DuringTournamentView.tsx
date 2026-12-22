'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface Props {
  tournament: any;
  stats: any;
  updateTournament: (updates: any) => Promise<void>;
  mutate: () => void;
}

export default function DuringTournamentView({ tournament, stats, updateTournament, mutate }: Props) {
  if (!tournament.isActive) {
    return (
      <Card style={{ background: '#161b22', border: '1px dashed rgba(255,255,255,0.2)', padding: '48px', textAlign: 'center' }}>
        <h2 style={{ color: '#fff', fontSize: '1.4rem', marginBottom: '8px' }}>Event is not Active</h2>
        <p style={{ color: '#8b949e', marginBottom: '24px' }}>You must launch the tournament in the Pre-Tournament view to begin the event and access live radar telemetry.</p>
      </Card>
    );
  }

  const liveMatches = tournament.matches?.filter((m: any) => m.status === 'IN_PROGRESS' || m.status === 'PENDING' || m.status === 'SCHEDULED') || [];
  const completionPercentage = stats?.completionPercentage || 0;

  const handleUpdateTeamStatus = async (teamId: string, newStatus: string) => {
    if (!window.confirm(`Are you sure you want to mark this team as ${newStatus}? This will award Walkovers for their pending pool matches and flag their knockout matches for intervention.`)) return;

    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/teams/${teamId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      await mutate();
      alert(`Team successfully marked as ${newStatus}. Cascade applied.`);
    } catch (err: any) {
      alert(`Error updating team: ${err.message}`);
    }
  };

  const S = {
    grid: { display: 'grid', gridTemplateColumns: '1fr 300px', gap: '32px' } as React.CSSProperties,
    card: { background: '#161b22', border: '1px solid rgba(255,255,255,0.08)', padding: '24px', marginBottom: '24px' } as React.CSSProperties,
    h3: { margin: '0 0 16px', color: '#fff', fontSize: '1.2rem', fontWeight: 700 } as React.CSSProperties,
    matchCard: { background: '#0d1117', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '12px' } as React.CSSProperties,
    scoreBox: { background: '#21262d', padding: '4px 12px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 'bold', color: '#fff' } as React.CSSProperties,
    progressTrack: { width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', margin: '16px 0 8px' } as React.CSSProperties,
    progressBar: (pct: number) => ({ width: `${pct}%`, height: '100%', background: '#3fb950', transition: 'width 0.4s ease' } as React.CSSProperties),
  };

  const getScoreValue = (scoreState: string, isTeamA: boolean) => {
    try {
      const parsed = JSON.parse(scoreState || '{}');
      if (isTeamA) {
        return `${parsed.setsA || 0} Sets (${parsed.gamesA || 0} Games)`;
      } else {
        return `${parsed.setsB || 0} Sets (${parsed.gamesB || 0} Games)`;
      }
    } catch {
      return '0';
    }
  };

  return (
    <div style={S.grid}>
      <div>
        <Card style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={S.h3}>Live Event Radar</h3>
            <Badge variant="success">LIVE TELEMETRY ACTIVE</Badge>
          </div>
          <p style={{ color: '#8b949e', marginBottom: '24px', lineHeight: 1.6 }}>Monitor match progression in real-time. Referees and Umpires are updating scores simultaneously.</p>

          {liveMatches.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', background: '#0d1117', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.1)' }}>
              <p style={{ color: '#8b949e', margin: '0 0 16px' }}>No matches are currently active or pending queue.</p>
              <Button variant="primary" onClick={() => window.location.href = `/app/dashboards/tournaments/${tournament.id}/dispatcher`}>
                Open Match Dispatcher
              </Button>
            </div>
          ) : (
            liveMatches.map((match: any) => (
              <div key={match.id} style={S.matchCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#8b949e', marginBottom: '12px' }}>
                  <span>{match.court?.name || 'Unassigned Court'} • {match.stage}</span>
                  <Badge variant={match.status === 'IN_PROGRESS' ? 'success' : 'default'}>{match.status}</Badge>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ color: '#fff', fontWeight: 500 }}>{match.teamA?.franchiseName || 'Team A'}</span>
                  {match.status === 'IN_PROGRESS' && (
                    <span style={S.scoreBox}>{getScoreValue(match.scoreState, true)}</span>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#fff', fontWeight: 500 }}>{match.teamB?.franchiseName || 'Team B'}</span>
                  {match.status === 'IN_PROGRESS' && (
                    <span style={S.scoreBox}>{getScoreValue(match.scoreState, false)}</span>
                  )}
                </div>
              </div>
            ))
          )}
        </Card>

        <Card style={S.card}>
          <h3 style={S.h3}>Pool Stages Completion</h3>
          <div style={S.progressTrack}>
            <div style={S.progressBar(completionPercentage)} />
          </div>
          <p style={{ color: '#8b949e', fontSize: '0.9rem', margin: 0 }}>{completionPercentage}% of matches completed ({stats?.completedMatches} of {stats?.totalMatches} total matches).</p>
        </Card>
      </div>

      <div>
        <Card style={S.card}>
          <h3 style={S.h3}>Action Center</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: '#3b1c1c', padding: '12px', borderRadius: '8px', border: '1px solid #f85149' }}>
              <h4 style={{ color: '#ff7b72', margin: '0 0 8px', fontSize: '0.9rem' }}>Emergency Global Override</h4>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select 
                  style={{ flex: 1, background: '#161b22', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', padding: '6px', borderRadius: '4px' }}
                  value={tournament.globalState}
                  onChange={(e) => updateTournament({ globalState: e.target.value })}
                >
                  <option value="NORMAL">NORMAL (Live)</option>
                  <option value="SUSPENDED">SUSPENDED (Temporary Pause)</option>
                  <option value="POSTPONED">POSTPONED (Rescheduled)</option>
                  <option value="CANCELLED">CANCELLED (Terminated)</option>
                </select>
              </div>
            </div>

            <Button 
              variant="secondary" 
              onClick={() => window.location.href = `/app/dashboards/tournaments/${tournament.id}/operations`}
            >
              Court Telemetry & Ops
            </Button>

            <Button 
              variant="danger" 
              onClick={async () => {
                const conf = window.confirm("Are you sure you want to complete this tournament? This will end the live event radar and move the tournament to Post-Tournament reporting.");
                if (conf) {
                  await updateTournament({ isActive: false, lifecyclePhase: 'POST_TOURNAMENT' });
                }
              }}
            >
              Conclude Tournament (Move to Post-Event) →
            </Button>
          </div>
        </Card>

        <Card style={{ ...S.card, padding: '16px' }}>
          <h4 style={{ color: '#fff', fontSize: '0.9rem', margin: '0 0 12px', fontWeight: 600 }}>Active Status</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', color: '#8b949e' }}>
            <div>• Global State: <span style={{ color: tournament.globalState === 'SUSPENDED' ? '#ef4444' : '#3fb950', fontWeight: 'bold' }}>{tournament.globalState}</span></div>
            <div>• Court Count: <span style={{ color: '#fff' }}>{tournament.courts?.length || 0}</span></div>
            <div>• Registered Teams: <span style={{ color: '#fff' }}>{tournament.teams?.length || 0}</span></div>
          </div>
        </Card>

        <Card style={S.card}>
          <h3 style={S.h3}>Player Management</h3>
          <p style={{ color: '#8b949e', marginBottom: '16px', fontSize: '0.9rem' }}>
            Manage exceptions for active players. Marking a player as Withdrawn or Disqualified will automatically award Walkovers for their pending pool matches.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '400px', overflowY: 'auto' }}>
            {tournament.teams?.map((team: any) => (
              <div key={team.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0d1117', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div>
                  <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', color: team.status !== 'ACTIVE' ? '#8b949e' : '#fff' }}>
                    {team.franchiseName}
                  </h4>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ 
                      fontSize: '0.7rem', fontWeight: 600, padding: '2px 6px', borderRadius: '12px',
                      background: team.status === 'ACTIVE' ? '#23863622' : '#f8514922',
                      color: team.status === 'ACTIVE' ? '#3fb950' : '#ff7b72'
                    }}>
                      {team.status}
                    </span>
                  </div>
                </div>
                
                {team.status === 'ACTIVE' && (
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button 
                      onClick={() => handleUpdateTeamStatus(team.id, 'WITHDRAWN')}
                      style={{ background: '#3b1c1c', color: '#ff7b72', border: '1px solid #f85149', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Withdraw
                    </button>
                    <button 
                      onClick={() => handleUpdateTeamStatus(team.id, 'DISQUALIFIED')}
                      style={{ background: '#3b1c1c', color: '#ff7b72', border: '1px solid #f85149', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Disqualify
                    </button>
                  </div>
                )}
              </div>
            ))}
            
            {(!tournament.teams || tournament.teams.length === 0) && (
              <div style={{ color: '#8b949e', textAlign: 'center', padding: '24px' }}>No teams registered yet.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
