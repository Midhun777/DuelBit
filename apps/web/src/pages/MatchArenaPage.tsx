import {
  GAMES_METADATA,
  type AnswerValue,
  type GameId,
} from "@brain-brawl/shared";
import { AlertTriangle, Check, LogOut, Trophy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { lazy, Suspense, useState } from "react";
import { PrimaryButton, SecondaryButton } from "../components/ui/Buttons";
import {
  ConnectionIndicator,
  LoadingState,
  Modal,
} from "../components/ui/FeedbackOverlays";
import {
  GameTimer,
  ReactionPicker,
  ResultBanner,
  RoundIndicator,
  ScoreCard,
} from "../components/ui/GameArenaComponents";
import { useSynchronizedTimer } from "../hooks/useSynchronizedTimer";
import { multiplayer } from "../multiplayer/colyseusClient";
import { useMatchStore } from "../stores/matchStore";
import { soundFx } from "../utils/sound";

const NumberDetectiveView = lazy(() =>
  import("../games/number-detective/NumberDetectiveGame").then((m) => ({
    default: m.NumberDetectiveGame,
  }))
);
const MindTrapView = lazy(() =>
  import("../games/mind-trap/MindTrapGame").then((m) => ({
    default: m.MindTrapGame,
  }))
);
const PatternMasterView = lazy(() =>
  import("../games/pattern-master/PatternMasterGame").then((m) => ({
    default: m.PatternMasterGame,
  }))
);
const MemoryClashView = lazy(() =>
  import("../games/memory-clash/MemoryClashGame").then((m) => ({
    default: m.MemoryClashGame,
  }))
);
const MathPanicView = lazy(() =>
  import("../games/math-panic/MathPanicGame").then((m) => ({
    default: m.MathPanicGame,
  }))
);
const LogicDuelView = lazy(() =>
  import("../games/logic-duel/LogicDuelGame").then((m) => ({
    default: m.LogicDuelGame,
  }))
);
const ReflexRoyaleView = lazy(() =>
  import("../games/reflex-royale/ReflexRoyaleGame").then((m) => ({
    default: m.ReflexRoyaleGame,
  }))
);
const OddOneOutView = lazy(() =>
  import("../games/odd-one-out/OddOneOutGame").then((m) => ({
    default: m.OddOneOutGame,
  }))
);

export interface GameRendererProps {
  roundId: string;
  question: unknown;
  submitted: boolean;
  onSubmit: (answer: AnswerValue, extras?: { reactionMs?: number; falseStart?: boolean }) => void;
}

function renderGameComponent(
  gameId: GameId,
  props: GameRendererProps
) {
  switch (gameId) {
    case "number-detective":
      return <NumberDetectiveView {...props} />;
    case "mind-trap":
      return <MindTrapView {...props} />;
    case "pattern-master":
      return <PatternMasterView {...props} />;
    case "memory-clash":
      return <MemoryClashView {...props} />;
    case "math-panic":
      return <MathPanicView {...props} />;
    case "logic-duel":
      return <LogicDuelView {...props} />;
    case "reflex-royale":
      return <ReflexRoyaleView {...props} />;
    case "odd-one-out":
      return <OddOneOutView {...props} />;
  }
}

export function MatchArenaPage() {
  const phase = useMatchStore((s) => s.phase);
  const matchId = useMatchStore((s) => s.matchId) || "";
  const totalRounds = useMatchStore((s) => s.totalRounds);
  const currentRoundIndex = useMatchStore((s) => s.currentRoundIndex);
  const currentGameId = useMatchStore((s) => s.currentGameId);
  const phaseDeadlineMs = useMatchStore((s) => s.phaseDeadlineMs);
  const mySessionId = useMatchStore((s) => s.mySessionId);
  const playersMap = useMatchStore((s) => s.players);
  const roundPrepare = useMatchStore((s) => s.roundPrepare);
  const roundStarted = useMatchStore((s) => s.roundStarted);
  const roundCompleted = useMatchStore((s) => s.roundCompleted);
  const reactions = useMatchStore((s) => s.reactions);
  const localSubmittedRoundId = useMatchStore((s) => s.localSubmittedRoundId);
  const opponentGraceDeadlineMs = useMatchStore((s) => s.opponentGraceDeadlineMs);
  const matchCancelledReason = useMatchStore((s) => s.matchCancelledReason);

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  const players = Object.values(playersMap);
  const me = mySessionId ? playersMap[mySessionId] ?? null : null;
  const opponent = players.find((p) => p.sessionId !== mySessionId) ?? null;

  const countdownTimer = useSynchronizedTimer(phaseDeadlineMs);
  const graceTimer = useSynchronizedTimer(opponentGraceDeadlineMs || 0);

  const activeMeta = currentGameId ? GAMES_METADATA[currentGameId] : null;
  const isSubmitted = Boolean(
    roundStarted && (localSubmittedRoundId === roundStarted.roundId || me?.answeredCurrentRound)
  );

  const handleSubmit = (
    answer: AnswerValue,
    extras?: { reactionMs?: number; falseStart?: boolean }
  ) => {
    if (!roundStarted || isSubmitted) return;
    soundFx.tap();
    multiplayer.submitAnswer({
      matchId,
      roundId: roundStarted.roundId,
      answer,
      reactionMs: extras?.reactionMs,
      falseStart: extras?.falseStart,
    });
  };

  if (phase === "MATCH_CANCELLED") {
    return (
      <div className="min-h-dvh bg-[#0B0B10] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#12121B] p-6 text-center space-y-4">
          <AlertTriangle className="h-10 w-10 text-amber-400 mx-auto" />
          <h1 className="font-display text-xl font-bold text-white">Match Ended</h1>
          <p className="text-sm text-zinc-400">
            {matchCancelledReason || "The match was cancelled."}
          </p>
          <PrimaryButton className="w-full" onClick={() => void multiplayer.leaveRoom()}>
            Return Home
          </PrimaryButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#0B0B10] flex flex-col px-3 sm:px-6 py-3 sm:py-5">
      <div className="mx-auto w-full max-w-3xl flex-1 flex flex-col gap-3 sm:gap-4">
        {/* Top HUD */}
        <header className="flex items-center justify-between gap-2">
          <RoundIndicator
            currentRoundIndex={currentRoundIndex}
            totalRounds={totalRounds}
            title={activeMeta?.title}
          />
          <div className="flex items-center gap-2">
            <ConnectionIndicator />
            <ReactionPicker onSelect={(emoji) => multiplayer.sendReaction(emoji)} />
            <SecondaryButton
              size="sm"
              onClick={() => setLeaveModalOpen(true)}
              aria-label="Leave match"
              className="px-2.5"
            >
              <LogOut className="h-4 w-4" />
            </SecondaryButton>
          </div>
        </header>

        {/* Live Scoreboard */}
        <div className="grid grid-cols-2 gap-2.5">
          {me && (
            <ScoreCard
              nickname={me.nickname}
              avatarId={me.avatarId}
              score={me.score}
              streak={me.streak}
              isSelf
              answered={me.answeredCurrentRound}
              connected={me.connected}
            />
          )}
          {opponent && (
            <ScoreCard
              nickname={opponent.nickname}
              avatarId={opponent.avatarId}
              score={opponent.score}
              streak={opponent.streak}
              isSelf={false}
              answered={opponent.answeredCurrentRound}
              connected={opponent.connected}
            />
          )}
        </div>

        {/* Opponent Disconnect Banner */}
        {opponent && !opponent.connected && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-950/35 px-4 py-3 text-xs sm:text-sm text-amber-100">
            <div>
              <strong>{opponent.nickname}</strong> disconnected.{" "}
              {graceTimer.remainingSeconds > 0
                ? `Waiting ${graceTimer.remainingSeconds}s for reconnection...`
                : "Reconnection window expired."}
            </div>
            {graceTimer.remainingSeconds === 0 && (
              <PrimaryButton
                size="sm"
                onClick={() => multiplayer.forfeitDisconnectedOpponent()}
              >
                <Trophy className="h-4 w-4" />
                Claim Forfeit Win
              </PrimaryButton>
            )}
          </div>
        )}

        {/* Floating Reaction Toasts */}
        <div className="relative h-0 pointer-events-none">
          <div className="absolute right-0 top-1 z-30 flex flex-col items-end gap-1.5">
            <AnimatePresence>
              {reactions.map((r) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 12, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.9 }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#191928]/95 px-3 py-1.5 text-sm shadow-xl"
                >
                  <span className="text-lg">{r.emoji}</span>
                  <span className="text-xs font-semibold text-zinc-200">{r.nickname}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Active Round Timer */}
        {phase === "ROUND_ACTIVE" && roundStarted && activeMeta && (
          <GameTimer
            deadlineMs={roundStarted.deadlineMs}
            totalDurationMs={activeMeta.timeLimitMs}
          />
        )}

        {/* Main Arena Content */}
        <main className="flex-1 flex flex-col justify-center py-1">
          {phase === "COUNTDOWN" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl border border-violet-500/30 bg-[#12121D] p-8 sm:p-12 text-center space-y-4"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-violet-300">
                Match Starting
              </span>
              <div className="font-display text-7xl sm:text-8xl font-extrabold tabular-nums text-white">
                {Math.max(1, countdownTimer.remainingSeconds)}
              </div>
              <p className="text-sm text-zinc-400">5 rapid-fire brain rounds. Stay sharp.</p>
            </motion.div>
          )}

          {(phase === "ROUND_INITIALIZING" || phase === "NEXT_ROUND") && roundPrepare && (
            <motion.div
              key={roundPrepare.roundId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-white/10 bg-[#12121B] p-6 sm:p-10 text-center space-y-3"
            >
              <span className="inline-block rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
                Round {roundPrepare.roundIndex + 1} of {roundPrepare.totalRounds} •{" "}
                {roundPrepare.category}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                {roundPrepare.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-300 max-w-md mx-auto">
                {roundPrepare.instructions}
              </p>
              <div className="pt-2 font-mono text-xs text-zinc-400">
                Starting in {Math.max(1, countdownTimer.remainingSeconds)}s...
              </div>
            </motion.div>
          )}

          {(phase === "ROUND_ACTIVE" || phase === "ROUND_SETTLING") && roundStarted && (
            <Suspense fallback={<LoadingState message="Loading mini-game..." />}>
              {renderGameComponent(roundStarted.gameId, {
                roundId: roundStarted.roundId,
                question: roundStarted.question,
                submitted: isSubmitted,
                onSubmit: handleSubmit,
              })}
            </Suspense>
          )}

          {phase === "ROUND_RESULTS" && roundCompleted && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-white/10 bg-[#12121B] p-5 sm:p-6 space-y-5"
            >
              {(() => {
                const myResult = roundCompleted.playerResults.find(
                  (r) => r.sessionId === mySessionId
                );
                if (!myResult) return null;
                return (
                  <ResultBanner
                    correct={myResult.correct}
                    title={
                      myResult.correct
                        ? "Nailed it!"
                        : myResult.falseStart
                        ? "False Start!"
                        : "Missed!"
                    }
                    subtitle={roundCompleted.quip}
                    pointsEarned={myResult.totalPointsEarned}
                  />
                );
              })()}

              <div className="rounded-2xl border border-white/8 bg-[#0E0E16] p-4 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Correct Answer
                </div>
                <div className="font-display text-lg font-bold text-white">
                  {roundCompleted.correctAnswerDisplay}
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {roundCompleted.explanation}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {roundCompleted.playerResults.map((pr) => (
                  <div
                    key={pr.sessionId}
                    className="flex items-center justify-between rounded-2xl border border-white/8 bg-[#161623] px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <span>{pr.nickname}</span>
                        {pr.correct && <Check className="h-4 w-4 text-emerald-400" />}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {pr.submittedAnswerDisplay} •{" "}
                        {pr.reactionMs
                          ? `${pr.reactionMs}ms`
                          : `${(pr.elapsedMs / 1000).toFixed(2)}s`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-base font-bold text-violet-300 tabular-nums">
                        +{pr.totalPointsEarned}
                      </div>
                      {pr.speedBonus > 0 && (
                        <div className="text-[11px] text-zinc-400 tabular-nums">
                          +{pr.speedBonus} speed
                          {pr.streakBonus > 0 ? ` • +${pr.streakBonus} streak` : ""}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-center text-xs text-zinc-400 font-mono">
                Next round in {Math.max(1, countdownTimer.remainingSeconds)}s...
              </div>
            </motion.div>
          )}
        </main>
      </div>

      <Modal
        open={leaveModalOpen}
        onOpenChange={setLeaveModalOpen}
        title="Leave Live Match?"
        description="Leaving during an active match will forfeit the room to your opponent."
      >
        <div className="flex items-center justify-end gap-3">
          <SecondaryButton size="sm" onClick={() => setLeaveModalOpen(false)}>
            Stay in Match
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            onClick={() => {
              setLeaveModalOpen(false);
              void multiplayer.leaveRoom();
            }}
          >
            Leave Match
          </PrimaryButton>
        </div>
      </Modal>
    </div>
  );
}
