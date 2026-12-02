import { describe, expect, it } from "vitest";
import {
  NicknameSchema,
  RoomCodeSchema,
  SubmitAnswerSchema,
  calculateRoundScore,
  canTransitionPhase,
  determineMatchWinner,
  isValidRoomCodeFormat,
  normalizeRoomCode,
} from "../index.js";

describe("Shared Scoring & Tie-Breakers", () => {
  it("calculates base + speed + streak bonuses accurately and clamps inputs", () => {
    const fast = calculateRoundScore({
      correct: true,
      elapsedMs: 0,
      timeLimitMs: 10_000,
      previousStreak: 0,
    });
    expect(fast).toEqual({
      basePoints: 100,
      speedBonus: 50,
      streakBonus: 0,
      totalPointsEarned: 150,
      newStreak: 1,
    });

    const streak3 = calculateRoundScore({
      correct: true,
      elapsedMs: 5_000,
      timeLimitMs: 10_000,
      previousStreak: 2,
    });
    expect(streak3.basePoints).toBe(100);
    expect(streak3.speedBonus).toBe(25);
    expect(streak3.streakBonus).toBe(25);
    expect(streak3.totalPointsEarned).toBe(150);
    expect(streak3.newStreak).toBe(3);

    const wrong = calculateRoundScore({
      correct: false,
      elapsedMs: 1_000,
      timeLimitMs: 10_000,
      previousStreak: 4,
    });
    expect(wrong.totalPointsEarned).toBe(0);
    expect(wrong.newStreak).toBe(0);

    const falseStart = calculateRoundScore({
      correct: true,
      falseStart: true,
      elapsedMs: 100,
      timeLimitMs: 10_000,
      previousStreak: 2,
      isReflex: true,
    });
    expect(falseStart.totalPointsEarned).toBe(0);
    expect(falseStart.newStreak).toBe(0);
  });

  it("breaks ties by score, then correctCount, then response time, else draw", () => {
    const base = {
      avatarId: "volt-fox",
      incorrectCount: 1,
      bestStreak: 2,
      bestReactionMs: null,
      bestGameId: null,
    };

    // Winner by score
    expect(
      determineMatchWinner([
        { ...base, sessionId: "a", nickname: "A", finalScore: 500, correctCount: 4, totalResponseMs: 9000 },
        { ...base, sessionId: "b", nickname: "B", finalScore: 450, correctCount: 4, totalResponseMs: 5000 },
      ])
    ).toEqual({ winnerSessionId: "a", isDraw: false, scoreDiff: 50 });

    // Tie on score -> correctCount wins
    expect(
      determineMatchWinner([
        { ...base, sessionId: "a", nickname: "A", finalScore: 400, correctCount: 4, totalResponseMs: 12000 },
        { ...base, sessionId: "b", nickname: "B", finalScore: 400, correctCount: 3, totalResponseMs: 5000 },
      ]).winnerSessionId
    ).toBe("a");

    // Tie on score & correctCount -> lower responseMs wins
    expect(
      determineMatchWinner([
        { ...base, sessionId: "a", nickname: "A", finalScore: 400, correctCount: 4, totalResponseMs: 8500 },
        { ...base, sessionId: "b", nickname: "B", finalScore: 400, correctCount: 4, totalResponseMs: 7200 },
      ]).winnerSessionId
    ).toBe("b");

    // Exact draw
    expect(
      determineMatchWinner([
        { ...base, sessionId: "a", nickname: "A", finalScore: 400, correctCount: 4, totalResponseMs: 8000 },
        { ...base, sessionId: "b", nickname: "B", finalScore: 400, correctCount: 4, totalResponseMs: 8000 },
      ])
    ).toEqual({ winnerSessionId: null, isDraw: true, scoreDiff: 0 });
  });
});

describe("FSM Transitions & Validation", () => {
  it("enforces valid FSM transitions", () => {
    expect(canTransitionPhase("WAITING_FOR_PLAYERS", "WAITING_FOR_READY")).toBe(true);
    expect(canTransitionPhase("WAITING_FOR_PLAYERS", "ROUND_ACTIVE")).toBe(false);
    expect(canTransitionPhase("ROUND_ACTIVE", "ROUND_ACTIVE")).toBe(false);
    expect(canTransitionPhase("ROUND_ACTIVE", "ROUND_SETTLING")).toBe(true);
  });

  it("normalizes and validates room codes & inputs", () => {
    expect(normalizeRoomCode(" ab-c2 34 ")).toBe("ABC234");
    expect(isValidRoomCodeFormat("ABC234")).toBe(true);
    expect(isValidRoomCodeFormat("0OI1L2")).toBe(false); // Ambiguous chars excluded

    expect(RoomCodeSchema.safeParse("abc234").success).toBe(true);
    expect(RoomCodeSchema.safeParse("123").success).toBe(false);
    expect(NicknameSchema.safeParse("PlayerOne").success).toBe(true);
    expect(NicknameSchema.safeParse("a").success).toBe(false);
    expect(NicknameSchema.safeParse("admin").success).toBe(false);
    expect(
      SubmitAnswerSchema.safeParse({
        matchId: "m1",
        roundId: "r1",
        submissionId: "sub-1234",
        answer: 42,
      }).success
    ).toBe(true);
  });
});
