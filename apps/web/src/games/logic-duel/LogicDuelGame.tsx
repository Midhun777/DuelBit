import type { LogicDuelClientQuestion } from "@brain-brawl/shared";
import { useState } from "react";
import { AnswerOption, QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";

export function LogicDuelGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as LogicDuelClientQuestion;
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
      category="Deductive Reasoning"
      title={q.difficulty.toUpperCase()}
    >
      <div className="mb-5 rounded-2xl border border-white/10 bg-[#0D0D14] p-4 sm:p-5">
        <p className="text-base sm:text-lg font-medium leading-relaxed text-zinc-100">
          {q.prompt}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {q.options.map((opt, idx) => (
          <AnswerOption
            key={idx}
            label={String.fromCharCode(65 + idx)}
            selected={selected === idx}
            disabled={submitted}
            onClick={() => handleSelect(idx)}
          >
            <span className="text-sm sm:text-base">{opt}</span>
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
