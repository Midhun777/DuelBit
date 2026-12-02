import type { OddOneOutClientQuestion } from "@brain-brawl/shared";
import { useState } from "react";
import { VisualShapeCell } from "../../components/VisualShapeCell";
import { QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";

export function OddOneOutGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as OddOneOutClientQuestion;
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
      category="Visual Observation"
      title={q.difficulty.toUpperCase()}
      prompt="Tap the single tile that differs from all the others"
    >
      <div
        className={cn(
          "mx-auto grid gap-2.5 sm:gap-3 py-2",
          q.columns === 2
            ? "grid-cols-2 max-w-[260px]"
            : q.columns === 3
            ? "grid-cols-3 max-w-[330px]"
            : "grid-cols-4 max-w-[400px]"
        )}
      >
        {q.items.map((item, idx) => (
          <button
            key={idx}
            type="button"
            disabled={submitted}
            onClick={() => handleSelect(idx)}
            aria-label={`Tile ${idx + 1}`}
            className={cn(
              "relative aspect-square min-h-[68px] flex items-center justify-center rounded-2xl border p-2 transition-all cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 active:scale-95 disabled:cursor-default",
              selected === idx
                ? "border-violet-400 bg-violet-500/20 ring-1 ring-violet-400"
                : "border-white/12 bg-[#161622] hover:bg-[#202032] hover:border-violet-400/50"
            )}
          >
            <VisualShapeCell cell={item} compact={q.columns === 4} />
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
