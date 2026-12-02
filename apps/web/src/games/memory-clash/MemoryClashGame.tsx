import type { MemoryClashClientQuestion } from "@brain-brawl/shared";
import { useCallback, useEffect, useState } from "react";
import { QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";
import { soundFx } from "../../utils/sound";

export function MemoryClashGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as MemoryClashClientQuestion;
  const totalTiles = q.gridSize * q.gridSize;

  const [litTile, setLitTile] = useState<number | null>(null);
  const [playbackDone, setPlaybackDone] = useState(false);
  const [tapped, setTapped] = useState<number[]>([]);
  const [activeFlash, setActiveFlash] = useState<number | null>(null);

  useEffect(() => {
    setLitTile(null);
    setPlaybackDone(false);
    setTapped([]);
    setActiveFlash(null);

    const timers: ReturnType<typeof setTimeout>[] = [];
    const stride = q.stepDurationMs + q.gapDurationMs;

    // Slight 250ms initial pause before starting sequence
    const initialOffset = 250;
    q.sequence.forEach((tileIdx, stepIdx) => {
      const onAt = initialOffset + stepIdx * stride;
      const offAt = onAt + q.stepDurationMs;

      timers.push(
        setTimeout(() => {
          setLitTile(tileIdx);
          soundFx.tick();
        }, onAt)
      );

      timers.push(
        setTimeout(() => {
          setLitTile(null);
        }, offAt)
      );
    });

    timers.push(
      setTimeout(() => {
        setLitTile(null);
        setPlaybackDone(true);
      }, initialOffset + q.sequence.length * stride)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [roundId, q]);

  const handleTileTap = useCallback(
    (idx: number) => {
      if (!playbackDone || submitted) return;
      if (tapped.length >= q.sequence.length) return;

      soundFx.tap();
      setActiveFlash(idx);
      setTimeout(() => setActiveFlash((cur) => (cur === idx ? null : cur)), 180);

      const next = [...tapped, idx];
      setTapped(next);

      if (next.length === q.sequence.length) {
        onSubmit(next);
      }
    },
    [playbackDone, submitted, tapped, q.sequence.length, onSubmit]
  );

  // Keyboard 1-9 support on 3x3 grids
  useEffect(() => {
    if (!playbackDone || submitted || q.gridSize !== 3) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "9") {
        handleTileTap(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playbackDone, submitted, q.gridSize, handleTileTap]);

  return (
    <QuestionCard
      category="Working Memory"
      title={q.difficulty.toUpperCase()}
    >
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0D0D15] px-4 py-2.5 text-xs sm:text-sm">
        <span className={cn("font-bold", playbackDone ? "text-emerald-300" : "text-amber-300")}>
          {submitted
            ? "Sequence submitted!"
            : playbackDone
            ? "YOUR TURN — Tap tiles in order"
            : "WATCH CAREFULLY..."}
        </span>
        <span className="font-mono font-bold text-zinc-300 tabular-nums">
          {tapped.length}/{q.sequence.length}
        </span>
      </div>

      <div className="flex justify-center py-2">
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3 w-full",
            q.gridSize === 3 ? "grid-cols-3 max-w-[290px]" : "grid-cols-4 max-w-[330px]"
          )}
        >
          {Array.from({ length: totalTiles }).map((_, idx) => {
            const isLit = litTile === idx || activeFlash === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={!playbackDone || submitted}
                onClick={() => handleTileTap(idx)}
                aria-label={`Memory tile ${idx + 1}`}
                className={cn(
                  "aspect-square min-h-[58px] rounded-2xl border transition-all duration-100 select-none",
                  "flex items-center justify-center font-mono text-xs font-bold",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400",
                  playbackDone && !submitted ? "cursor-pointer active:scale-95" : "cursor-default",
                  isLit
                    ? "border-pink-300 bg-gradient-to-br from-pink-500 to-violet-500 text-white shadow-[0_0_24px_rgba(236,72,153,0.6)] scale-[1.03]"
                    : "border-white/12 bg-[#181826] text-zinc-600 hover:border-white/25"
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {submitted && (
        <p className="mt-4 text-center text-xs font-medium text-zinc-400">
          Answer locked! Waiting for opponent...
        </p>
      )}
    </QuestionCard>
  );
}
