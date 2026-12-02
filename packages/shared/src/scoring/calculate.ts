import { SCORING_CONFIG } from "../constants/room.js";
import type { MatchPlayerSummary } from "../events/protocol.js";

export interface ScoreCalculationInput {
  correct: boolean;
  elapsedMs: number;
  timeLimitMs: number;
  previousStreak: number;
  isReflex?: boolean;
  falseStart?: boolean;
  reactionMs?: number;
  isReflexWinner?: boolean;
}

export interface ScoreCalculationOutput {
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  totalPointsEarned: number;
  newStreak: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Authoritative round score formula:
 * - Standard games: 100 base + up to 50 speed bonus + 25 streak bonus (>=3 streak).
 * - Reflex Royale: 100 base + reaction speed bonus (scaled 150ms..1000ms) + 25 fastest-player bonus + streak bonus.
 * - Wrong / timeout / false start: 0 points, streak resets to 0.
 */
export function calculateRoundScore(input: ScoreCalculationInput): ScoreCalculationOutput {
  if (!input.correct || input.falseStart) {
    return {
      basePoints: 0,
      speedBonus: 0,
      streakBonus: 0,
      totalPointsEarned: 0,
      newStreak: 0,
    };
  }

  const newStreak = input.previousStreak + 1;
  const basePoints = SCORING_CONFIG.basePoints;
  const streakBonus = newStreak >= SCORING_CONFIG.streakThreshold ? SCORING_CONFIG.streakBonus : 0;

  let speedBonus = 0;
  if (input.isReflex) {
    const rx = clampNumber(input.reactionMs ?? 1_000, 150, 1_000);
    const ratio = 1 - (rx - 150) / 850;
    speedBonus = clampNumber(Math.round(SCORING_CONFIG.maxSpeedBonus * ratio), 0, SCORING_CONFIG.maxSpeedBonus);
    if (input.isReflexWinner) {
      speedBonus = clampNumber(speedBonus + SCORING_CONFIG.reflexWinBonus, 0, SCORING_CONFIG.maxSpeedBonus + SCORING_CONFIG.reflexWinBonus);
    }
  } else {
    const safeLimit = Math.max(1, input.timeLimitMs);
    const safeElapsed = clampNumber(input.elapsedMs, 0, safeLimit);
    speedBonus = clampNumber(
      Math.round(SCORING_CONFIG.maxSpeedBonus * (1 - safeElapsed / safeLimit)),
      0,
      SCORING_CONFIG.maxSpeedBonus
    );
  }

  const totalPointsEarned = Math.max(0, basePoints + speedBonus + streakBonus);

  return {
    basePoints,
    speedBonus,
    streakBonus,
    totalPointsEarned,
    newStreak,
  };
}

export interface TieBreakResult {
  winnerSessionId: string | null;
  isDraw: boolean;
  scoreDiff: number;
}

/**
 * Deterministic tie-breaking:
 * 1. Higher finalScore
 * 2. Higher correctCount
 * 3. Lower totalResponseMs
 * 4. Exact tie -> Draw
 */
export function determineMatchWinner(players: MatchPlayerSummary[]): TieBreakResult {
  if (players.length === 0) {
    return { winnerSessionId: null, isDraw: true, scoreDiff: 0 };
  }
  if (players.length === 1) {
    const only = players[0]!;
    return { winnerSessionId: only.sessionId, isDraw: false, scoreDiff: only.finalScore };
  }

  const [a, b] = [players[0]!, players[1]!];
  const scoreDiff = Math.abs(a.finalScore - b.finalScore);

  if (a.finalScore !== b.finalScore) {
    return {
      winnerSessionId: a.finalScore > b.finalScore ? a.sessionId : b.sessionId,
      isDraw: false,
      scoreDiff,
    };
  }

  if (a.correctCount !== b.correctCount) {
    return {
      winnerSessionId: a.correctCount > b.correctCount ? a.sessionId : b.sessionId,
      isDraw: false,
      scoreDiff: 0,
    };
  }

  if (a.totalResponseMs !== b.totalResponseMs) {
    return {
      winnerSessionId: a.totalResponseMs < b.totalResponseMs ? a.sessionId : b.sessionId,
      isDraw: false,
      scoreDiff: 0,
    };
  }

  return { winnerSessionId: null, isDraw: true, scoreDiff: 0 };
}
