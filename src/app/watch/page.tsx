import Link from "next/link";
import { prisma } from "@/lib/prisma";
import styles from "@/components/watch/watch.module.css";

export const dynamic = "force-dynamic";

export default async function WatchHome(props: { searchParams: Promise<{ tournamentId?: string }> }) {
  const searchParams = await props.searchParams;
  const tournamentId = searchParams.tournamentId;

  const whereClause: { tournamentId?: string } = {};
  if (tournamentId) whereClause.tournamentId = tournamentId;

  // Prefer active/scheduled matches, falling back to the latest match
  const match =
    (await prisma.match.findFirst({
      where: { ...whereClause, status: { in: ["IN_PROGRESS", "SCHEDULED"] } },
      orderBy: { createdAt: "desc" },
      include: { teamA: true, teamB: true },
    })) ??
    (await prisma.match.findFirst({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { teamA: true, teamB: true },
    }));

  return (
    <div className={styles.homeWrap}>
      <h1 className={styles.brand}>Tennis Suite</h1>
      <p className={styles.subtitle}>
        Select an action on your wrist.
      </p>

      <div className={styles.actionStack}>
        {match ? (
          <Link href={`/watch/score/${match.id}`} className={styles.pillLink}>
            <span>Score Match</span>
            <span className={styles.liveBadge}>LIVE</span>
          </Link>
        ) : (
          <div className={styles.disabledPill}>
            No Active Matches
          </div>
        )}

        <Link href="/watch/status" className={styles.pillLink}>
          Tournament Status
        </Link>
      </div>
    </div>
  );
}
