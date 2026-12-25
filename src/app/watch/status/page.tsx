import Link from "next/link";
import { prisma } from "@/lib/prisma";
import styles from "@/components/watch/watch.module.css";

export const dynamic = "force-dynamic";

export default async function WatchStatusPage() {
  const [activeCount, incidentCount] = await Promise.all([
    prisma.match.count({ where: { status: "IN_PROGRESS" } }),
    prisma.match.count({ where: { status: "REQUIRES_INTERVENTION" } }),
  ]);

  const hasIncidents = incidentCount > 0;

  return (
    <div className={styles.statusWrap}>
      <div className={hasIncidents ? styles.statusIconWarn : styles.statusIconOk}>
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={hasIncidents ? "#f59e0b" : "#22c55e"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {hasIncidents ? (
            <>
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </>
          ) : (
            <>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </>
          )}
        </svg>
      </div>

      <h2 className={styles.statusTitle}>{hasIncidents ? "Attention Needed" : "All Systems Go"}</h2>
      <p className={styles.statusDesc}>
        {activeCount} {activeCount === 1 ? "match" : "matches"} active<br />
        {hasIncidents
          ? `${incidentCount} incident${incidentCount === 1 ? "" : "s"} flagged`
          : "No incidents reported"}
      </p>

      <Link href="/watch" className={styles.backPill}>
        Back
      </Link>
    </div>
  );
}
