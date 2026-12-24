'use client';

import React, { use } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { PLAYER_SANDBOX_MOCKS } from '@/components/player/tournament/sandboxMocks';
import { PlayerLiveTournamentView } from '@/components/player/tournament/PlayerLiveTournamentView';
import { PlayerPreTournamentView } from '@/components/player/tournament/PlayerPreTournamentView';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function PlayerTournamentDashboard({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const isMock = resolvedParams.id.startsWith('mock-sandbox-');
  const mockData = isMock ? PLAYER_SANDBOX_MOCKS[resolvedParams.id] : null;

  const {
    data: swrData,
    error,
    isLoading,
    mutate,
  } = useSWR(isMock ? null : `/api/player/tournaments/${resolvedParams.id}`, fetcher, {
    refreshInterval: isMock ? 0 : 5000,
  });

  const data = isMock ? mockData : swrData;

  if (!isMock && isLoading) {
    return (
      <div
        style={{
          padding: '48px',
          color: '#8b949e',
          textAlign: 'center',
          minHeight: '100vh',
          background: '#0d1117',
        }}
      >
        Loading Command Center...
      </div>
    );
  }

  if (!isMock && (error || !data?.success)) {
    return (
      <div
        style={{
          padding: '48px',
          color: '#f85149',
          textAlign: 'center',
          minHeight: '100vh',
          background: '#0d1117',
        }}
      >
        Access Denied.
      </div>
    );
  }

  const { tournament } = data;

  return (
    <div
      style={{
        padding: '48px 24px',
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'Inter, sans-serif',
        color: '#f0f6fc',
        minHeight: '100vh',
      }}
    >
      <div style={{ marginBottom: '32px' }}>
        <Link
          href="/app/dashboards/player"
          style={{
            color: '#58a6ff',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          ← Back to Global Hub
        </Link>
      </div>

      {tournament.isActive ? (
        <PlayerLiveTournamentView
          data={data}
          mutate={mutate}
          tournamentRouteId={resolvedParams.id}
        />
      ) : (
        <PlayerPreTournamentView data={data} mutate={mutate} />
      )}
    </div>
  );
}
