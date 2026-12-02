import type { GameId, MatchMode, ReactionEmoji } from "../constants/games.js";
import type { AnswerValue, ClientQuestion } from "../types/questions.js";

export const CLIENT_EVENTS = {
  PLAYER_READY: "PLAYER_READY",
  PLAYER_NOT_READY: "PLAYER_NOT_READY",
  UPDATE_MATCH_CONFIG: "UPDATE_MATCH_CONFIG",
  START_MATCH: "START_MATCH",
  SUBMIT_ANSWER: "SUBMIT_ANSWER",
  SEND_REACTION: "SEND_REACTION",
  REQUEST_REMATCH: "REQUEST_REMATCH",
  DECLINE_REMATCH: "DECLINE_REMATCH",
  FORFEIT_DISCONNECTED: "FORFEIT_DISCONNECTED",
  LEAVE_ROOM: "LEAVE_ROOM",
  REQUEST_STATE_SYNC: "REQUEST_STATE_SYNC",
  PING_CLOCK: "PING_CLOCK",
} as const;

export const SERVER_EVENTS = {
  ROOM_CREATED: "ROOM_CREATED",
  PLAYER_JOINED: "PLAYER_JOINED",
  PLAYER_LEFT: "PLAYER_LEFT",
  PLAYER_READY_CHANGED: "PLAYER_READY_CHANGED",
  MATCH_STARTING: "MATCH_STARTING",
  ROUND_PREPARE: "ROUND_PREPARE",
  ROUND_STARTED: "ROUND_STARTED",
  REFLEX_SIGNAL: "REFLEX_SIGNAL",
  ANSWER_ACKNOWLEDGED: "ANSWER_ACKNOWLEDGED",
  ROUND_COMPLETED: "ROUND_COMPLETED",
  SCORE_UPDATED: "SCORE_UPDATED",
  MATCH_COMPLETED: "MATCH_COMPLETED",
  REMATCH_REQUESTED: "REMATCH_REQUESTED",
  CONNECTION_WARNING: "CONNECTION_WARNING",
  PLAYER_RECONNECTED: "PLAYER_RECONNECTED",
  MATCH_CANCELLED: "MATCH_CANCELLED",
  REACTION_BROADCAST: "REACTION_BROADCAST",
  PONG_CLOCK: "PONG_CLOCK",
  ERROR_NOTICE: "ERROR_NOTICE",
} as const;

export interface PlayerRoundResult {
  sessionId: string;
  nickname: string;
  avatarId: string;
  submitted: boolean;
  submittedAnswerDisplay: string;
  correct: boolean;
  falseStart: boolean;
  elapsedMs: number;
  reactionMs?: number;
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  totalPointsEarned: number;
  newTotalScore: number;
  streak: number;
}

export interface RoundCompletedPayload {
  matchId: string;
  roundId: string;
  roundIndex: number;
  totalRounds: number;
  gameId: GameId;
  correctAnswerDisplay: string;
  correctAnswerRaw: AnswerValue;
  explanation: string;
  quip: string;
  playerResults: PlayerRoundResult[];
  nextDeadlineMs: number;
}

export interface RoundStartedPayload {
  matchId: string;
  roundId: string;
  roundIndex: number;
  totalRounds: number;
  gameId: GameId;
  question: ClientQuestion;
  startedAtMs: number;
  deadlineMs: number;
  alreadyAnswered: boolean;
}

export interface RoundPreparePayload {
  matchId: string;
  roundId: string;
  roundIndex: number;
  totalRounds: number;
  gameId: GameId;
  title: string;
  category: string;
  instructions: string;
  prepareDeadlineMs: number;
}

export interface MatchStartingPayload {
  matchId: string;
  countdownMs: number;
  deadlineMs: number;
  matchMode: MatchMode;
  roundPlan: GameId[];
}

export interface MatchPlayerSummary {
  sessionId: string;
  nickname: string;
  avatarId: string;
  finalScore: number;
  correctCount: number;
  incorrectCount: number;
  bestStreak: number;
  totalResponseMs: number;
  bestReactionMs: number | null;
  bestGameId: GameId | null;
}

export interface RoundHistoryItem {
  roundIndex: number;
  roundId: string;
  gameId: GameId;
  correctDisplay: string;
  resultsBySession: Record<
    string,
    {
      correct: boolean;
      pointsEarned: number;
      elapsedMs: number;
      reactionMs?: number;
      falseStart?: boolean;
    }
  >;
}

export interface MatchCompletedPayload {
  matchId: string;
  winnerSessionId: string | null;
  isDraw: boolean;
  reason: "NORMAL" | "FORFEIT";
  scoreDiff: number;
  players: MatchPlayerSummary[];
  rounds: RoundHistoryItem[];
}

export interface ReactionBroadcastPayload {
  id: string;
  sessionId: string;
  nickname: string;
  emoji: ReactionEmoji;
  sentAtMs: number;
}

export interface RoomLookupSuccess {
  ok: true;
  roomId: string;
  roomCode: string;
}

export type RoomLookupErrorCode =
  | "INVALID_ROOM_CODE"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "MATCH_ALREADY_STARTED"
  | "ROOM_EXPIRED"
  | "RATE_LIMITED";

export interface RoomLookupFailure {
  ok: false;
  code: RoomLookupErrorCode;
  message: string;
}

export type RoomLookupResponse = RoomLookupSuccess | RoomLookupFailure;
