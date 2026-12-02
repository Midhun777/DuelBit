import { Client, Callbacks, type Room } from "@colyseus/sdk";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  type AnswerValue,
  type BrainBrawlStateType,
  type GameId,
  type MatchCompletedPayload,
  type MatchMode,
  type MatchPhase,
  type MatchStartingPayload,
  type ReactionBroadcastPayload,
  type ReactionEmoji,
  type RoomLookupResponse,
  type RoundCompletedPayload,
  type RoundPreparePayload,
  type RoundStartedPayload,
} from "@brain-brawl/shared";
import type { PlayerIdentity } from "../stores/identityStore";
import { useMatchStore, type ClientPlayerView } from "../stores/matchStore";

const RECONNECT_STORAGE_KEY = "brain_brawl_reconnect_v1";

interface SavedReconnectSession {
  roomId: string;
  roomCode: string;
  reconnectionToken: string;
  savedAtMs: number;
}

export function getServerHttpUrl(): string {
  const raw = import.meta.env.VITE_SERVER_URL?.trim();
  if (raw) {
    return raw.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:2567`;
  }
  return "http://localhost:2567";
}

export function getServerWsUrl(): string {
  const httpUrl = getServerHttpUrl();
  if (httpUrl.startsWith("https://")) {
    return `wss://${httpUrl.slice("https://".length)}`;
  }
  if (httpUrl.startsWith("http://")) {
    return `ws://${httpUrl.slice("http://".length)}`;
  }
  return httpUrl;
}

class MultiplayerController {
  private client: Client | null = null;
  private room: Room<BrainBrawlStateType> | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private rttSamples: number[] = [];
  private offsetSamples: number[] = [];
  private intentionalLeave = false;
  private creatingRoom = false;

  private ensureClient(): Client {
    if (!this.client) {
      this.client = new Client(getServerWsUrl());
    }
    return this.client;
  }

