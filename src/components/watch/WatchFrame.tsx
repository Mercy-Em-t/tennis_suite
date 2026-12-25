import React from "react";
import styles from "./watch.module.css";

export function WatchFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.viewport}>
      <div className={styles.bezelWrap}>
        {/* Watch Bezel Simulation */}
        <div className={styles.bezel} data-testid="watch-bezel">
          {/* Active Screen Area - 390x390 */}
          <div className={styles.screen}>
            {/* Safe Area */}
            <div className={styles.safeArea}>
              {children}
            </div>
          </div>
        </div>
        <div className={styles.crown} aria-hidden="true" />
      </div>
    </div>
  );
}
