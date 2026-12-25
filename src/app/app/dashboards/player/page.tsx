'use client';

import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import { AgentChat } from '@/components/ai/AgentChat';
import {
  DiscoverFilters,
  MyTournamentItem,
  MyTournamentsTab,
  UpcomingTournamentItem,
  buildPlayerSandboxTournaments,
  filterDiscoverTournaments,
  filterMyTournaments,
  getXpLevel,
  parseUserBadges,
} from '@/lib/player/hubHelpers';
import { PlayerHubHeader } from '@/components/player/hub/PlayerHubHeader';
import { MyTournamentsSection } from '@/components/player/hub/MyTournamentsSection';
import { DiscoverTournamentsSection } from '@/components/player/hub/DiscoverTournamentsSection';
import { UmpireClaimCard } from '@/components/player/hub/UmpireClaimCard';
import { GamificationCard } from '@/components/player/hub/GamificationCard';
import {
  QuickJoinFormState,
  QuickJoinModal,
} from '@/components/player/hub/QuickJoinModal';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function TeamDashboard() {
  const { data, error, isLoading } = useSWR('/api/player/dashboard', fetcher);
  const [quickJoinTournament, setQuickJoinTournament] =
    useState<UpcomingTournamentItem | null>(null);
  const [quickJoinForm, setQuickJoinForm] = useState<QuickJoinFormState>({
    teamName: '',
    categories: [],
  });
  const [myTournamentsTab, setMyTournamentsTab] =
    useState<MyTournamentsTab>('ACTIVE');
  const [discoverFilters, setDiscoverFilters] = useState<DiscoverFilters>({
    category: '',
    location: '',
    date: '',
  });
  const [isSandbox, setIsSandbox] = useState(false);

  useEffect(() => {
    setIsSandbox(localStorage.getItem('ENABLE_SANDBOX') === 'true');
    const handleStorage = () =>
      setIsSandbox(localStorage.getItem('ENABLE_SANDBOX') === 'true');
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (isLoading)
    return (
      <div style={{ padding: '40px', color: 'var(--text-muted)' }}>
        Loading Player Hub...
      </div>
    );
  if (error || !data?.success)
    return (
      <div style={{ padding: '40px', color: '#f85149' }}>
        Failed to load profile. Are you logged in?
      </div>
    );

  const { user, myTournaments = [], upcomingTournaments = [] } = data;
  const badges = parseUserBadges(user.badges);
  const globalXp = user.globalXp || 0;
  const { level, nextThreshold, progress } = getXpLevel(globalXp);

  const finalMyTournaments: MyTournamentItem[] = isSandbox
    ? [...buildPlayerSandboxTournaments(user.name), ...myTournaments]
    : [...myTournaments];

  const filteredMyTournaments = filterMyTournaments(
    finalMyTournaments,
    myTournamentsTab
  );
  const filteredUpcoming = filterDiscoverTournaments(
    upcomingTournaments,
    discoverFilters
  );

  const handleToggleSandbox = () => {
    const next = !isSandbox;
    setIsSandbox(next);
    localStorage.setItem('ENABLE_SANDBOX', next ? 'true' : 'false');
    window.dispatchEvent(new Event('storage'));
  };

  return (
    <div
      style={{
        padding: '40px',
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '32px',
      }}
    >
      <PlayerHubHeader
        user={user}
        isSandbox={isSandbox}
        onToggleSandbox={handleToggleSandbox}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 350px',
          gap: '32px',
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <MyTournamentsSection
            hasRawTournaments={myTournaments.length > 0}
            totalTournamentsCount={finalMyTournaments.length}
            filteredTournaments={filteredMyTournaments}
            activeTab={myTournamentsTab}
            onTabChange={setMyTournamentsTab}
          />
          <DiscoverTournamentsSection
            filters={discoverFilters}
            onFiltersChange={setDiscoverFilters}
            filteredUpcoming={filteredUpcoming}
            myTournaments={finalMyTournaments}
            onJoinClick={(t) => {
              setQuickJoinTournament(t);
              setQuickJoinForm({ teamName: `${user.name} Team`, categories: [] });
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <UmpireClaimCard defaultTournamentId={myTournaments?.[0]?.tournamentId} />
          <GamificationCard
            globalXp={globalXp}
            level={level}
            nextThreshold={nextThreshold}
            progress={progress}
            badges={badges}
          />
        </div>
      </div>

      <AgentChat
        playerId={user?.id || ''}
        tournamentId={myTournaments?.[0]?.tournamentId || ''}
      />

      {quickJoinTournament && (
        <QuickJoinModal
          tournament={quickJoinTournament}
          form={quickJoinForm}
          onChange={setQuickJoinForm}
          onClose={() => setQuickJoinTournament(null)}
        />
      )}
    </div>
  );
}