  private saveReconnectSession(room: Room<BrainBrawlStateType>, roomCode: string): void {
    try {
      const data: SavedReconnectSession = {
        roomId: room.roomId,
        roomCode,
        reconnectionToken: room.reconnectionToken,
        savedAtMs: Date.now(),
      };
      window.sessionStorage.setItem(RECONNECT_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage failures
    }
  }

  public getSavedReconnectSession(): SavedReconnectSession | null {
    try {
      const raw = window.sessionStorage.getItem(RECONNECT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedReconnectSession;
      // Only valid within 60 seconds
      if (Date.now() - parsed.savedAtMs > 60_000) {
        this.clearReconnectSession();
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public clearReconnectSession(): void {
    try {
      window.sessionStorage.removeItem(RECONNECT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  public async createRoom(identity: PlayerIdentity): Promise<string> {
    if (this.creatingRoom) {
      throw new Error("Room creation already in progress.");
    }
    this.creatingRoom = true;
    const store = useMatchStore.getState();

    try {
      await this.leaveRoomInternal(false);
      store.resetMatchSession();
      store.setConnectionStatus("connecting");
      this.intentionalLeave = false;

      const client = this.ensureClient();
      const room = await client.create<BrainBrawlStateType>("brain_brawl", {
        nickname: identity.nickname,
        avatarId: identity.avatarId,
        playerToken: identity.playerToken,
      });

      this.attachRoom(room);
      const code = room.state?.roomCode || "";
      this.saveReconnectSession(room, code);
      return code;
    } catch (err) {
      const message = this.mapErrorMessage(err, "Unable to create room. Please check server connection.");
      store.setConnectionStatus("failed", message);
      throw new Error(message);
    } finally {
      this.creatingRoom = false;
    }
  }

  public async resolveRoomCode(code: string): Promise<RoomLookupResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const res = await fetch(`${getServerHttpUrl()}/api/rooms/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: controller.signal,
      });
      const data = (await res.json()) as RoomLookupResponse;
      return data;
    } catch {
      return {
        ok: false,
        code: "ROOM_NOT_FOUND",
        message: "Connection failed while checking room code.",
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  public async joinRoomByCode(code: string, identity: PlayerIdentity): Promise<void> {
    const store = useMatchStore.getState();
    await this.leaveRoomInternal(false);
    store.resetMatchSession();
    store.setConnectionStatus("connecting");
    this.intentionalLeave = false;

    const lookup = await this.resolveRoomCode(code);
    if (!lookup.ok) {
      store.setConnectionStatus("failed", lookup.message);
      throw new Error(lookup.message);
    }

    try {
      const client = this.ensureClient();
      const room = await client.joinById<BrainBrawlStateType>(lookup.roomId, {
        roomCode: lookup.roomCode,
        nickname: identity.nickname,
        avatarId: identity.avatarId,
        playerToken: identity.playerToken,
      });
      this.attachRoom(room);
      this.saveReconnectSession(room, lookup.roomCode);
    } catch (err) {
      const message = this.mapErrorMessage(err, "Failed to join room.");
      store.setConnectionStatus("failed", message);
      throw new Error(message);
    }
  }

  public async tryReconnectSavedSession(): Promise<boolean> {
    const saved = this.getSavedReconnectSession();
    if (!saved) return false;

    const store = useMatchStore.getState();
    store.setConnectionStatus("reconnecting");
    this.intentionalLeave = false;

    try {
      const client = this.ensureClient();
      const room = await client.reconnect<BrainBrawlStateType>(saved.reconnectionToken);
      this.attachRoom(room);
      this.saveReconnectSession(room, saved.roomCode);
      room.send(CLIENT_EVENTS.REQUEST_STATE_SYNC);
      return true;
    } catch {
      this.clearReconnectSession();
      store.setConnectionStatus("disconnected");
      return false;
    }
  }

  private attachRoom(room: Room<BrainBrawlStateType>): void {
    this.room = room;
    const store = useMatchStore.getState();
    store.setConnectionStatus("connected");
    store.setRoomIdentity(room.roomId, room.state?.roomCode ?? "", room.sessionId);

    const syncFromState = (state: BrainBrawlStateType) => {
      const players: Record<string, ClientPlayerView> = {};
      state.players?.forEach((p, key) => {
        players[key] = {
          sessionId: p.sessionId,
          nickname: p.nickname,
          avatarId: p.avatarId,
          isHost: p.isHost,
          ready: p.ready,
          connected: p.connected,
          disconnectedAtMs: p.disconnectedAtMs,
          score: p.score,
          correctCount: p.correctCount,
          streak: p.streak,
          bestStreak: p.bestStreak,
          totalResponseMs: p.totalResponseMs,
          bestReactionMs: p.bestReactionMs,
          answeredCurrentRound: p.answeredCurrentRound,
          rematchVote: p.rematchVote,
        };
      });

      let selectedGames: GameId[] = [];
      try {
        const parsed = JSON.parse(state.selectedGamesJson || "[]");
        if (Array.isArray(parsed)) selectedGames = parsed as GameId[];
      } catch {
        selectedGames = [];
      }

      if (state.roomCode) {
        this.saveReconnectSession(room, state.roomCode);
      }

      useMatchStore.getState().applyRoomStateSnapshot({
        roomCode: state.roomCode,
        matchId: state.matchId,
        hostSessionId: state.hostSessionId,
        phase: (state.phase || "WAITING_FOR_PLAYERS") as MatchPhase,
        matchMode: (state.matchMode || "RANDOM_BRAWL") as MatchMode,
        selectedGames,
        totalRounds: state.totalRounds || 5,
        currentRoundIndex: state.currentRoundIndex || 0,
        currentRoundId: state.currentRoundId,
        currentGameId: state.currentGameId,
        phaseStartedAtMs: state.phaseStartedAtMs,
        phaseDeadlineMs: state.phaseDeadlineMs,
        players,
      });
    };

    if (room.state) {
      syncFromState(room.state);
    }

    room.onStateChange((state) => {
      syncFromState(state);
    });

    // Colyseus 0.18 Callbacks utility for reactive player join/leave notices
    const callbacks = Callbacks.get(room);
    callbacks.onAdd("players", () => {
      if (room.state) syncFromState(room.state);
    });
    callbacks.onRemove("players", () => {
      if (room.state) syncFromState(room.state);
    });

    room.onMessage(SERVER_EVENTS.ROOM_CREATED, (data: { roomCode: string; roomId: string }) => {
      useMatchStore.getState().setRoomIdentity(data.roomId, data.roomCode, room.sessionId);
      this.saveReconnectSession(room, data.roomCode);
    });

    room.onMessage(SERVER_EVENTS.PONG_CLOCK, (data: { clientSentAt: number; serverTime: number }) => {
      const now = Date.now();
      const rtt = Math.max(0, now - data.clientSentAt);
      const offset = data.serverTime - (data.clientSentAt + rtt / 2);

      this.rttSamples = [...this.rttSamples.slice(-7), rtt];
      this.offsetSamples = [...this.offsetSamples.slice(-7), offset];

      const sortedOffsets = [...this.offsetSamples].sort((a, b) => a - b);
      const medianOffset = sortedOffsets[Math.floor(sortedOffsets.length / 2)] ?? offset;
      const avgRtt = Math.round(
        this.rttSamples.reduce((sum, x) => sum + x, 0) / this.rttSamples.length
      );
      const jitter = Math.round(
        Math.max(...this.rttSamples) - Math.min(...this.rttSamples)
      );

      useMatchStore.getState().setClockSync(medianOffset, avgRtt, jitter);
    });

    room.onMessage(SERVER_EVENTS.MATCH_STARTING, (payload: MatchStartingPayload) => {
      useMatchStore.getState().setMatchStarting(payload);
    });

    room.onMessage(SERVER_EVENTS.ROUND_PREPARE, (payload: RoundPreparePayload) => {
      useMatchStore.getState().setRoundPrepare(payload);
    });

    room.onMessage(SERVER_EVENTS.ROUND_STARTED, (payload: RoundStartedPayload) => {
      useMatchStore.getState().setRoundStarted(payload);
    });

    room.onMessage(
      SERVER_EVENTS.REFLEX_SIGNAL,
      (payload: { roundId: string; signalServerAtMs: number }) => {
        const current = useMatchStore.getState().roundStarted;
        if (current?.roundId === payload.roundId) {
          useMatchStore.getState().setReflexSignal(payload.signalServerAtMs, performance.now());
        }
      }
    );

    room.onMessage(
      SERVER_EVENTS.ANSWER_ACKNOWLEDGED,
      (payload: { roundId: string; accepted: boolean; reason?: string }) => {
        const st = useMatchStore.getState();
        if (st.roundStarted?.roundId === payload.roundId) {
          st.markLocalSubmitted(payload.roundId, payload.accepted);
        }
        if (!payload.accepted && payload.reason) {
          st.pushToast({ type: "warning", message: `Submission ignored: ${payload.reason}` });
        }
      }
    );

    room.onMessage(SERVER_EVENTS.ROUND_COMPLETED, (payload: RoundCompletedPayload) => {
      useMatchStore.getState().setRoundCompleted(payload);
    });

    room.onMessage(SERVER_EVENTS.MATCH_COMPLETED, (payload: MatchCompletedPayload) => {
      useMatchStore.getState().setMatchCompleted(payload);
    });

    room.onMessage(
      SERVER_EVENTS.CONNECTION_WARNING,
      (payload: { nickname: string; graceDeadlineMs: number }) => {
        const st = useMatchStore.getState();
        st.setOpponentGraceDeadline(payload.graceDeadlineMs);
        st.pushToast({
          type: "warning",
          message: `${payload.nickname} lost connection. Waiting up to 30s to reconnect...`,
        });
      }
    );

    room.onMessage(SERVER_EVENTS.PLAYER_RECONNECTED, (payload: { nickname: string }) => {
      const st = useMatchStore.getState();
      st.setOpponentGraceDeadline(null);
      st.pushToast({
        type: "success",
        message: `${payload.nickname} reconnected!`,
      });
    });

    room.onMessage(SERVER_EVENTS.PLAYER_LEFT, (payload: { nickname: string; permanent: boolean }) => {
      if (payload.permanent) {
        useMatchStore.getState().pushToast({
          type: "info",
          message: `${payload.nickname} left the room.`,
        });
      }
    });

    room.onMessage(SERVER_EVENTS.MATCH_CANCELLED, (payload: { reason: string }) => {
      useMatchStore.getState().setMatchCancelled(payload.reason);
      this.clearReconnectSession();
    });

    room.onMessage(SERVER_EVENTS.REACTION_BROADCAST, (payload: ReactionBroadcastPayload) => {
      useMatchStore.getState().pushReaction(payload);
      setTimeout(() => {
        useMatchStore.getState().removeReaction(payload.id);
      }, 2_600);
    });

    room.onMessage(SERVER_EVENTS.ERROR_NOTICE, (payload: { message: string }) => {
      useMatchStore.getState().pushToast({ type: "error", message: payload.message });
    });

    // Register remaining server event types to keep SDK listener registry clean
    room.onMessage(SERVER_EVENTS.PLAYER_JOINED, () => {});
    room.onMessage(SERVER_EVENTS.PLAYER_READY_CHANGED, () => {});
    room.onMessage(SERVER_EVENTS.SCORE_UPDATED, () => {});
    room.onMessage(SERVER_EVENTS.REMATCH_REQUESTED, () => {});

    room.onLeave((code) => {
      this.stopClockSync();
      if (this.intentionalLeave || code === 1000) {
        this.room = null;
        this.clearReconnectSession();
        useMatchStore.getState().setConnectionStatus("disconnected");
        return;
      }
      // Unexpected drop: attempt automatic reconnection
      void this.handleUnexpectedDisconnect();
    });

    this.startClockSync();
  }

  private async handleUnexpectedDisconnect(): Promise<void> {
    const store = useMatchStore.getState();
    store.setConnectionStatus("reconnecting", "Connection lost. Reconnecting...");

    const delays = [600, 1400, 2500, 4000, 6000];
    for (const delay of delays) {
      if (this.intentionalLeave) return;
      await new Promise((r) => setTimeout(r, delay));
      if (this.intentionalLeave) return;
      const ok = await this.tryReconnectSavedSession();
      if (ok) {
        useMatchStore.getState().pushToast({
          type: "success",
          message: "Reconnected to match!",
        });
        return;
      }
    }

    useMatchStore
      .getState()
      .setConnectionStatus("failed", "Unable to reconnect. The match session may have ended.");
  }

  private startClockSync(): void {
    this.stopClockSync();
    const sendPing = () => {
      if (!this.room) return;
      this.room.send(CLIENT_EVENTS.PING_CLOCK, { clientSentAt: Date.now() });
    };
    sendPing();
    setTimeout(sendPing, 350);
    setTimeout(sendPing, 900);
    this.pingInterval = setInterval(sendPing, 6_000);
  }

  private stopClockSync(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public setReady(ready: boolean): void {
    this.room?.send(ready ? CLIENT_EVENTS.PLAYER_READY : CLIENT_EVENTS.PLAYER_NOT_READY);
  }

  public updateMatchConfig(matchMode: MatchMode, selectedGames?: GameId[]): void {
    this.room?.send(CLIENT_EVENTS.UPDATE_MATCH_CONFIG, { matchMode, selectedGames });
  }

  public startMatch(): void {
    this.room?.send(CLIENT_EVENTS.START_MATCH);
  }

  public submitAnswer(params: {
    matchId: string;
    roundId: string;
    answer: AnswerValue;
    reactionMs?: number;
    falseStart?: boolean;
  }): void {
    if (!this.room) return;
    const submissionId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    useMatchStore.getState().markLocalSubmitted(params.roundId, null);
    this.room.send(CLIENT_EVENTS.SUBMIT_ANSWER, {
      ...params,
      submissionId,
    });
  }

  public sendReaction(emoji: ReactionEmoji): void {
    this.room?.send(CLIENT_EVENTS.SEND_REACTION, { emoji });
  }

  public requestRematch(): void {
    this.room?.send(CLIENT_EVENTS.REQUEST_REMATCH);
  }

  public declineRematch(): void {
    this.room?.send(CLIENT_EVENTS.DECLINE_REMATCH);
  }

  public forfeitDisconnectedOpponent(): void {
    this.room?.send(CLIENT_EVENTS.FORFEIT_DISCONNECTED);
  }

  public async leaveRoom(): Promise<void> {
    await this.leaveRoomInternal(true);
    useMatchStore.getState().resetMatchSession();
  }

  private async leaveRoomInternal(resetFlag: boolean): Promise<void> {
    this.intentionalLeave = true;
    this.stopClockSync();
    this.clearReconnectSession();
    if (this.room) {
      try {
        this.room.send(CLIENT_EVENTS.LEAVE_ROOM);
        await this.room.leave(true);
      } catch {
        // Ignore close errors
      }
      this.room = null;
    }
    if (!resetFlag) {
      this.intentionalLeave = false;
    }
  }

  private mapErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) {
      const msg = err.message;
      if (msg.includes("Failed to fetch") || msg.includes("ECONNREFUSED") || msg.includes("WebSocket")) {
        return "Could not reach game server. Make sure the server is running.";
      }
      return msg;
    }
    return fallback;
  }
}

export const multiplayer = new MultiplayerController();
