import { GAMES_METADATA } from "@brain-brawl/shared";
import { Check, Home, RotateCcw, Trophy, X } from "lucide-react";
import { motion } from "motion/react";
import { PrimaryButton, SecondaryButton } from "../components/ui/Buttons";
import { PlayerAvatar } from "../components/ui/PlayerComponents";
import { multiplayer } from "../multiplayer/colyseusClient";
import { useMatchStore } from "../stores/matchStore";
import { cn } from "../utils/cn";

export function ResultsPage() {
  const matchCompleted = useMatchStore((s) => s.matchCompleted);
  const mySessionId = useMatchStore((s) => s.mySessionId);
  const playersMap = useMatchStore((s) => s.players);

  if (!matchCompleted) {
    return null;
  }

  const me = matchCompleted.players.find((p) => p.sessionId === mySessionId);
  const opponent = matchCompleted.players.find((p) => p.sessionId !== mySessionId);
  const iWon = !matchCompleted.isDraw && matchCompleted.winnerSessionId === mySessionId;
  const isDraw = matchCompleted.isDraw;

  const myVote = mySessionId ? playersMap[mySessionId]?.rematchVote ?? "none" : "none";
  const oppVote = opponent ? playersMap[opponent.sessionId]?.rematchVote ?? "none" : "none";
  const oppConnected = opponent ? playersMap[opponent.sessionId]?.connected ?? false : false;

  const headline = isDraw
    ? "Dead Heat Draw!"
    : iWon
    ? matchCompleted.reason === "FORFEIT"
      ? "Victory by Forfeit!"
      : "Victory!"
    : "Defeat!";

  return (
    <div className="min-h-dvh bg-[#0B0B10] px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Hero Verdict */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-3xl border p-6 sm:p-8 text-center space-y-4",
            isDraw
              ? "border-blue-500/35 bg-gradient-to-b from-blue-500/15 to-[#12121B]"
              : iWon
              ? "border-emerald-500/40 bg-gradient-to-b from-emerald-500/16 to-[#12121B]"
              : "border-rose-500/30 bg-gradient-to-b from-rose-500/12 to-[#12121B]"
          )}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-amber-300">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {headline}
            </h1>
            <p className="mt-1 text-sm text-zinc-300">
              {isDraw
                ? "Equal scores and tie-breakers across all rounds."
                : matchCompleted.scoreDiff === 0
                ? "Won on faster cumulative response time tie-breaker!"
                : `Final margin: ${matchCompleted.scoreDiff} points`}
            </p>
          </div>

          {/* Score Comparison */}
          <div className="grid grid-cols-2 gap-3 pt-2 max-w-lg mx-auto">
            {[me, opponent].map((p, idx) => {
              if (!p) return null;
              const winner = matchCompleted.winnerSessionId === p.sessionId;
              return (
                <div
                  key={p.sessionId}
                  className={cn(
                    "rounded-2xl border p-4 text-center space-y-2",
                    winner
                      ? "border-amber-400/50 bg-amber-500/10"
                      : "border-white/10 bg-[#141420]"
                  )}
                >
                  <div className="flex justify-center">
                    <PlayerAvatar avatarId={p.avatarId} size="md" />
                  </div>
                  <div className="text-sm font-bold text-white truncate">
                    {p.nickname} {idx === 0 ? "(You)" : ""}
                  </div>
                  <div className="font-display text-3xl font-extrabold tabular-nums text-white">
                    {p.finalScore}
                  </div>
                  <div className="text-xs text-zinc-400">
                    {p.correctCount} correct • {p.incorrectCount} missed
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Detailed Player Stats */}
        <section className="grid gap-3 sm:grid-cols-2">
          {matchCompleted.players.map((p) => (
            <div
              key={p.sessionId}
              className="rounded-2xl border border-white/10 bg-[#12121B] p-4 space-y-2 text-sm"
            >
              <div className="font-display font-bold text-white">{p.nickname} Highlights</div>
              <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400">
                <div>
                  Best Streak: <strong className="text-zinc-100">{p.bestStreak}</strong>
                </div>
                <div>
                  Best Game:{" "}
                  <strong className="text-zinc-100">
                    {p.bestGameId ? GAMES_METADATA[p.bestGameId].shortTitle : "—"}
                  </strong>
                </div>
                <div>
                  Best Reflex:{" "}
                  <strong className="text-zinc-100">
                    {p.bestReactionMs ? `${p.bestReactionMs}ms` : "—"}
                  </strong>
                </div>
                <div>
                  Accuracy:{" "}
                  <strong className="text-zinc-100">
                    {matchCompleted.rounds.length > 0
                      ? `${Math.round((p.correctCount / matchCompleted.rounds.length) * 100)}%`
                      : "0%"}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Round-by-Round Breakdown */}
        <section className="rounded-3xl border border-white/10 bg-[#12121B] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-white">Round Breakdown</h2>
          <div className="space-y-2">
            {matchCompleted.rounds.map((r) => {
              const meta = GAMES_METADATA[r.gameId];
              const myRes = mySessionId ? r.resultsBySession[mySessionId] : undefined;
              const oppRes = opponent ? r.resultsBySession[opponent.sessionId] : undefined;
              return (
                <div
                  key={r.roundId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/8 bg-[#161622] px-3.5 py-2.5 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-zinc-500">R{r.roundIndex + 1}</span>
                    <span className="font-semibold text-white truncate">{meta.title}</span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-zinc-200">
                      You:{" "}
                      {myRes?.correct ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-rose-400" />
                      )}
                      +{myRes?.pointsEarned ?? 0}
                    </span>
                    {opponent && (
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        Opp:{" "}
                        {oppRes?.correct ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-rose-400" />
                        )}
                        +{oppRes?.pointsEarned ?? 0}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Rematch Controls */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 safe-bottom">
          {oppConnected ? (
            <PrimaryButton
              size="lg"
              disabled={myVote === "accepted"}
              onClick={() => multiplayer.requestRematch()}
              className="sm:flex-1"
            >
              <RotateCcw className="h-4 w-4" />
              {myVote === "accepted"
                ? oppVote === "accepted"
                  ? "Starting Rematch..."
                  : "Rematch Requested (Waiting...)"
                : oppVote === "accepted"
                ? "Accept Rematch!"
                : "Request Rematch"}
            </PrimaryButton>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#12121B] px-4 py-3 text-center text-sm text-zinc-400 sm:flex-1">
              Opponent left — rematch unavailable.
            </div>
          )}

          <SecondaryButton
            size="lg"
            onClick={() => void multiplayer.leaveRoom()}
            className="sm:min-w-[180px]"
          >
            <Home className="h-4 w-4" />
            Return Home
          </SecondaryButton>
        </section>
      </div>
    </div>
  );
}
