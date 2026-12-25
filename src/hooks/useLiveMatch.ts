import { useEffect, useRef, useState } from 'react';
import { TennisScoreState, createInitialScoreState } from '@/lib/engine/scoring';
import { safeParseScoreState } from '@/lib/schemas';

export interface LiveMatchData {
  matchId: string;
  scoreState: TennisScoreState;
  teamA: { id: string; name: string };
  teamB: { id: string; name: string };
  status: string;
}

/**
 * useLiveMatch — SSE-backed real-time match hook.
 *
 * Strategy:
 * 1. On mount, fetch the latest state via REST (/api/broadcast/latest) for
 *    instant hydration — no blank screen on load.
 * 2. Open an EventSource connection to /api/broadcast/sse.
 * 3. Apply incoming `score_update` events to replace state atomically.
 * 4. Reconnect automatically on disconnect (EventSource handles this natively).
 */
export function useLiveMatch(tournamentId?: string) {
  const [data, setData] = useState<LiveMatchData | null>(null);
  const [connected, setConnected] = useState(false);
  const [latencyMs, setLatencyMs] = useState(0);
  const lastEventTimeRef = useRef<number>(0); // initialised to 0; updated inside effects only
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    let cancelled = false;
    let es: EventSource | null = null;

    const normalizeTeam = (team: any, fallback: string) => ({
      id: team?.id || '',
      name: team?.name || team?.franchiseName || fallback,
    });

    const connect = (tid: string) => {
      if (cancelled || !tid) return;
      const qs = `?tournamentId=${encodeURIComponent(tid)}`;

      // Step 1: Hydrate immediately with REST
      fetch(`/api/broadcast/latest${qs}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (cancelled || !d?.success || !d.matchId) return;
          const parsed: TennisScoreState =
            safeParseScoreState(d.scoreState) ?? createInitialScoreState();

          setData({
            matchId: d.matchId,
            scoreState: parsed,
            teamA: normalizeTeam(d.teamA, 'Team A'),
            teamB: normalizeTeam(d.teamB, 'Team B'),
            status: d.status,
          });
        })
        .catch(() => {}); // Fail silently — SSE will correct state

      // Step 2: Open SSE connection
      es = new EventSource(`/api/broadcast/sse${qs}`);
      esRef.current = es;

      es.addEventListener('open', () => {
        if (!cancelled) setConnected(true);
      });

      es.addEventListener('score_update', (event: MessageEvent) => {
        const now = Date.now();
        if (lastEventTimeRef.current > 0) {
          setLatencyMs(now - lastEventTimeRef.current);
        }
        lastEventTimeRef.current = now;

        try {
          const payload = JSON.parse(event.data) as LiveMatchData;
          if (!cancelled) {
            setData({
              ...payload,
              teamA: normalizeTeam(payload.teamA, 'Team A'),
              teamB: normalizeTeam(payload.teamB, 'Team B'),
            });
          }
        } catch {}
      });

      es.addEventListener('error', () => {
        if (!cancelled) setConnected(false);
        // EventSource auto-reconnects — no manual logic needed
      });
    };

    if (tournamentId) {
      connect(tournamentId);
    } else {
      fetch('/api/tournaments/active')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const activeId = d?.tournament?.id;
          if (typeof activeId === 'string' && activeId.length > 0) {
            connect(activeId);
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (es) es.close();
      esRef.current = null;
      setConnected(false);
    };
  }, [tournamentId]);

  return { data, connected, latencyMs };
}
