'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PRE_TOURNAMENT_STYLES as S } from './types';

export function PoolManagerStageCard({ tournament }: { tournament: any }) {
  return (
    <Card style={S.card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#fff' }}>Stage 3: Pool Manager</h2>
        <Badge variant={tournament.pools?.length > 0 ? 'success' : 'warning'}>
          {tournament.pools?.length > 0 ? `${tournament.pools.length} Pools Configured` : 'DRAFT'}
        </Badge>
      </div>
      <p style={{ color: '#8b949e', marginBottom: '24px', lineHeight: 1.6 }}>
        Seed players, generate pools serpentine layouts, and manage pool boundaries.
      </p>

      <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
        <Button
          variant="primary"
          onClick={() =>
            (window.location.href = `/app/dashboards/tournaments/${tournament.id}/pools`)
          }
        >
          Enter Pools & Seeding Workspace →
        </Button>
      </div>
    </Card>
  );
}

export function MatchScheduleStageCard({
  tournament,
  updateTournament,
}: {
  tournament: any;
  updateTournament: (updates: any) => Promise<void>;
}) {
  const readyForLive =
    tournament.isActive &&
    tournament.registrationPhase === 'CLOSED' &&
    tournament.pools?.length > 0 &&
    tournament.matches?.length > 0;

  return (
    <Card style={S.card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#fff' }}>
          Stage 4: Match Generation & Scheduling
        </h2>
        <Badge variant={tournament.isActive ? 'success' : 'warning'}>
          {tournament.isActive ? 'LIVE EVENT ACTIVE' : 'DRAFTING'}
        </Badge>
      </div>
      <p style={{ color: '#8b949e', marginBottom: '24px', lineHeight: 1.6 }}>
        Assign matches to physical court dispatcher queues, manage order of play, and configure
        timelines.
      </p>

      <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
        <Button
          variant="primary"
          onClick={() =>
            (window.location.href = `/app/dashboards/tournaments/${tournament.id}/dispatcher`)
          }
        >
          Enter Match Dispatcher Grid →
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
          <Button
            variant="success"
            disabled={!readyForLive}
            onClick={async () => {
              if (
                window.confirm(
                  'Are you ready to transition to the During-Tournament phase? Matches will go live.'
                )
              ) {
                await updateTournament({ lifecyclePhase: 'DURING_TOURNAMENT' });
              }
            }}
          >
            {readyForLive
              ? 'Transition to Live Event (During-Tournament) →'
              : 'Complete all Stages (1-4) to transition to Live'}
          </Button>
        </div>
      )}
    </Card>
  );
}
