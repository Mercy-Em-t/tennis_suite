import React from 'react';
import styles from '@/app/app/dashboards/referee/referee.module.css';

interface NetworkStatusPillProps {
  isOnline: boolean;
  isSyncing: boolean;
  queueLength: number;
}

export function NetworkStatusPill({
  isOnline,
  isSyncing,
  queueLength,
}: NetworkStatusPillProps) {
  if (isSyncing) {
    return (
      <div className={`${styles.networkPill} ${styles.networkPillSyncing}`}>
        <span className={styles.pip} />
        SYNCING...
      </div>
    );
  }
  if (!isOnline) {
    return (
      <div className={`${styles.networkPill} ${styles.networkPillOffline}`}>
        <span className={styles.pip} />
        OFFLINE
        {queueLength > 0 && (
          <span className={styles.queueBadge}>{queueLength}</span>
        )}
      </div>
    );
  }
  return (
    <div className={`${styles.networkPill} ${styles.networkPillOnline}`}>
      <span className={`${styles.pip} ${styles.pipPulse}`} />
      LIVE
    </div>
  );
}
