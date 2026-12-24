import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '@/app/app/dashboards/referee/referee.module.css';
import { TennisScoreState } from '@/lib/engine/scoring';

interface LiveScoringArenaProps {
  teamAName: string;
  teamBName: string;
  scoreState: TennisScoreState;
  server: 'A' | 'B';
  isOnline: boolean;
  isUpdating: boolean;
  onScore: (team: 'A' | 'B') => void;
  onSwitchServer: () => void;
  onUndo: () => void;
  onOpenOptions: () => void;
}

export function LiveScoringArena({
  teamAName,
  teamBName,
  scoreState,
  server,
  isOnline,
  isUpdating,
  onScore,
  onSwitchServer,
  onUndo,
  onOpenOptions,
}: LiveScoringArenaProps) {
  const livePointA = scoreState.isTiebreaker
    ? scoreState.tiebreakerPointsA
    : scoreState.pointsA;
  const livePointB = scoreState.isTiebreaker
    ? scoreState.tiebreakerPointsB
    : scoreState.pointsB;

  return (
    <div className={styles.scoringArena}>
      <div className={styles.scoreStrip}>
        <div className={styles.teamScoreBlock}>
          <div className={styles.teamLabel}>{teamAName}</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`a-${livePointA}`}
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className={styles.scoreDisplay}
            >
              {livePointA}
            </motion.div>
          </AnimatePresence>
          <div className={styles.scoreMeta}>
            {scoreState.setsA} Sets • {scoreState.gamesA} Games
          </div>
          {server === 'A' && <div className={styles.serverLabel}>● Serving</div>}
        </div>

        <div className={styles.scoreDivider} />

        <div className={styles.teamScoreBlock}>
          <div className={styles.teamLabel}>{teamBName}</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`b-${livePointB}`}
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className={styles.scoreDisplay}
            >
              {livePointB}
            </motion.div>
          </AnimatePresence>
          <div className={styles.scoreMeta}>
            {scoreState.setsB} Sets • {scoreState.gamesB} Games
          </div>
          {server === 'B' && <div className={styles.serverLabel}>● Serving</div>}
        </div>
      </div>

      <div className={styles.tapGrid}>
        <motion.button
          className={`${styles.tapButton} ${styles.tapButtonA} ${isUpdating ? styles.tapButtonDisabled : ''}`}
          onClick={() => onScore('A')}
          whileTap={{ scale: 0.96 }}
        >
          <span className={styles.tapIcon}>🎾</span>
          <span className={styles.tapTeamName}>{teamAName}</span>
          <span className={styles.tapHint}>Tap to score</span>
          {!isOnline && <span className={styles.tapHint}>⚡ Offline mode</span>}
        </motion.button>

        <motion.button
          className={`${styles.tapButton} ${styles.tapButtonB} ${isUpdating ? styles.tapButtonDisabled : ''}`}
          onClick={() => onScore('B')}
          whileTap={{ scale: 0.96 }}
        >
          <span className={styles.tapIcon}>🎾</span>
          <span className={styles.tapTeamName}>{teamBName}</span>
          <span className={styles.tapHint}>Tap to score</span>
          {!isOnline && <span className={styles.tapHint}>⚡ Offline mode</span>}
        </motion.button>
      </div>

      <div className={styles.footer}>
        <button
          className={`${styles.footerBtn} ${styles.footerBtnServer}`}
          onClick={onSwitchServer}
        >
          <span className={styles.footerIcon}>↔</span>
          Switch Server
        </button>
        <button
          className={`${styles.footerBtn} ${styles.footerBtnUndo}`}
          onClick={onUndo}
        >
          <span className={styles.footerIcon}>↶</span>
          Undo Point
        </button>
        <button
          className={styles.footerBtn}
          style={{ background: 'rgba(255,255,255,0.1)' }}
          onClick={onOpenOptions}
        >
          <span className={styles.footerIcon}>⚙️</span>
          Options
        </button>
      </div>
    </div>
  );
}
