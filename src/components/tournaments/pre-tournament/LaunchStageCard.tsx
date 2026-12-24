'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getMissingLaunchFields } from '@/lib/tournaments/rosterImport';
import { PRE_TOURNAMENT_STYLES as S } from './types';

interface LaunchStageCardProps {
  tournament: any;
  mutate: () => void;
  onAdvance: () => void;
}

export function LaunchStageCard({ tournament, mutate, onAdvance }: LaunchStageCardProps) {
  const [isLaunching, setIsLaunching] = useState(false);

  const referees = tournament.staff?.filter((s: any) => s.role === 'REFEREE') || [];
  const marshalls =
    tournament.staff?.filter((s: any) => s.role === 'MARSHALL' || s.role === 'MARSHAL') || [];

  const handleLaunch = async () => {
    const missing = getMissingLaunchFields(tournament);
    if (missing.length > 0) {
      alert(
        `Cannot launch. Please configure the following mandatory settings first:\n- ${missing.join('\n- ')}`
      );
      return;
    }

    setIsLaunching(true);
    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/launch`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await new Promise((r) => setTimeout(r, 600));
        alert('Tournament Launched successfully! A notification email has been dispatched to the Host.');
        mutate();
        onAdvance();
      } else {
        alert(`Failed to launch: ${data.error}`);
      }
    } catch {
      alert('Network error while launching.');
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <Card style={S.card}>
      <h2 style={S.h2}>Stage 1: Launch Tournament</h2>
      <p style={{ color: '#8b949e', marginBottom: '24px', lineHeight: 1.6 }}>
        Verify details and assign officials to officially launch the tournament.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <label style={S.label}>Tournament Name</label>
          <input style={S.input} value={tournament.name} readOnly />
        </div>
        <div>
          <label style={S.label}>Location / Venue</label>
          <input style={S.input} value={tournament.location || 'Not Specified'} readOnly />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div>
          <label style={S.label}>Assigned Referee</label>
          <select style={S.input} defaultValue={referees[0]?.id || 'none'}>
            <option value="none">
              {referees.length > 0 ? `${referees[0].name} (Assigned)` : 'No Referee Assigned...'}
            </option>
            {referees.map((r: any) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={S.label}>Assigned Marshall</label>
          <select style={S.input} defaultValue={marshalls[0]?.id || 'none'}>
            <option value="none">
              {marshalls.length > 0 ? `${marshalls[0].name} (Assigned)` : 'No Marshall Assigned...'}
            </option>
            {marshalls.map((m: any) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '16px',
        }}
      >
        <Button
          variant="secondary"
          onClick={() =>
            (window.location.href = `/app/dashboards/tournaments/${tournament.id}/staff`)
          }
        >
          Manage Staff Directory
        </Button>
        <Button
          variant={tournament.isActive ? 'secondary' : 'success'}
          disabled={tournament.isActive || isLaunching || tournament.isArchived}
          onClick={handleLaunch}
        >
          {tournament.isActive ? (
            'Tournament Already Launched'
          ) : isLaunching ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #fff',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  display: 'inline-block',
                }}
              />
              Launching...
            </span>
          ) : (
            'Launch Tournament'
          )}
        </Button>
      </div>

      {tournament.isActive && (
        <div
          style={{
            marginTop: '24px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            textAlign: 'right',
          }}
        >
          <Button variant="primary" onClick={onAdvance}>
            Proceed to Registration Phase →
          </Button>
        </div>
      )}
    </Card>
  );
}
