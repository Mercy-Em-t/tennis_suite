'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '@/app/app/dashboards/referee/referee.module.css';
import { TennisScoreState, createInitialScoreState } from '@/lib/engine/scoring';
import { safeParseScoreState } from '@/lib/schemas';
import { useOfflineQueue } from '@/hooks/useOfflineQueue';
import useSWR from 'swr';
import { useParams, useRouter } from 'next/navigation';
import { OverrideConfirmationModal } from '@/components/director/OverrideConfirmationModal';
import { NetworkStatusPill } from '@/components/referee/arena/NetworkStatusPill';
import { LiveScoringArena } from '@/components/referee/arena/LiveScoringArena';
import {
  CompletedMatchView,
  InterventionMatchView,
  ScheduledMatchView,
} from '@/components/referee/arena/MatchStateViews';
import { RefereeControlPanelModal } from '@/components/referee/arena/RefereeControlPanelModal';

type MatchStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REQUIRES_INTERVENTION'
  | 'PENDING';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function RefereeArena() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;
  const tournamentId = params.tournamentId as string;

  const { data, error, mutate } = useSWR(
    `/api/tournaments/${tournamentId}/matches/${matchId}`,
    fetcher,
    { refreshInterval: 5000 }
  );

  const matchData = data?.match;

  const [matchStatus, setMatchStatus] = useState<MatchStatus>('SCHEDULED');
  const [scoreState, setScoreState] = useState<TennisScoreState>(
    createInitialScoreState()
  );
  const [server, setServer] = useState<'A' | 'B'>('A');
  const [isUpdating, setIsUpdating] = useState(false);
  const [showSyncToast, setShowSyncToast] = useState(false);
  const [showControlPanel, setShowControlPanel] = useState(false);
  const [defaultForfeitReason, setDefaultForfeitReason] = useState('WALKOVER');
  const [overrideModal, setOverrideModal] = useState<{
    isOpen: boolean;
    targetTeamId: string;
  }>({ isOpen: false, targetTeamId: '' });

  const { isOnline, queueLength, enqueue, isSyncing, lastSyncResult } =
    useOfflineQueue();

  useEffect(() => {
    if (matchData) {
      setMatchStatus(matchData.status as MatchStatus);
      const parsed = safeParseScoreState(matchData.scoreState);
      if (parsed) {
        setScoreState(parsed);
      }
    }
  }, [matchData]);

  useEffect(() => {
    if (lastSyncResult) {
      const showTimer = setTimeout(() => setShowSyncToast(true), 0);
      const hideTimer = setTimeout(() => setShowSyncToast(false), 3000);
      return () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
      };
    }
  }, [lastSyncResult]);

  const handleScore = useCallback(
    async (team: 'A' | 'B') => {
      if (matchStatus !== 'IN_PROGRESS' || isUpdating) return;

      if (!isOnline) {
        enqueue(matchId, team);
        return;
      }

      setIsUpdating(true);
      try {
        const res = await fetch('/api/match/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ matchId, scoringTeam: team }),
        });

        const json = await res.json();
        if (res.ok && json.match) {
          const parsed = safeParseScoreState(json.match.scoreState);
          if (parsed) {
            setScoreState(parsed);
            mutate();
          }
          if (json.matchCompleted) {
            setMatchStatus('COMPLETED');
          }
        }
      } catch {
        enqueue(matchId, team);
      } finally {
        setIsUpdating(false);
      }
    },
    [matchStatus, isUpdating, isOnline, enqueue, matchId, mutate]
  );

  const handleUndo = async () => {
    if (isUpdating || !isOnline) return;
    setIsUpdating(true);
    try {
      const res = await fetch('/api/match/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId }),
      });
      const json = await res.json();
      if (res.ok && json.match) {
        const parsed = safeParseScoreState(json.match.scoreState);
        if (parsed) {
          setScoreState(parsed);
          mutate();
        }
        if (json.match.status === 'IN_PROGRESS') {
          setMatchStatus('IN_PROGRESS');
        }
      }
    } catch (err) {
      console.error('Failed to undo:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const advanceMatchStatus = async () => {
    if (!isOnline) return;
    setIsUpdating(true);
    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/matches/${matchId}/score`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'IN_PROGRESS' }),
        }
      );
      if (res.ok) {
        setMatchStatus('IN_PROGRESS');
        mutate();
      }
    } catch {
      // ignore transient network error
    }
    setIsUpdating(false);
  };

  const handleIntervention = async (
    action: 'PAUSE' | 'RESUME',
    reason?: string
  ) => {
    if (!isOnline) {
      alert('Must be online to trigger intervention');
      return;
    }
    setIsUpdating(true);
    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/matches/${matchId}/intervention`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, reason }),
        }
      );
      if (res.ok) {
        setMatchStatus(
          action === 'PAUSE' ? 'REQUIRES_INTERVENTION' : 'IN_PROGRESS'
        );
        mutate();
        setShowControlPanel(false);
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to trigger intervention');
      }
    } catch {
      // ignore transient network error
    }
    setIsUpdating(false);
  };

  const handleForfeit = async (
    forfeitingTeamId: string,
    customReason?: string
  ) => {
    if (!isOnline) {
      alert('Must be online to forfeit');
      return;
    }
    setIsUpdating(true);
    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/matches/${matchId}/forfeit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            forfeitingTeamId,
            reason: customReason || defaultForfeitReason,
          }),
        }
      );
      if (res.ok) {
        setMatchStatus('COMPLETED');
        mutate();
        setShowControlPanel(false);
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to forfeit');
      }
    } catch {
      // ignore transient network error
    }
    setIsUpdating(false);
  };

  const handleIncident = async (payload: {
    incidentType: string;
    description: string;
    targetTeamId: string;
  }): Promise<boolean> => {
    if (!isOnline) {
      alert('Must be online to report incident');
      return false;
    }
    setIsUpdating(true);
    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/matches/${matchId}/incident`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        alert('Incident Logged.');
        setShowControlPanel(false);
        return true;
      }
      const d = await res.json();
      alert(d.error || 'Failed to log incident');
      return false;
    } catch {
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  if (error || (data && !data.success) || (data && !data.match)) {
    return (
      <div
        style={{
          padding: '48px 24px',
          color: '#f0f6fc',
          background: '#0d1117',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#f85149' }}>
          Unable to Load Match Arena
        </h1>
        <p style={{ color: '#8b949e', margin: 0, maxWidth: '420px' }}>
          {data?.error || 'This match could not be found or you do not have permission to view it.'}
        </p>
        <button
          onClick={() => router.push('/app/dashboards/referee')}
          style={{
            background: '#1f6feb',
            color: '#fff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '8px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          ← Return to Referee Hub
        </button>
      </div>
    );
  }

  if (!matchData) {
    return (
      <div
        style={{
          padding: '24px',
          color: '#8b949e',
          background: '#0d1117',
          minHeight: '100vh',
        }}
      >
        Loading Arena...
      </div>
    );
  }

  const statusBadgeClass =
    {
      SCHEDULED: styles.badgeScheduled,
      IN_PROGRESS: styles.badgeInProgress,
      COMPLETED: styles.badgeCompleted,
      PENDING: styles.badgeScheduled,
      REQUIRES_INTERVENTION: styles.badgeScheduled,
    }[matchStatus] || styles.badgeScheduled;

  const teamAName =
    matchData.teamA?.franchiseName || matchData.placeholderA || 'Team A';
  const teamBName =
    matchData.teamB?.franchiseName || matchData.placeholderB || 'Team B';

  return (
    <div className={styles.container}>
      <div className={styles.statusBar}>
        <span
          className={styles.courtLabel}
          onClick={() => router.push(`/app/dashboards/referee/tournaments/${tournamentId}`)}
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>←</span> ⬤ {matchData.court?.name || 'Unassigned Court'}
        </span>
        <NetworkStatusPill
          isOnline={isOnline}
          isSyncing={isSyncing}
          queueLength={queueLength}
        />
      </div>

      <div className={styles.matchHeader}>
        <h1 className={styles.matchTitle}>{matchData.stage} Match</h1>
        <div className={styles.matchMeta}>
          <span className={`${styles.stateBadge} ${statusBadgeClass}`}>
            {matchStatus.replace('_', ' ')}
          </span>{' '}
          • Best of 3 Sets{scoreState.isTiebreaker ? ' • 🔥 TIEBREAKER' : ''}
        </div>
      </div>

      {(matchStatus === 'SCHEDULED' || matchStatus === 'PENDING') && (
        <ScheduledMatchView
          isOnline={isOnline}
          isUpdating={isUpdating}
          onStartMatch={advanceMatchStatus}
        />
      )}

      {matchStatus === 'IN_PROGRESS' && (
        <LiveScoringArena
          teamAName={teamAName}
          teamBName={teamBName}
          scoreState={scoreState}
          server={server}
          isOnline={isOnline}
          isUpdating={isUpdating}
          onScore={handleScore}
          onSwitchServer={() => setServer((s) => (s === 'A' ? 'B' : 'A'))}
          onUndo={handleUndo}
          onOpenOptions={() => setShowControlPanel(true)}
        />
      )}

      {matchStatus === 'REQUIRES_INTERVENTION' && (
        <InterventionMatchView
          pauseReason={matchData.pauseReason}
          isOnline={isOnline}
          isUpdating={isUpdating}
          onResumeMatch={() => handleIntervention('RESUME')}
          onOpenOptions={() => setShowControlPanel(true)}
        />
      )}

      {matchStatus === 'COMPLETED' && (
        <CompletedMatchView
          setsA={scoreState.setsA}
          setsB={scoreState.setsB}
          onReturnToHub={() => router.push('/app/dashboards/referee')}
        />
      )}

      <AnimatePresence>
        {showSyncToast && lastSyncResult && (
          <motion.div
            className={styles.syncToast}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            <span style={{ fontSize: '1.2rem' }}>
              {lastSyncResult.includes('✓') ? '✅' : '⚠️'}
            </span>
            {lastSyncResult}
          </motion.div>
        )}
      </AnimatePresence>

      <RefereeControlPanelModal
        isOpen={showControlPanel}
        onClose={() => setShowControlPanel(false)}
        teamAId={matchData.teamAId}
        teamBId={matchData.teamBId}
        teamAName={teamAName}
        teamBName={teamBName}
        teamAPlayers={matchData.teamA?.players}
        teamBPlayers={matchData.teamB?.players}
        isUpdating={isUpdating}
        onPause={(reason) => handleIntervention('PAUSE', reason)}
        onRequestForfeit={(teamId, reason) => {
          setDefaultForfeitReason(reason);
          setOverrideModal({ isOpen: true, targetTeamId: teamId });
        }}
        onSubmitIncident={handleIncident}
      />

      <OverrideConfirmationModal
        isOpen={overrideModal.isOpen}
        onClose={() => setOverrideModal({ isOpen: false, targetTeamId: '' })}
        onConfirm={(reason) => {
          const targetId = overrideModal.targetTeamId;
          setOverrideModal({ isOpen: false, targetTeamId: '' });
          handleForfeit(targetId, reason);
        }}
        title="God-Mode Forfeit Match"
        description="You are about to instantly end this match and declare a forfeit. This action is irreversible."
      />
    </div>
  );
}
