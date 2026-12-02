import type { NumberDetectiveClientQuestion } from "@brain-brawl/shared";
import { useState } from "react";
import { AnswerOption, QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";

export function NumberDetectiveGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as NumberDetectiveClientQuestion;
  const [selected, setSelected] = useState<number | null>(null);
  const [lastRoundId, setLastRoundId] = useState(roundId);
  if (lastRoundId !== roundId) {
    setLastRoundId(roundId);
    setSelected(null);
  }

  const handleSelect = (opt: number) => {
    if (submitted) return;
    setSelected(opt);
    onSubmit(opt);
  };

  return (
    <QuestionCard
      category="Numerical Reasoning"
      title={q.difficulty.toUpperCase()}
      prompt="What number replaces the question mark?"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-4 sm:py-6">
        {q.sequence.map((val, idx) => (
          <div
            key={idx}
            className={cn(
              "flex h-14 min-w-[54px] sm:h-16 sm:min-w-[68px] items-center justify-center rounded-2xl border px-3 font-mono text-xl sm:text-2xl font-bold tabular-nums",
              val === null
                ? "border-violet-400/60 bg-violet-500/15 text-violet-300 animate-pulse"
                : "border-white/10 bg-[#0D0D14] text-white"
            )}
          >
            {val === null ? "?" : val}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2">
        {q.options.map((opt, idx) => (
          <AnswerOption
            key={opt}
            label={String.fromCharCode(65 + idx)}
            selected={selected === opt}
            disabled={submitted}
            onClick={() => handleSelect(opt)}
          >
            <span className="font-mono text-lg sm:text-xl font-bold tabular-nums">{opt}</span>
          </AnswerOption>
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
