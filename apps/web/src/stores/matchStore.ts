import type {
  GameId,
  MatchCompletedPayload,
  MatchMode,
  MatchPhase,
  MatchStartingPayload,
  ReactionBroadcastPayload,
  RoundCompletedPayload,
  RoundPreparePayload,
  RoundStartedPayload,
} from "@brain-brawl/shared";
import { create } from "zustand";

export interface ClientPlayerView {
  sessionId: string;
  nickname: string;
  avatarId: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  disconnectedAtMs: number;
  score: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  totalResponseMs: number;
  bestReactionMs: number;
  answeredCurrentRound: boolean;
  rematchVote: string;
}

export interface ToastItem {
  id: string;
  type: "info" | "success" | "warning" | "error";
  message: string;
}

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "failed";

interface MatchStoreState {
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  roomId: string | null;
  roomCode: string | null;
  mySessionId: string | null;
  hostSessionId: string | null;
  matchId: string | null;
  phase: MatchPhase;
  matchMode: MatchMode;
  selectedGames: GameId[];
  roundPlan: GameId[];
  totalRounds: number;
  currentRoundIndex: number;
  currentRoundId: string | null;
  currentGameId: GameId | null;
  phaseStartedAtMs: number;
  phaseDeadlineMs: number;

  // Synchronized clock
  serverTimeOffsetMs: number;
  rttMs: number | null;
  jitterMs: number | null;

  // Players
  players: Record<string, ClientPlayerView>;

  // Round & Match Payloads
  matchStarting: MatchStartingPayload | null;
  roundPrepare: RoundPreparePayload | null;
  roundStarted: RoundStartedPayload | null;
  reflexSignalAtMs: number | null;
  reflexSignalLocalPerfMs: number | null;
  localSubmittedRoundId: string | null;
  localSubmissionAccepted: boolean | null;
  roundCompleted: RoundCompletedPayload | null;
  matchCompleted: MatchCompletedPayload | null;
  matchCancelledReason: string | null;
  opponentGraceDeadlineMs: number | null;

  // Social
  reactions: ReactionBroadcastPayload[];
  toasts: ToastItem[];

  // Actions
  setConnectionStatus: (status: ConnectionStatus, error?: string | null) => void;
  setRoomIdentity: (roomId: string, roomCode: string, mySessionId: string) => void;
  applyRoomStateSnapshot: (snapshot: {
    roomCode: string;
    matchId: string;
    hostSessionId: string;
    phase: MatchPhase;
    matchMode: MatchMode;
    selectedGames: GameId[];
    totalRounds: number;
    currentRoundIndex: number;
    currentRoundId: string;
    currentGameId: string;
    phaseStartedAtMs: number;
    phaseDeadlineMs: number;
    players: Record<string, ClientPlayerView>;
  }) => void;
  setClockSync: (offsetMs: number, rttMs: number, jitterMs: number) => void;
  setMatchStarting: (payload: MatchStartingPayload) => void;
  setRoundPrepare: (payload: RoundPreparePayload) => void;
  setRoundStarted: (payload: RoundStartedPayload) => void;
  setReflexSignal: (serverAtMs: number, localPerfMs: number) => void;
  markLocalSubmitted: (roundId: string, accepted?: boolean | null) => void;
  setRoundCompleted: (payload: RoundCompletedPayload) => void;
  setMatchCompleted: (payload: MatchCompletedPayload) => void;
  setMatchCancelled: (reason: string) => void;
  setOpponentGraceDeadline: (deadlineMs: number | null) => void;
  pushReaction: (reaction: ReactionBroadcastPayload) => void;
  removeReaction: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  resetMatchSession: () => void;
}

