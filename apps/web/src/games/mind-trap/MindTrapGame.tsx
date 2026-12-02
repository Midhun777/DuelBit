import type { MindTrapClientQuestion } from "@brain-brawl/shared";
import { useState } from "react";
import { AnswerOption, QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";

export function MindTrapGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as MindTrapClientQuestion;
  const [selected, setSelected] = useState<string | null>(null);
  const [lastRoundId, setLastRoundId] = useState(roundId);
  if (lastRoundId !== roundId) {
    setLastRoundId(roundId);
    setSelected(null);
  }

  const handleSelect = (colorId: string) => {
    if (submitted) return;
    setSelected(colorId);
    onSubmit(colorId);
  };

  return (
    <QuestionCard
      category="Cognitive Control"
      title={q.difficulty.toUpperCase()}
    >
      <div
        className={cn(
          "mb-4 rounded-2xl border px-3.5 py-2 text-center text-xs sm:text-sm font-bold uppercase tracking-wider",
          q.promptMode === "word"
            ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
            : "border-blue-400/35 bg-blue-500/12 text-blue-200"
        )}
      >
        {q.promptText}
      </div>

      <div className="my-4 sm:my-6 flex items-center justify-center rounded-2xl border border-white/10 bg-[#0A0A10] py-8 sm:py-10">
        <span
          className="font-display text-5xl sm:text-6xl font-extrabold tracking-wide select-none"
          style={{ color: q.inkColorHex }}
        >
          {q.displayedWord}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {q.options.map((opt, idx) => (
          <AnswerOption
            key={opt.id}
            label={String.fromCharCode(65 + idx)}
            selected={selected === opt.id}
            disabled={submitted}
            onClick={() => handleSelect(opt.id)}
          >
            <span className="font-display text-base sm:text-lg font-bold tracking-wide">
              {opt.label}
            </span>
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
