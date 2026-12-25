"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./marshal.module.css";

export default function MarshalClient({ tournamentId, courts, scheduledMatches }: any) {
  const router = useRouter();
  const [selectedMatch, setSelectedMatch] = useState<string>("");
  const [loadingCourt, setLoadingCourt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDispatch = async (courtId: string) => {
    if (!selectedMatch) {
      setError("Please select a scheduled match first.");
      return;
    }

    setLoadingCourt(courtId);
    setError(null);

    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId: selectedMatch, courtId })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to dispatch match");
      }

      setSelectedMatch("");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingCourt(null);
    }
  };

  return (
    <div className={styles.page}>
      <Link href="/app/dashboards/marshal" className={styles.backLink}>
        &larr; Back to Court Marshal Hub
      </Link>

      <header className={styles.header}>
        <h1 className={styles.title}>Court Dispatcher</h1>
        <p className={styles.subtitle}>Assign scheduled matches to available courts in real-time.</p>
      </header>

      {error && (
        <div className={styles.errorBanner} role="alert">
          {error}
        </div>
      )}

      <section className={styles.stepCard}>
        <h2 className={styles.stepHeading}>
          <span className={styles.stepBadge}>1</span>
          Select Match to Dispatch
        </h2>

        {scheduledMatches.length === 0 ? (
          <div className={styles.emptyMatches}>
            No scheduled matches available.
          </div>
        ) : (
          <select
            className={styles.select}
            value={selectedMatch}
            onChange={(e) => {
              setSelectedMatch(e.target.value);
              setError(null);
            }}
          >
            <option value="">-- Select a Scheduled Match --</option>
            {scheduledMatches.map((m: any) => (
              <option key={m.id} value={m.id}>
                {m.teamA?.franchiseName || m.placeholderA || 'TBD'} vs {m.teamB?.franchiseName || m.placeholderB || 'TBD'} (Stage: {m.stage})
              </option>
            ))}
          </select>
        )}
      </section>

      <div className={styles.sectionHeader}>
        <h2 className={styles.stepHeading}>
          <span className={styles.stepBadge}>2</span>
          Assign to Court
        </h2>
      </div>

      <div className={styles.courtGrid}>
        {courts.map((court: any) => {
          const activeMatch = court.matches[0];
          const isOccupied = !!activeMatch;

          return (
            <div
              key={court.id}
              className={`${styles.courtCard} ${isOccupied ? styles.courtCardOccupied : ''}`}
            >
              <div className={styles.courtHeader}>
                <div>
                  <h3 className={styles.courtName}>{court.name}</h3>
                  <span className={styles.courtType}>{court.courtType?.replace('_', ' ')}</span>
                </div>
                <span className={`${styles.statusPill} ${isOccupied ? styles.statusOccupied : styles.statusAvailable}`}>
                  <span className={`${styles.dot} ${isOccupied ? styles.dotOccupied : styles.dotAvailable}`} />
                  {isOccupied ? 'OCCUPIED' : 'AVAILABLE'}
                </span>
              </div>

              {isOccupied ? (
                <div className={styles.matchBox}>
                  <div className={styles.matchLabel}>Current Match</div>
                  <div className={styles.teamA}>{activeMatch.teamA?.franchiseName || activeMatch.placeholderA || 'TBD'}</div>
                  <div className={styles.vs}>VS</div>
                  <div className={styles.teamB}>{activeMatch.teamB?.franchiseName || activeMatch.placeholderB || 'TBD'}</div>
                  <span className={styles.matchStatusTag}>
                    STATUS: {activeMatch.status}
                  </span>
                </div>
              ) : (
                <div className={styles.dispatchZone}>
                  <button
                    onClick={() => handleDispatch(court.id)}
                    disabled={!selectedMatch || loadingCourt === court.id}
                    className={styles.dispatchBtn}
                  >
                    {loadingCourt === court.id ? 'Dispatching...' : 'Dispatch Here'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
