"use client";

import { useState, use } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Layers } from "lucide-react";
import styles from "./director.module.css";

export default function DirectorDashboard({ params }: { params: Promise<{ tournamentId: string }> }) {
  const { tournamentId } = use(params);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);

  const generateBracket = async () => {
    setLoading(true);
    setError(null);
    setSuccessData(null);

    try {
      const res = await fetch(`/api/tournaments/${tournamentId}/generate-bracket`, {
        method: "POST"
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate bracket");
      }

      setSuccessData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/app/dashboards/delegate/crisis" className={styles.backLink}>
          &larr; Back to Command Center
        </Link>

        <header className={styles.header}>
          <h1 className={styles.title}>Tournament Director</h1>
          <p className={styles.subtitle}>
            Standings & Progression Engine Control Panel
          </p>
          <span className={styles.idBadge}>ID: {tournamentId}</span>
        </header>

        <div className={styles.card}>
          <div className={styles.iconCircle}>
            <Layers size={32} />
          </div>
          <h2 className={styles.cardTitle}>Generate Knockout Phase</h2>
          <p className={styles.cardDesc}>
            This engine will evaluate all completed pool matches, tally the leaderboard (Wins, Set Diff, Game Diff), and programmatically spawn the next bracket matches.
          </p>

          <button
            onClick={generateBracket}
            disabled={loading}
            className={styles.primaryBtn}
          >
            {loading ? (
              <>
                <span className={styles.spinner} />
                Running Pipeline...
              </>
            ) : (
              "Execute Progression Engine"
            )}
          </button>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={styles.errorBox}
                role="alert"
              >
                <div className={styles.errorTitle}>Pipeline Failed</div>
                <div className={styles.errorText}>{error}</div>
              </motion.div>
            )}

            {successData && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={styles.successBox}
              >
                <div className={styles.successTitle}>Pipeline Executed Successfully!</div>
                <div className={styles.successText}>{successData.message}</div>
                <pre className={styles.preBox}>
                  {JSON.stringify(successData.matches, null, 2)}
                </pre>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
