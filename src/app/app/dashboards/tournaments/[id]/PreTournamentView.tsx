'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { LaunchStageCard } from '@/components/tournaments/pre-tournament/LaunchStageCard';
import { RegistrationStageCard } from '@/components/tournaments/pre-tournament/RegistrationStageCard';
import {
  PoolManagerStageCard,
  MatchScheduleStageCard,
} from '@/components/tournaments/pre-tournament/PoolsAndScheduleStages';
import {
  type PreTournamentProps,
  PRE_TOURNAMENT_STYLES as S,
} from '@/components/tournaments/pre-tournament/types';
import styles from './preTournament.module.css';

export default function PreTournamentView({
  tournament,
  updateTournament,
  mutate,
}: PreTournamentProps) {
  const [activeStage, setActiveStage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 900) setViewMode('grid');
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const stage3Unlocked =
    tournament.registrationPhase === 'LATE' || tournament.registrationPhase === 'CLOSED';
  const stage4Unlocked = Boolean(tournament.pools?.length > 0);

  const renderStage = () => {
    if (activeStage === 1) {
      return (
        <LaunchStageCard
          tournament={tournament}
          mutate={mutate}
          onAdvance={() => setActiveStage(2)}
        />
      );
    }
    if (activeStage === 2) {
      return (
        <RegistrationStageCard
          tournament={tournament}
          updateTournament={updateTournament}
          mutate={mutate}
          viewMode={viewMode}
          onToggleViewMode={() => setViewMode((m) => (m === 'grid' ? 'table' : 'grid'))}
          onAdvance={() => setActiveStage(3)}
        />
      );
    }
    if (activeStage === 3) {
      return <PoolManagerStageCard tournament={tournament} />;
    }
    return (
      <MatchScheduleStageCard tournament={tournament} updateTournament={updateTournament} />
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.sidebar}>
        <button
          style={S.navItem(activeStage === 1, true)}
          className={activeStage === 1 ? styles.accordionHeaderActive : styles.accordionHeader}
          onClick={() => setActiveStage(1)}
        >
          <span>1. Launch</span>
          {tournament.isActive && <Badge variant="success">Done</Badge>}
        </button>
        {activeStage === 1 && <div className={styles.drawerContent}>{renderStage()}</div>}

        <button
          style={S.navItem(activeStage === 2, Boolean(tournament.isActive))}
          className={activeStage === 2 ? styles.accordionHeaderActive : styles.accordionHeader}
          onClick={() => tournament.isActive && setActiveStage(2)}
        >
          <span>2. Registration</span>
          {tournament.registrationPhase === 'CLOSED' && <Badge variant="success">Done</Badge>}
        </button>
        {activeStage === 2 && <div className={styles.drawerContent}>{renderStage()}</div>}

        <button
          style={S.navItem(activeStage === 3, stage3Unlocked)}
          className={activeStage === 3 ? styles.accordionHeaderActive : styles.accordionHeader}
          onClick={() => stage3Unlocked && setActiveStage(3)}
          title={
            !stage3Unlocked
              ? 'You must close Early Registration to access Pool Manager'
              : undefined
          }
        >
          <span>3. Pool Manager</span>
          {tournament.pools?.length > 0 && <Badge variant="success">Done</Badge>}
        </button>
        {activeStage === 3 && <div className={styles.drawerContent}>{renderStage()}</div>}

        <button
          style={S.navItem(activeStage === 4, stage4Unlocked)}
          className={activeStage === 4 ? styles.accordionHeaderActive : styles.accordionHeader}
          onClick={() => stage4Unlocked && setActiveStage(4)}
        >
          <span>4. Match Generation & Scheduling</span>
          {tournament.matches?.length > 0 && tournament.pools?.length > 0 && (
            <Badge variant="success">Done</Badge>
          )}
        </button>
        {activeStage === 4 && <div className={styles.drawerContent}>{renderStage()}</div>}
      </div>

      <div className={styles.desktopOnlyContent}>{renderStage()}</div>
    </div>
  );
}
