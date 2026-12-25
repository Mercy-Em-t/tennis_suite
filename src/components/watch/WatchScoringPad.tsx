"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import styles from "./watch.module.css";

export function WatchScoringPad({ matchId }: { matchId: string }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  // Split-Brain Conflict State
  const [conflict, setConflict] = useState<{ serverScore: any; localScore: any; resolve: (choice: 'SERVER' | 'LOCAL') => void } | null>(null);

  const fetchScore = useCallback(async () => {
    try {
      const res = await fetch(`/api/watch/match/${matchId}`);
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchScore();
    }, 0);
    const interval = setInterval(fetchScore, 3000);

    const rollbackHandler = () => fetchScore();
    window.addEventListener(`sync-rollback-${matchId}`, rollbackHandler);

    import('@/lib/resilience/OfflineSyncManager').then(m => {
      m.OfflineSyncManager.registerConflictHandler((serverScore, localScore, resolve) => {
        setConflict({ serverScore, localScore, resolve });
      });
    });

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener(`sync-rollback-${matchId}`, rollbackHandler);
    };
  }, [matchId, fetchScore]);

  const handleAction = async (action: string) => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(50);
    }

    const optimisticData = { ...data };
    if (action === "POINT_SRV" || action === "POINT_RCV") {
      const isServerPoint = action === "POINT_SRV";
      const winnerA = (optimisticData.currentServer === optimisticData.teamAId) ? isServerPoint : !isServerPoint;
      if (winnerA) {
        optimisticData.pointsA = optimisticData.pointsA === "0" ? "15" : optimisticData.pointsA === "15" ? "30" : "40";
      } else {
        optimisticData.pointsB = optimisticData.pointsB === "0" ? "15" : optimisticData.pointsB === "15" ? "30" : "40";
      }
      setData(optimisticData);
    }

    // @ts-ignore
    window.OfflineSyncManager = window.OfflineSyncManager || await import('@/lib/resilience/OfflineSyncManager').then(m => m.OfflineSyncManager);
    // @ts-ignore
    window.OfflineSyncManager.pushAction(matchId, action);
  };

  if (loading && !data) {
    return <div className={styles.loadingText}>Loading...</div>;
  }

  if (!data) {
    return (
      <div className={styles.errorWrap}>
        <div className={styles.loadingText}>Match not found</div>
        <Link href="/watch" className={styles.backPill}>← Home</Link>
      </div>
    );
  }

  return (
    <>
      {conflict && (
        <div className={styles.conflictOverlay}>
          <div className={styles.conflictCard}>
            <h2 className={styles.conflictTitle}>Sync Conflict Detected!</h2>
            <p className={styles.conflictDesc}>
              The server score was modified while you were offline.
            </p>
            <div className={styles.conflictScores}>
              <div>
                <span style={{ color: '#8b949e', display: 'block', fontSize: '0.65rem' }}>SERVER</span>
                {conflict.serverScore?.pointsA} - {conflict.serverScore?.pointsB}
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: '#8b949e', display: 'block', fontSize: '0.65rem' }}>YOUR DEVICE</span>
                {conflict.localScore?.pointsA} - {conflict.localScore?.pointsB}
              </div>
            </div>
            <div className={styles.conflictBtns}>
              <button
                onClick={() => {
                  conflict.resolve('LOCAL');
                  setConflict(null);
                }}
                className={styles.conflictOverwrite}
              >
                Force Overwrite Server
              </button>
              <button
                onClick={() => {
                  conflict.resolve('SERVER');
                  setConflict(null);
                  fetchScore();
                }}
                className={styles.conflictAccept}
              >
                Accept Server Score
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={styles.padWrap}>
        {/* Header / Score Display */}
        <div className={styles.padHeader}>
          <Link href="/watch" className={styles.miniBack}>&larr; Home</Link>
          <div className={styles.matchMeta}>{data.m}</div>
          <div className={styles.scoreLine}>{data.s}</div>
        </div>

        {/* Main Scoring Buttons */}
        <div className={styles.tapRow}>
          <button onClick={() => handleAction("POINT_SRV")} className={styles.srvBtn}>
            <span className={styles.btnTag}>Point</span>
            <span className={styles.btnTitle}>SRV</span>
            {data.srv === 1 && <span className={styles.srvDot} />}
          </button>
          <button onClick={() => handleAction("POINT_RCV")} className={styles.rcvBtn}>
            <span className={styles.btnTag}>Point</span>
            <span className={styles.btnTitle}>RCV</span>
            {data.srv === 2 && <span className={styles.srvDot} />}
          </button>
        </div>

        {/* Bottom Controls */}
        <div className={styles.controlRow}>
          <button onClick={() => handleAction("FAULT")} className={styles.faultBtn}>
            FAULT
          </button>
          <button onClick={() => handleAction("LET")} className={styles.ctrlBtn}>
            LET
          </button>
          <button onClick={() => handleAction("UNDO")} className={styles.undoBtn} aria-label="Undo">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></svg>
          </button>
        </div>
      </div>
    </>
  );
}
