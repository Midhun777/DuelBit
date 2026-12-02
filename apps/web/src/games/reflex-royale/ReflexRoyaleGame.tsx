import type { ReflexRoyaleClientQuestion } from "@brain-brawl/shared";
import { Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { QuestionCard } from "../../components/ui/GameArenaComponents";
import type { GameRendererProps } from "../../pages/MatchArenaPage";
import { useMatchStore } from "../../stores/matchStore";
import { cn } from "../../utils/cn";
import { soundFx } from "../../utils/sound";

export function ReflexRoyaleGame({
  roundId,
  question,
  submitted,
  onSubmit,
}: GameRendererProps) {
  const q = question as ReflexRoyaleClientQuestion;
  const reflexSignalLocalPerfMs = useMatchStore((s) => s.reflexSignalLocalPerfMs);

  const [measuredMs, setMeasuredMs] = useState<number | null>(null);
  const [falseStart, setFalseStart] = useState(false);
  const [lastRoundId, setLastRoundId] = useState(roundId);
  if (lastRoundId !== roundId) {
    setLastRoundId(roundId);
    setMeasuredMs(null);
    setFalseStart(false);
  }

  const isGo = reflexSignalLocalPerfMs !== null;

  useEffect(() => {
    if (isGo && !submitted) {
      soundFx.go();
    }
  }, [isGo, submitted]);

  const handleTrigger = useCallback(() => {
    if (submitted) return;
    if (reflexSignalLocalPerfMs === null) {
      setFalseStart(true);
      soundFx.wrong();
      onSubmit(false, { falseStart: true });
      return;
    }

    const rx = Math.max(1, Math.round(performance.now() - reflexSignalLocalPerfMs));
    setMeasuredMs(rx);
    onSubmit(true, { reactionMs: rx, falseStart: false });
  }, [submitted, reflexSignalLocalPerfMs, onSubmit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handleTrigger();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleTrigger]);

  return (
    <QuestionCard
      category="Reaction Speed"
      title={q.difficulty.toUpperCase()}
      prompt="Tap the pad (or press Space) the instant it turns GREEN."
    >
      <button
        type="button"
        onPointerDown={handleTrigger}
        disabled={submitted}
        className={cn(
          "w-full min-h-[230px] sm:min-h-[260px] rounded-3xl border-2 flex flex-col items-center justify-center gap-3 p-6 transition-colors select-none cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
          falseStart
            ? "border-rose-400 bg-rose-600/30 text-rose-100"
            : submitted && measuredMs !== null
            ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
            : isGo
            ? "border-emerald-300 bg-emerald-500 text-zinc-950 shadow-[0_0_40px_rgba(16,185,129,0.45)]"
            : "border-amber-500/40 bg-[#1B1626] text-amber-200 hover:bg-[#221B30]"
        )}
      >
        <Zap className={cn("h-12 w-12", isGo && !submitted && "animate-bounce")} />
        <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
          {falseStart
            ? "FALSE START!"
            : submitted && measuredMs !== null
            ? `${measuredMs} ms`
            : isGo
            ? q.goPrompt
            : q.waitPrompt}
        </div>
        <p className="text-xs sm:text-sm opacity-85">
          {falseStart
            ? "You tapped before GREEN! Waiting for round end..."
            : submitted
            ? "Reaction recorded! Waiting for opponent..."
            : isGo
            ? "TAP NOW!"
            : "Do not tap yet..."}
        </p>
      </button>
    </QuestionCard>
  );
}