const INITIAL_MATCH_STATE = {
  connectionStatus: "disconnected" as ConnectionStatus,
  connectionError: null as string | null,
  roomId: null as string | null,
  roomCode: null as string | null,
  mySessionId: null as string | null,
  hostSessionId: null as string | null,
  matchId: null as string | null,
  phase: "WAITING_FOR_PLAYERS" as MatchPhase,
  matchMode: "RANDOM_BRAWL" as MatchMode,
  selectedGames: [] as GameId[],
  roundPlan: [] as GameId[],
  totalRounds: 5,
  currentRoundIndex: 0,
  currentRoundId: null as string | null,
  currentGameId: null as GameId | null,
  phaseStartedAtMs: 0,
  phaseDeadlineMs: 0,
  serverTimeOffsetMs: 0,
  rttMs: null as number | null,
  jitterMs: null as number | null,
  players: {} as Record<string, ClientPlayerView>,
  matchStarting: null as MatchStartingPayload | null,
  roundPrepare: null as RoundPreparePayload | null,
  roundStarted: null as RoundStartedPayload | null,
  reflexSignalAtMs: null as number | null,
  reflexSignalLocalPerfMs: null as number | null,
  localSubmittedRoundId: null as string | null,
  localSubmissionAccepted: null as boolean | null,
  roundCompleted: null as RoundCompletedPayload | null,
  matchCompleted: null as MatchCompletedPayload | null,
  matchCancelledReason: null as string | null,
  opponentGraceDeadlineMs: null as number | null,
  reactions: [] as ReactionBroadcastPayload[],
  toasts: [] as ToastItem[],
};

export const useMatchStore = create<MatchStoreState>((set) => ({
  ...INITIAL_MATCH_STATE,

  setConnectionStatus: (connectionStatus, connectionError = null) =>
    set({ connectionStatus, connectionError }),

  setRoomIdentity: (roomId, roomCode, mySessionId) =>
    set({ roomId, roomCode, mySessionId }),

  applyRoomStateSnapshot: (snap) =>
    set({
      roomCode: snap.roomCode,
      matchId: snap.matchId || null,
      hostSessionId: snap.hostSessionId || null,
      phase: snap.phase,
      matchMode: snap.matchMode,
      selectedGames: snap.selectedGames,
      totalRounds: snap.totalRounds,
      currentRoundIndex: snap.currentRoundIndex,
      currentRoundId: snap.currentRoundId || null,
      currentGameId: (snap.currentGameId || null) as GameId | null,
      phaseStartedAtMs: snap.phaseStartedAtMs,
      phaseDeadlineMs: snap.phaseDeadlineMs,
      players: snap.players,
    }),

  setClockSync: (serverTimeOffsetMs, rttMs, jitterMs) =>
    set({ serverTimeOffsetMs, rttMs, jitterMs }),

  setMatchStarting: (matchStarting) =>
    set({
      matchStarting,
      roundPlan: matchStarting.roundPlan,
      roundPrepare: null,
      roundStarted: null,
      roundCompleted: null,
      matchCompleted: null,
      matchCancelledReason: null,
      localSubmittedRoundId: null,
      localSubmissionAccepted: null,
      reflexSignalAtMs: null,
      reflexSignalLocalPerfMs: null,
    }),

  setRoundPrepare: (roundPrepare) =>
    set({
      roundPrepare,
      roundStarted: null,
      roundCompleted: null,
      localSubmittedRoundId: null,
      localSubmissionAccepted: null,
      reflexSignalAtMs: null,
      reflexSignalLocalPerfMs: null,
    }),

  setRoundStarted: (roundStarted) =>
    set({
      roundStarted,
      roundCompleted: null,
      reflexSignalAtMs: null,
      reflexSignalLocalPerfMs: null,
      localSubmittedRoundId: roundStarted.alreadyAnswered ? roundStarted.roundId : null,
      localSubmissionAccepted: roundStarted.alreadyAnswered ? true : null,
    }),

  setReflexSignal: (reflexSignalAtMs, reflexSignalLocalPerfMs) =>
    set({ reflexSignalAtMs, reflexSignalLocalPerfMs }),

  markLocalSubmitted: (roundId, accepted = null) =>
    set({ localSubmittedRoundId: roundId, localSubmissionAccepted: accepted }),

  setRoundCompleted: (roundCompleted) =>
    set({ roundCompleted }),

  setMatchCompleted: (matchCompleted) =>
    set({ matchCompleted }),

  setMatchCancelled: (matchCancelledReason) =>
    set({ matchCancelledReason }),

  setOpponentGraceDeadline: (opponentGraceDeadlineMs) =>
    set({ opponentGraceDeadlineMs }),

  pushReaction: (reaction) =>
    set((s) => ({
      reactions: [...s.reactions.slice(-5), reaction],
    })),

  removeReaction: (id) =>
    set((s) => ({
      reactions: s.reactions.filter((r) => r.id !== id),
    })),

  pushToast: (toast) =>
    set((s) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      return {
        toasts: [...s.toasts.slice(-3), { ...toast, id }],
      };
    }),

  dismissToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),

  resetMatchSession: () => set({ ...INITIAL_MATCH_STATE }),
}));
