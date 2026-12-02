import { useEffect, useState } from "react";
import { useMatchStore } from "../stores/matchStore";

export function useSynchronizedTimer(deadlineMs: number, totalDurationMs?: number) {
  const serverTimeOffsetMs = useMatchStore((s) => s.serverTimeOffsetMs);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!deadlineMs || deadlineMs <= 0) return;
    let rafId = 0;
    let lastUpdate = 0;

    const tick = (ts: number) => {
      if (ts - lastUpdate >= 45) {
        lastUpdate = ts;
        setNowMs(Date.now());
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [deadlineMs]);

  if (!deadlineMs || deadlineMs <= 0) {
    return { remainingMs: 0, remainingSeconds: 0, progress: 0 };
  }

  const syncedNow = nowMs + serverTimeOffsetMs;
  const remainingMs = Math.max(0, deadlineMs - syncedNow);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const progress =
    totalDurationMs && totalDurationMs > 0
      ? Math.max(0, Math.min(1, remainingMs / totalDurationMs))
      : 0;

  return { remainingMs, remainingSeconds, progress };
}
