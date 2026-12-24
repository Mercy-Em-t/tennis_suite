import React from 'react';
import styles from '@/app/app/dashboards/referee/referee.module.css';

interface ScheduledMatchViewProps {
  isOnline: boolean;
  isUpdating: boolean;
  onStartMatch: () => void;
}

export function ScheduledMatchView({
  isOnline,
  isUpdating,
  onStartMatch,
}: ScheduledMatchViewProps) {
  return (
    <div className={styles.stateFlow}>
      <p className={styles.stateDescription}>Players warming up on court.</p>
      <button
        className={styles.transitionButton}
        onClick={onStartMatch}
        disabled={!isOnline || isUpdating}
      >
        {isUpdating ? 'Starting...' : 'Start Match →'}
      </button>
    </div>
  );
}

interface InterventionMatchViewProps {
  pauseReason?: string | null;
  isOnline: boolean;
  isUpdating: boolean;
  onResumeMatch: () => void;
  onOpenOptions: () => void;
}

export function InterventionMatchView({
  pauseReason,
  isOnline,
  isUpdating,
  onResumeMatch,
  onOpenOptions,
}: InterventionMatchViewProps) {
  return (
    <div className={styles.stateFlow}>
      <div className={styles.celebrationGraphic}>⏸️</div>
      <h2 style={{ color: '#f85149' }}>Match Paused</h2>
      <p className={styles.stateDescription}>
        Reason: <strong>{pauseReason || 'Medical Timeout / Dispute'}</strong>
      </p>
      <button
        className={styles.transitionButton}
        onClick={onResumeMatch}
        disabled={!isOnline || isUpdating}
      >
        {isUpdating ? 'Resuming...' : 'Resume Match ➔'}
      </button>
      <button
        className={styles.footerBtn}
        style={{ background: 'rgba(255,255,255,0.1)', marginTop: '24px' }}
        onClick={onOpenOptions}
      >
        Match Options
      </button>
    </div>
  );
}

interface CompletedMatchViewProps {
  setsA: number;
  setsB: number;
  onReturnToHub: () => void;
}

export function CompletedMatchView({
  setsA,
  setsB,
  onReturnToHub,
}: CompletedMatchViewProps) {
  return (
    <div className={styles.stateFlow}>
      <div className={styles.celebrationGraphic}>🏆</div>
      <h2 style={{ color: '#fff' }}>Match Complete</h2>
      <p className={styles.stateDescription}>
        Score: {setsA} - {setsB}
      </p>
      <button className={styles.transitionButton} onClick={onReturnToHub}>
        Return to Hub
      </button>
    </div>
  );
}
