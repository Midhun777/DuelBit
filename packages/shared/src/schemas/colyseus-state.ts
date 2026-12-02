import { schema, t, type SchemaType } from "@colyseus/schema";

export const PlayerSchema = schema(
  {
    sessionId: t.string(),
    nickname: t.string(),
    avatarId: t.string(),
    isHost: t.boolean(),
    ready: t.boolean(),
    connected: t.boolean(),
    disconnectedAtMs: t.float64(),
    score: t.int32(),
    correctCount: t.uint16(),
    streak: t.uint16(),
    bestStreak: t.uint16(),
    totalResponseMs: t.float64(),
    bestReactionMs: t.float64(),
    answeredCurrentRound: t.boolean(),
    rematchVote: t.string(), // "none" | "accepted" | "declined"
  },
  "PlayerSchema"
);

export type PlayerSchemaType = SchemaType<typeof PlayerSchema>;

export const BrainBrawlState = schema(
  {
    roomCode: t.string(),
    matchId: t.string(),
    hostSessionId: t.string(),
    phase: t.string(),
    matchMode: t.string(),
    selectedGamesJson: t.string(),
    totalRounds: t.uint8(),
    currentRoundIndex: t.uint8(),
    currentRoundId: t.string(),
    currentGameId: t.string(),
    phaseStartedAtMs: t.float64(),
    phaseDeadlineMs: t.float64(),
    players: t.map(PlayerSchema),
  },
  "BrainBrawlState"
);

export type BrainBrawlStateType = SchemaType<typeof BrainBrawlState>;
