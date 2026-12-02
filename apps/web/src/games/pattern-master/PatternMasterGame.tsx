import type { PatternMasterClientQuestion } from "@brain-brawl/shared";
import { useState } from "react";
import { VisualShapeCell } from "../../components/VisualShapeCell";
import { QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";

export function PatternMasterGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as PatternMasterClientQuestion;
  const [selected, setSelected] = useState<number | null>(null);
  const [lastRoundId, setLastRoundId] = useState(roundId);
  if (lastRoundId !== roundId) {
    setLastRoundId(roundId);
    setSelected(null);
  }

  const handleSelect = (idx: number) => {
    if (submitted) return;
    setSelected(idx);
    onSubmit(idx);
  };

  return (
    <QuestionCard
      category="Visual Intelligence"
      title={q.difficulty.toUpperCase()}
      prompt="Which tile completes the pattern?"
    >
      <div className="flex justify-center py-2">
        <div
          className={cn(
            "grid gap-2 sm:gap-2.5 rounded-2xl border border-white/10 bg-[#0B0B12] p-3 sm:p-4",
            q.gridSize === 2 ? "grid-cols-2" : "grid-cols-3"
          )}
        >
          {q.cells.map((cell, idx) => (
            <div
              key={idx}
              className={cn(
                "flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-xl border",
                cell === null
                  ? "border-violet-400/60 bg-violet-500/15 text-violet-300 font-display text-2xl font-extrabold animate-pulse"
                  : "border-white/10 bg-[#151522]"
              )}
            >
              {cell === null ? "?" : <VisualShapeCell cell={cell} compact />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2.5 pt-4">
        {q.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            disabled={submitted}
            onClick={() => handleSelect(idx)}
            aria-label={`Pattern option ${String.fromCharCode(65 + idx)}`}
            className={cn(
              "relative flex min-h-[76px] sm:min-h-[86px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 transition-all cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 active:scale-95 disabled:cursor-default",
              selected === idx
                ? "border-violet-400 bg-violet-500/20 ring-1 ring-violet-400"
                : "border-white/12 bg-[#181826] hover:bg-[#222234] hover:border-violet-400/50"
            )}
          >
            <VisualShapeCell cell={opt} compact />
            <span className="text-[10px] font-mono font-bold text-zinc-400">
              {String.fromCharCode(65 + idx)}
            </span>
          </button>
        ))}
      </div>

      {submitted && (
        <p className="mt-4 text-center text-xs font-medium text-zinc-400">
          Answer locked! Waiting for opponent...
        </p>
      )}
    </QuestionCard>
  );
}
