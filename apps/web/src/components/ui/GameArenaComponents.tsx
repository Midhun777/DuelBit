import { REACTION_EMOJIS, type ReactionEmoji } from "@brain-brawl/shared";
import { Check, Clock, Flame, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { useSynchronizedTimer } from "../../hooks/useSynchronizedTimer";
import { cn } from "../../utils/cn";
import { PlayerAvatar } from "./PlayerComponents";

export function GameTimer({
  deadlineMs,
  totalDurationMs,
}: {
  deadlineMs: number;
  totalDurationMs: number;
}) {
  const { remainingMs, remainingSeconds, progress } = useSynchronizedTimer(
    deadlineMs,
    totalDurationMs
  );
  const urgent = remainingMs > 0 && remainingMs <= 4000;

  return (
    <div className="w-full space-y-1.5" aria-label={`${remainingSeconds} seconds remaining`}>
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="inline-flex items-center gap-1.5 text-zinc-400">
          <Clock className="h-3.5 w-3.5" />
          Time remaining
        </span>
        <span
          className={cn(
            "font-mono text-sm font-bold tabular-nums",
            urgent ? "text-rose-400" : "text-zinc-100"
          )}
        >
          {remainingSeconds}s
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-75 ease-linear",
            urgent
              ? "bg-gradient-to-r from-rose-500 to-amber-500"
              : "bg-gradient-to-r from-violet-500 to-blue-500"
          )}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function RoundIndicator({
  currentRoundIndex,
  totalRounds,
  title,
}: {
  currentRoundIndex: number;
  totalRounds: number;
  title?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex items-center gap-1" aria-label={`Round ${currentRoundIndex + 1} of ${totalRounds}`}>
        {Array.from({ length: totalRounds }).map((_, idx) => (
          <span
            key={idx}
            className={cn(
              "h-2 rounded-full transition-all",
              idx === currentRoundIndex
                ? "w-6 bg-violet-400"
                : idx < currentRoundIndex
                ? "w-2 bg-emerald-400/70"
                : "w-2 bg-white/15"
            )}
          />
        ))}
      </div>
      <span className="text-xs font-semibold text-zinc-300 tabular-nums">
        R{currentRoundIndex + 1}/{totalRounds}
      </span>
      {title && (
        <span className="hidden sm:inline-block text-xs text-zinc-400 truncate max-w-[160px]">
          • {title}
        </span>
      )}
    </div>
  );
}

export function ProgressIndicator({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      {label && <div className="text-xs text-zinc-400">{label}</div>}
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-violet-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ScoreCard({
  nickname,
  avatarId,
  score,
  streak,
  isSelf,
  answered,
  connected,
}: {
  nickname: string;
  avatarId: string;
  score: number;
  streak: number;
  isSelf: boolean;
  answered: boolean;
  connected: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors min-w-0",
        isSelf
          ? "border-violet-500/35 bg-[#151424]"
          : "border-white/10 bg-[#12121B]",
        !connected && "border-amber-500/40 opacity-75"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <PlayerAvatar avatarId={avatarId} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="truncate text-xs sm:text-sm font-semibold text-zinc-100">
              {nickname}
            </span>
            {answered && (
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 shrink-0"
                title="Answered"
              >
                <Check className="h-2.5 w-2.5" />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>{isSelf ? "You" : "Opponent"}</span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold">
                <Flame className="h-3 w-3" /> {streak}
              </span>
            )}
          </div>
        </div>
      </div>

      <motion.div
        key={score}
        initial={{ scale: 1.15, color: "#A78BFA" }}
        animate={{ scale: 1, color: "#FFFFFF" }}
        transition={{ duration: 0.25 }}
        className="font-display text-lg sm:text-xl font-extrabold tabular-nums shrink-0"
      >
        {score}
      </motion.div>
    </div>
  );
}

export function QuestionCard({
  category,
  title,
  prompt,
  children,
}: {
  category?: string;
  title?: string;
  prompt?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#12121B] p-4 sm:p-6 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]">
      {(category || title) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {category && (
            <span className="rounded-full bg-violet-500/15 border border-violet-500/25 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              {category}
            </span>
          )}
          {title && <span className="text-xs font-medium text-zinc-400">{title}</span>}
        </div>
      )}
      {prompt && (
        <p className="text-sm sm:text-base font-medium text-zinc-200 mb-4">{prompt}</p>
      )}
      {children}
    </div>
  );
}

export function AnswerOption({
  label,
  selected,
  disabled,
  state = "idle",
  onClick,
  children,
  className,
}: {
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  state?: "idle" | "selected" | "correct" | "wrong";
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-left font-semibold transition-all duration-150 cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
        "active:scale-[0.98] disabled:cursor-default",
        state === "idle" &&
          !selected &&
          "border-white/12 bg-[#181826] hover:bg-[#212134] hover:border-violet-400/50 text-zinc-100",
        (selected || state === "selected") &&
          "border-violet-400 bg-violet-500/20 text-white shadow-[0_0_0_1px_rgba(167,139,250,0.4)]",
        state === "correct" &&
          "border-emerald-400/60 bg-emerald-500/18 text-emerald-200",
        state === "wrong" &&
          "border-rose-400/60 bg-rose-500/18 text-rose-200",
        className
      )}
    >
      {label && (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/8 text-xs font-mono font-bold text-zinc-300">
          {label}
        </span>
      )}
      <span className="flex-1 text-center sm:text-left">{children}</span>
    </button>
  );
}

export function ResultBanner({
  correct,
  title,
  subtitle,
  pointsEarned,
}: {
  correct: boolean;
  title: string;
  subtitle?: string;
  pointsEarned: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border p-4",
        correct
          ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-100"
          : "border-rose-500/35 bg-rose-500/12 text-rose-100"
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            correct ? "bg-emerald-500/25 text-emerald-300" : "bg-rose-500/25 text-rose-300"
          )}
        >
          {correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
        </div>
        <div className="min-w-0">
          <div className="font-display text-base font-bold">{title}</div>
          {subtitle && <div className="text-xs opacity-85 truncate">{subtitle}</div>}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-display text-xl font-extrabold tabular-nums">
          +{pointsEarned}
        </div>
        <div className="text-[11px] opacity-80">pts</div>
      </div>
    </motion.div>
  );
}

export function ReactionPicker({
  onSelect,
}: {
  onSelect: (emoji: ReactionEmoji) => void;
}) {
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [open, setOpen] = useState(false);

  const handlePick = (emoji: ReactionEmoji) => {
    const now = Date.now();
    if (now < cooldownUntil) return;
    setCooldownUntil(now + 1_500);
    onSelect(emoji);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Send reaction"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#171724] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-[#222234] cursor-pointer"
      >
        <Sparkles className="h-3.5 w-3.5 text-violet-400" />
        React
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className="absolute right-0 bottom-12 z-30 flex items-center gap-1 rounded-2xl border border-white/14 bg-[#161623] p-1.5 shadow-2xl"
          >
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handlePick(emoji)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-xl hover:bg-white/10 active:scale-90 transition-transform cursor-pointer"
                aria-label={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
