import type { MathPanicClientQuestion } from "@brain-brawl/shared";
import { Delete, CornerDownLeft } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { cn } from "../../utils/cn";
import { soundFx } from "../../utils/sound";

export function MathPanicGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as MathPanicClientQuestion;
  const [input, setInput] = useState("");
  const [lastRoundId, setLastRoundId] = useState(roundId);
  if (lastRoundId !== roundId) {
    setLastRoundId(roundId);
    setInput("");
  }

  const appendDigit = useCallback(
    (d: string) => {
      if (submitted) return;
      soundFx.tap();
      setInput((prev) => (prev.length >= 6 ? prev : prev === "0" ? d : prev + d));
    },
    [submitted]
  );

  const backspace = useCallback(() => {
    if (submitted) return;
    setInput((prev) => prev.slice(0, -1));
  }, [submitted]);

  const submitValue = useCallback(() => {
    if (submitted || !input.length) return;
    onSubmit(Number(input));
  }, [submitted, input, onSubmit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitted) return;
      if (e.key >= "0" && e.key <= "9") {
        appendDigit(e.key);
      } else if (e.key === "Backspace") {
        backspace();
      } else if (e.key === "Enter") {
        e.preventDefault();
        submitValue();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitted, appendDigit, backspace, submitValue]);

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <QuestionCard
      category="Mental Arithmetic"
      title={q.difficulty.toUpperCase()}
      prompt="Solve quickly and press Enter or Submit"
    >
      <div className="my-2 rounded-2xl border border-white/10 bg-[#0B0B12] py-5 px-4 text-center space-y-2">
        <div className="font-mono text-3xl sm:text-5xl font-bold text-white tracking-tight tabular-nums">
          {q.expression}
        </div>
        <div
          className={cn(
            "mx-auto flex h-12 max-w-[200px] items-center justify-center rounded-xl border font-mono text-2xl font-bold tabular-nums",
            submitted
              ? "border-violet-400/50 bg-violet-500/15 text-violet-200"
              : "border-white/14 bg-[#141420] text-amber-300"
          )}
          aria-live="polite"
        >
          {input || "—"}
        </div>
      </div>

      {/* Touch-friendly numpad */}
      <div className="mx-auto max-w-[300px] grid grid-cols-3 gap-2 pt-3">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            disabled={submitted}
            onClick={() => appendDigit(k)}
            className="min-h-[48px] rounded-xl border border-white/12 bg-[#181826] hover:bg-[#232336] font-mono text-lg font-bold text-white active:scale-95 transition-transform cursor-pointer disabled:opacity-45"
          >
            {k}
          </button>
        ))}

        <button
          type="button"
          disabled={submitted || !input.length}
          onClick={backspace}
          aria-label="Backspace"
          className="min-h-[48px] rounded-xl border border-white/12 bg-[#181826] hover:bg-[#232336] flex items-center justify-center text-zinc-300 active:scale-95 cursor-pointer disabled:opacity-40"
        >
          <Delete className="h-5 w-5" />
        </button>

        <button
          type="button"
          disabled={submitted}
          onClick={() => appendDigit("0")}
          className="min-h-[48px] rounded-xl border border-white/12 bg-[#181826] hover:bg-[#232336] font-mono text-lg font-bold text-white active:scale-95 cursor-pointer disabled:opacity-45"
        >
          0
        </button>

        <button
          type="button"
          disabled={submitted || !input.length}
          onClick={submitValue}
          aria-label="Submit answer"
          className="min-h-[48px] rounded-xl border border-violet-400/40 bg-violet-600 hover:bg-violet-500 flex items-center justify-center gap-1 text-sm font-bold text-white active:scale-95 cursor-pointer disabled:opacity-40"
        >
          <CornerDownLeft className="h-4 w-4" />
          GO
        </button>
      </div>

      {submitted && (
        <p className="mt-4 text-center text-xs font-medium text-zinc-400">
          Answer locked! Waiting for opponent...
        </p>
      )}
    </QuestionCard>
  );
}
