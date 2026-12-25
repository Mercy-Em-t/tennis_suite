import { WatchScoringPad } from "@/components/watch/WatchScoringPad";
import styles from "@/components/watch/watch.module.css";

export default async function WatchScorePage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  return (
    <div className={styles.scorePage}>
      <WatchScoringPad matchId={matchId} />
    </div>
  );
}
