import { randomUUID } from "node:crypto";
import { Client, CloseCode, Room, ServerError } from "colyseus";
import {
  BrainBrawlState,
  type BrainBrawlStateType,
  CLIENT_EVENTS,
  DEADLINE_NETWORK_GRACE_MS,
  DEFAULT_TOTAL_ROUNDS,
  EMPTY_ROOM_EXPIRY_MS,
  GAMES_METADATA,
  MATCH_COUNTDOWN_MS,
  MAX_PLAYERS_PER_ROOM,
  PlayerSchema,
  QUIPS_COMEBACK,
  QUIPS_DOMINATION,
  QUIPS_OPPONENT_MISS,
  QUIPS_WIN_FAST,
  RATE_LIMITS,
  RECONNECT_GRACE_MS,
  ROUND_PREPARE_MS,
  ROUND_RESULTS_MS,
  ROUND_SETTLE_DELAY_MS,
  SERVER_EVENTS,
  calculateRoundScore,
  canTransitionPhase,
  determineMatchWinner,
  type AnswerValue,
  type GameId,
  type MatchCompletedPayload,
  type MatchMode,
  type MatchPhase,
  type MatchPlayerSummary,
  type PingClockSchema,
  type PlayerRoundResult,
  type RoundCompletedPayload,
  type RoundHistoryItem,
  type RoundStartedPayload,
  type ServerRoundQuestion,
  JoinOptionsSchema,
  PingClockSchema as PingSchema,
  SendReactionSchema,
  SubmitAnswerSchema,
  UpdateMatchConfigSchema,
} from "@brain-brawl/shared";
import {
  difficultyForRound,
  getGameModule,
  selectMatchLineup,
} from "../game-engine/GameRegistry.js";
import { SlidingWindowRateLimiter } from "../security/rateLimiter.js";
import { allocateUniqueRoomCode, releaseRoomCode } from "../security/roomCode.js";

interface JoinAuthData {
  nickname: string;
  avatarId: string;
  playerToken: string;
}

interface RoundSubmission {
  submissionId: string;
  answer: AnswerValue;
  receivedAtMs: number;
  elapsedMs: number;
  reactionMs?: number;
  falseStart: boolean;
}

interface ActiveRoundRuntime {
  roundId: string;
  roundIndex: number;
  gameId: GameId;
  question: ServerRoundQuestion;
  prepareStartedAtMs: number;
  startedAtMs: number;
  deadlineMs: number;
  reflexSignalEmittedAtMs?: number;
  submissions: Map<string, RoundSubmission>;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export class BrainBrawlRoom extends Room<{ state: BrainBrawlStateType }> {
  maxClients = MAX_PLAYERS_PER_ROOM;
  autoDispose = true;

  private roomCode = "";
  private sessionToToken = new Map<string, string>();
  private msgLimiter = new SlidingWindowRateLimiter(RATE_LIMITS.wsMessagesPerSecond, 1_000);
  private reactionLimiter = new SlidingWindowRateLimiter(1, RATE_LIMITS.reactionCooldownMs);
  private usedQuestionIds = new Set<string>();
  private roundPlan: GameId[] = [];
  private currentRound: ActiveRoundRuntime | null = null;
  private roundHistory: RoundHistoryItem[] = [];
  private activeTimers = new Set<ReturnType<typeof setTimeout>>();
  private emptyExpiryTimer: ReturnType<typeof setTimeout> | null = null;
  private roundPhaseTimeout: ReturnType<typeof setTimeout> | null = null;
  private reflexSignalTimeout: ReturnType<typeof setTimeout> | null = null;
  private settledRoundIds = new Set<string>();

  private scheduleTimeout(fn: () => void, delayMs: number): ReturnType<typeof setTimeout> {
    const handle = setTimeout(() => {
      this.activeTimers.delete(handle);
      fn();
    }, delayMs);
    this.activeTimers.add(handle);
    return handle;
  }

  private clearScheduled(handle: ReturnType<typeof setTimeout> | null): void {
    if (!handle) return;
    clearTimeout(handle);
    this.activeTimers.delete(handle);
  }

  private setPhase(next: MatchPhase): boolean {
    const current = this.state.phase as MatchPhase;
    if (!canTransitionPhase(current, next)) {
      return false;
    }
    this.state.phase = next;
    return true;
  }

  async onCreate(): Promise<void> {
    this.setState(new BrainBrawlState());
    await this.setMatchmaking({ unlisted: true });

    this.roomCode = await allocateUniqueRoomCode(this.presence, this.roomId);
    this.state.roomCode = this.roomCode;
    this.state.matchId = "";
    this.state.hostSessionId = "";
    this.state.phase = "WAITING_FOR_PLAYERS";
    this.state.matchMode = "RANDOM_BRAWL";
    this.state.selectedGamesJson = JSON.stringify([]);
    this.state.totalRounds = DEFAULT_TOTAL_ROUNDS;
    this.state.currentRoundIndex = 0;
    this.state.currentRoundId = "";
    this.state.currentGameId = "";
    this.state.phaseStartedAtMs = Date.now();
    this.state.phaseDeadlineMs = 0;

    this.resetEmptyExpiryTimer();
    this.registerMessageHandlers();
  }

  private resetEmptyExpiryTimer(): void {
    this.clearScheduled(this.emptyExpiryTimer);
    this.emptyExpiryTimer = this.scheduleTimeout(() => {
      if (this.state.players.size < MAX_PLAYERS_PER_ROOM && this.state.phase === "WAITING_FOR_PLAYERS") {
        this.broadcast(SERVER_EVENTS.MATCH_CANCELLED, {
          reason: "Room expired while waiting for an opponent.",
        });
        void this.disconnect();
      }
    }, EMPTY_ROOM_EXPIRY_MS);
  }

  async onAuth(_client: Client, options: unknown): Promise<JoinAuthData> {
    const parsed = JoinOptionsSchema.safeParse(options);
    if (!parsed.success) {
      throw new ServerError(4000, parsed.error.issues[0]?.message ?? "Invalid join payload.");
    }

    const phase = this.state.phase as MatchPhase;
    if (phase !== "WAITING_FOR_PLAYERS" && phase !== "WAITING_FOR_READY") {
      throw new ServerError(4002, "Match already started.");
    }

    if (this.state.players.size >= MAX_PLAYERS_PER_ROOM) {
      throw new ServerError(4003, "Room is full.");
    }

    // Second player must provide matching room code
    if (this.state.players.size > 0 && parsed.data.roomCode !== this.roomCode) {
      throw new ServerError(4001, "Invalid room code.");
    }

    // Prevent same player session/browser tab joining twice
    for (const token of this.sessionToToken.values()) {
      if (token === parsed.data.playerToken) {
        throw new ServerError(4004, "You are already connected to this room.");
      }
    }

    return {
      nickname: parsed.data.nickname,
      avatarId: parsed.data.avatarId,
      playerToken: parsed.data.playerToken,
    };
  }

  onJoin(client: Client, _options: unknown, auth?: JoinAuthData): void {
    if (!auth) {
      client.leave(CloseCode.CONSENTED);
      return;
    }

    this.clearScheduled(this.emptyExpiryTimer);
    this.emptyExpiryTimer = null;

    const isHost = this.state.players.size === 0;
    const player = new PlayerSchema();
    player.sessionId = client.sessionId;
    player.nickname = auth.nickname;
    player.avatarId = auth.avatarId;
    player.isHost = isHost;
    player.ready = false;
    player.connected = true;
    player.disconnectedAtMs = 0;
    player.score = 0;
    player.correctCount = 0;
    player.streak = 0;
    player.bestStreak = 0;
    player.totalResponseMs = 0;
    player.bestReactionMs = 0;
    player.answeredCurrentRound = false;
    player.rematchVote = "none";

    this.state.players.set(client.sessionId, player);
    this.sessionToToken.set(client.sessionId, auth.playerToken);

    if (isHost) {
      this.state.hostSessionId = client.sessionId;
      client.send(SERVER_EVENTS.ROOM_CREATED, {
        roomCode: this.roomCode,
        roomId: this.roomId,
        hostSessionId: client.sessionId,
      });
    }

    this.broadcast(SERVER_EVENTS.PLAYER_JOINED, {
      sessionId: client.sessionId,
      nickname: player.nickname,
      avatarId: player.avatarId,
      isHost,
    });

    if (this.state.players.size === MAX_PLAYERS_PER_ROOM) {
      this.setPhase("WAITING_FOR_READY");
    }
  }

  async onLeave(client: Client, code: number): Promise<void> {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    const phase = this.state.phase as MatchPhase;
    const isActiveMatch =
      phase === "COUNTDOWN" ||
      phase === "ROUND_INITIALIZING" ||
      phase === "ROUND_ACTIVE" ||
      phase === "ROUND_SETTLING" ||
      phase === "ROUND_RESULTS" ||
      phase === "NEXT_ROUND";

    player.connected = false;
    player.disconnectedAtMs = Date.now();

    if (code !== CloseCode.CONSENTED) {
      const graceDeadlineMs = Date.now() + RECONNECT_GRACE_MS;
      this.broadcast(
        SERVER_EVENTS.CONNECTION_WARNING,
        {
          sessionId: client.sessionId,
          nickname: player.nickname,
          status: "DISCONNECTED",
          graceDeadlineMs,
        },
        { except: client }
      );

      try {
        await this.allowReconnection(client, RECONNECT_GRACE_MS / 1000);
        player.connected = true;
        player.disconnectedAtMs = 0;
        this.broadcast(SERVER_EVENTS.PLAYER_RECONNECTED, {
          sessionId: client.sessionId,
          nickname: player.nickname,
        });
        this.sendStateSyncToClient(client);
        return;
      } catch {
        // Reconnection timed out — fall through to permanent leave
      }
    }

    this.handlePermanentLeave(client.sessionId, isActiveMatch);
  }

  private handlePermanentLeave(sessionId: string, wasActiveMatch: boolean): void {
    const leavingPlayer = this.state.players.get(sessionId);
    if (!leavingPlayer) return;

    this.msgLimiter.clearKey(sessionId);
    this.reactionLimiter.clearKey(sessionId);

    if (wasActiveMatch) {
      // Opponent wins by forfeit if still present and connected
      const remaining = [...this.state.players.values()].find((p) => p.sessionId !== sessionId);
      if (remaining && remaining.connected) {
        this.clearRoundTimers();
        this.finishMatchWithForfeit(remaining.sessionId);
        return;
      }
      this.clearRoundTimers();
      this.setPhase("MATCH_CANCELLED");
      this.broadcast(SERVER_EVENTS.MATCH_CANCELLED, {
        reason: `${leavingPlayer.nickname} disconnected permanently.`,
      });
      return;
    }

    this.state.players.delete(sessionId);
    this.sessionToToken.delete(sessionId);

    this.broadcast(SERVER_EVENTS.PLAYER_LEFT, {
      sessionId,
      nickname: leavingPlayer.nickname,
      permanent: true,
    });

    if (this.state.players.size === 1) {
      const survivor = [...this.state.players.values()][0]!;
      survivor.isHost = true;
      survivor.ready = false;
      this.state.hostSessionId = survivor.sessionId;
      this.state.phase = "WAITING_FOR_PLAYERS";
      void this.unlock();
      this.resetEmptyExpiryTimer();
    } else if (this.state.players.size === 0) {
      void this.disconnect();
    }
  }

  private registerMessageHandlers(): void {
    const guard = (client: Client, payload: unknown): boolean => {
      if (!this.msgLimiter.allow(client.sessionId)) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "RATE_LIMITED",
          message: "Too many requests. Slow down briefly.",
        });
        return false;
      }
      if (payload !== undefined) {
        try {
          const size = Buffer.byteLength(JSON.stringify(payload), "utf8");
          if (size > RATE_LIMITS.maxPayloadBytes) {
            client.send(SERVER_EVENTS.ERROR_NOTICE, {
              code: "PAYLOAD_TOO_LARGE",
              message: "Payload rejected.",
            });
            return false;
          }
        } catch {
          return false;
        }
      }
      return true;
    };

    this.onMessage(CLIENT_EVENTS.PING_CLOCK, (client, payload) => {
      const parsed = PingSchema.safeParse(payload);
      if (!parsed.success) return;
      client.send(SERVER_EVENTS.PONG_CLOCK, {
        clientSentAt: parsed.data.clientSentAt,
        serverTime: Date.now(),
      });
    });

    this.onMessage(CLIENT_EVENTS.REQUEST_STATE_SYNC, (client) => {
      if (!guard(client, undefined)) return;
      this.sendStateSyncToClient(client);
    });

    this.onMessage(CLIENT_EVENTS.PLAYER_READY, (client) => {
      if (!guard(client, undefined)) return;
      if (this.state.phase !== "WAITING_FOR_READY" && this.state.phase !== "WAITING_FOR_PLAYERS") return;
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      p.ready = true;
      this.broadcast(SERVER_EVENTS.PLAYER_READY_CHANGED, {
        sessionId: client.sessionId,
        ready: true,
      });
    });

    this.onMessage(CLIENT_EVENTS.PLAYER_NOT_READY, (client) => {
      if (!guard(client, undefined)) return;
      if (this.state.phase !== "WAITING_FOR_READY" && this.state.phase !== "WAITING_FOR_PLAYERS") return;
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      p.ready = false;
      this.broadcast(SERVER_EVENTS.PLAYER_READY_CHANGED, {
        sessionId: client.sessionId,
        ready: false,
      });
    });

    this.onMessage(CLIENT_EVENTS.UPDATE_MATCH_CONFIG, (client, payload) => {
      if (!guard(client, payload)) return;
      if (client.sessionId !== this.state.hostSessionId) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "FORBIDDEN",
          message: "Only the host can change match settings.",
        });
        return;
      }
      if (this.state.phase !== "WAITING_FOR_PLAYERS" && this.state.phase !== "WAITING_FOR_READY") {
        return;
      }
      const parsed = UpdateMatchConfigSchema.safeParse(payload);
      if (!parsed.success) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "INVALID_CONFIG",
          message: "Invalid match configuration.",
        });
        return;
      }
      this.state.matchMode = parsed.data.matchMode;
      if (parsed.data.selectedGames) {
        this.state.selectedGamesJson = JSON.stringify(parsed.data.selectedGames);
      }
    });

    this.onMessage(CLIENT_EVENTS.START_MATCH, (client) => {
      if (!guard(client, undefined)) return;
      if (client.sessionId !== this.state.hostSessionId) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "FORBIDDEN",
          message: "Only the host can start the match.",
        });
        return;
      }
      if (this.state.phase !== "WAITING_FOR_READY") {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "INVALID_STATE",
          message: "Two connected players are required before starting.",
        });
        return;
      }

      const players = [...this.state.players.values()];
      if (players.length !== MAX_PLAYERS_PER_ROOM || players.some((p) => !p.connected || !p.ready)) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "PLAYERS_NOT_READY",
          message: "Both players must be connected and ready.",
        });
        return;
      }

      this.beginMatchCountdown();
    });

    this.onMessage(CLIENT_EVENTS.SUBMIT_ANSWER, (client, payload) => {
      if (!guard(client, payload)) return;
      const parsed = SubmitAnswerSchema.safeParse(payload);
      if (!parsed.success) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "INVALID_SUBMISSION",
          message: "Malformed answer submission.",
        });
        return;
      }

      const round = this.currentRound;
      if (
        this.state.phase !== "ROUND_ACTIVE" ||
        !round ||
        parsed.data.matchId !== this.state.matchId ||
        parsed.data.roundId !== round.roundId
      ) {
        client.send(SERVER_EVENTS.ANSWER_ACKNOWLEDGED, {
          roundId: parsed.data.roundId,
          submissionId: parsed.data.submissionId,
          accepted: false,
          reason: "STALE_ROUND",
        });
        return;
      }

      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      if (round.submissions.has(client.sessionId)) {
        client.send(SERVER_EVENTS.ANSWER_ACKNOWLEDGED, {
          roundId: round.roundId,
          submissionId: parsed.data.submissionId,
          accepted: false,
          reason: "ALREADY_SUBMITTED",
        });
        return;
      }

      const now = Date.now();
      if (now > round.deadlineMs + DEADLINE_NETWORK_GRACE_MS) {
        client.send(SERVER_EVENTS.ANSWER_ACKNOWLEDGED, {
          roundId: round.roundId,
          submissionId: parsed.data.submissionId,
          accepted: false,
          reason: "ROUND_EXPIRED",
        });
        return;
      }

      let elapsedMs = Math.max(0, Math.min(now - round.startedAtMs, round.question.timeLimitMs));
      let reactionMs = parsed.data.reactionMs;
      let falseStart = Boolean(parsed.data.falseStart);

      // Reflex Royale authoritative timing sanity checks
      if (round.gameId === "reflex-royale") {
        if (!round.reflexSignalEmittedAtMs) {
          falseStart = true;
          reactionMs = undefined;
        } else if (!falseStart) {
          const serverSinceGo = now - round.reflexSignalEmittedAtMs;
          const rawClientRx = reactionMs ?? serverSinceGo;
          // Human physiological minimum ~90ms; reject/clamp impossible negative or pre-signal claims
          if (serverSinceGo < 85 || rawClientRx < 85) {
            falseStart = true;
            reactionMs = undefined;
          } else {
            // Bounded to realistic window relative to authoritative server signal
            reactionMs = Math.round(Math.min(Math.max(rawClientRx, 90), serverSinceGo + 250));
            elapsedMs = reactionMs;
          }
        }
      }

      round.submissions.set(client.sessionId, {
        submissionId: parsed.data.submissionId,
        answer: parsed.data.answer,
        receivedAtMs: now,
        elapsedMs,
        reactionMs,
        falseStart,
      });

      player.answeredCurrentRound = true;

      client.send(SERVER_EVENTS.ANSWER_ACKNOWLEDGED, {
        roundId: round.roundId,
        submissionId: parsed.data.submissionId,
        accepted: true,
      });

      if (round.submissions.size >= this.state.players.size) {
        this.clearScheduled(this.roundPhaseTimeout);
        this.scheduleTimeout(() => this.settleCurrentRound(round.roundId), ROUND_SETTLE_DELAY_MS);
      }
    });

    this.onMessage(CLIENT_EVENTS.SEND_REACTION, (client, payload) => {
      if (!guard(client, payload)) return;
      if (!this.reactionLimiter.allow(client.sessionId)) {
        return;
      }
      const parsed = SendReactionSchema.safeParse(payload);
      if (!parsed.success) return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      this.broadcast(SERVER_EVENTS.REACTION_BROADCAST, {
        id: randomUUID(),
        sessionId: client.sessionId,
        nickname: player.nickname,
        emoji: parsed.data.emoji,
        sentAtMs: Date.now(),
      });
    });

    this.onMessage(CLIENT_EVENTS.REQUEST_REMATCH, (client) => {
      if (!guard(client, undefined)) return;
      if (this.state.phase !== "MATCH_RESULTS" && this.state.phase !== "REMATCH_PENDING") return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      player.rematchVote = "accepted";
      if (this.state.phase === "MATCH_RESULTS") {
        this.setPhase("REMATCH_PENDING");
      }

      const votes: Record<string, string> = {};
      for (const p of this.state.players.values()) {
        votes[p.sessionId] = p.rematchVote;
      }

      this.broadcast(SERVER_EVENTS.REMATCH_REQUESTED, {
        sessionId: client.sessionId,
        votes,
      });

      const players = [...this.state.players.values()];
      if (
        players.length === MAX_PLAYERS_PER_ROOM &&
        players.every((p) => p.connected && p.rematchVote === "accepted")
      ) {
        this.beginMatchCountdown();
      }
    });

    this.onMessage(CLIENT_EVENTS.DECLINE_REMATCH, (client) => {
      if (!guard(client, undefined)) return;
      if (this.state.phase !== "MATCH_RESULTS" && this.state.phase !== "REMATCH_PENDING") return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      player.rematchVote = "declined";
      const votes: Record<string, string> = {};
      for (const p of this.state.players.values()) {
        votes[p.sessionId] = p.rematchVote;
      }
      this.broadcast(SERVER_EVENTS.REMATCH_REQUESTED, {
        sessionId: client.sessionId,
        votes,
      });
    });

    this.onMessage(CLIENT_EVENTS.FORFEIT_DISCONNECTED, (client) => {
      if (!guard(client, undefined)) return;
      const opponent = [...this.state.players.values()].find((p) => p.sessionId !== client.sessionId);
      if (!opponent || opponent.connected) return;
      if (Date.now() - opponent.disconnectedAtMs < RECONNECT_GRACE_MS) {
        client.send(SERVER_EVENTS.ERROR_NOTICE, {
          code: "GRACE_ACTIVE",
          message: "Please wait for the 30-second reconnection window to expire.",
        });
        return;
      }
      this.clearRoundTimers();
      this.finishMatchWithForfeit(client.sessionId);
    });

    this.onMessage(CLIENT_EVENTS.LEAVE_ROOM, (client) => {
      client.leave(CloseCode.CONSENTED);
    });
  }

  private sendStateSyncToClient(client: Client): void {
    const round = this.currentRound;
    if (!round) return;

    if (this.state.phase === "ROUND_ACTIVE") {
      const payload: RoundStartedPayload = {
        matchId: this.state.matchId,
        roundId: round.roundId,
        roundIndex: round.roundIndex,
        totalRounds: this.state.totalRounds,
        gameId: round.gameId,
        question: round.question.clientQuestion,
        startedAtMs: round.startedAtMs,
        deadlineMs: round.deadlineMs,
        alreadyAnswered: round.submissions.has(client.sessionId),
      };
      client.send(SERVER_EVENTS.ROUND_STARTED, payload);
      if (round.gameId === "reflex-royale" && round.reflexSignalEmittedAtMs) {
        client.send(SERVER_EVENTS.REFLEX_SIGNAL, {
          matchId: this.state.matchId,
          roundId: round.roundId,
          signalServerAtMs: round.reflexSignalEmittedAtMs,
        });
      }
    } else if (this.state.phase === "ROUND_INITIALIZING") {
      const meta = GAMES_METADATA[round.gameId];
      client.send(SERVER_EVENTS.ROUND_PREPARE, {
        matchId: this.state.matchId,
        roundId: round.roundId,
        roundIndex: round.roundIndex,
        totalRounds: this.state.totalRounds,
        gameId: round.gameId,
        title: meta.title,
        category: meta.category,
        instructions: meta.instructions,
        prepareDeadlineMs: this.state.phaseDeadlineMs,
      });
    }
  }

  private beginMatchCountdown(): void {
    this.clearRoundTimers();
    void this.lock();

    let customGames: GameId[] | undefined;
    try {
      const parsed = JSON.parse(this.state.selectedGamesJson);
      if (Array.isArray(parsed)) customGames = parsed as GameId[];
    } catch {
      customGames = undefined;
    }

    this.state.matchId = randomUUID();
    this.state.currentRoundIndex = 0;
    this.state.currentRoundId = "";
    this.state.currentGameId = "";
    this.usedQuestionIds.clear();
    this.roundHistory = [];
    this.settledRoundIds.clear();
    this.roundPlan = selectMatchLineup(
      this.state.matchMode as MatchMode,
      this.state.totalRounds,
      customGames
    );

    for (const p of this.state.players.values()) {
      p.score = 0;
      p.correctCount = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.totalResponseMs = 0;
      p.bestReactionMs = 0;
      p.answeredCurrentRound = false;
      p.rematchVote = "none";
      p.ready = false;
    }

    const now = Date.now();
    const deadlineMs = now + MATCH_COUNTDOWN_MS;
    this.state.phaseStartedAtMs = now;
    this.state.phaseDeadlineMs = deadlineMs;
    this.setPhase("COUNTDOWN");

    this.broadcast(SERVER_EVENTS.MATCH_STARTING, {
      matchId: this.state.matchId,
      countdownMs: MATCH_COUNTDOWN_MS,
      deadlineMs,
      matchMode: this.state.matchMode as MatchMode,
      roundPlan: this.roundPlan,
    });

    this.roundPhaseTimeout = this.scheduleTimeout(() => {
      this.startRoundPrepare(0);
    }, MATCH_COUNTDOWN_MS);
  }

  private startRoundPrepare(roundIndex: number): void {
    const gameId = this.roundPlan[roundIndex] ?? "number-detective";
    const mod = getGameModule(gameId);
    const difficulty = difficultyForRound(roundIndex, this.state.totalRounds);
    const question = mod.generate({
      difficulty,
      usedQuestionIds: this.usedQuestionIds,
    });

    const roundId = randomUUID();
    const now = Date.now();
    const prepareDeadlineMs = now + ROUND_PREPARE_MS;

    this.state.currentRoundIndex = roundIndex;
    this.state.currentRoundId = roundId;
    this.state.currentGameId = gameId;
    this.state.phaseStartedAtMs = now;
    this.state.phaseDeadlineMs = prepareDeadlineMs;
    this.setPhase("ROUND_INITIALIZING");

    for (const p of this.state.players.values()) {
      p.answeredCurrentRound = false;
    }

    this.currentRound = {
      roundId,
      roundIndex,
      gameId,
      question,
      prepareStartedAtMs: now,
      startedAtMs: 0,
      deadlineMs: 0,
      submissions: new Map(),
    };

    const meta = GAMES_METADATA[gameId];
    this.broadcast(SERVER_EVENTS.ROUND_PREPARE, {
      matchId: this.state.matchId,
      roundId,
      roundIndex,
      totalRounds: this.state.totalRounds,
      gameId,
      title: meta.title,
      category: meta.category,
      instructions: meta.instructions,
      prepareDeadlineMs,
    });

    this.roundPhaseTimeout = this.scheduleTimeout(() => {
      this.activateRound(roundId);
    }, ROUND_PREPARE_MS);
  }

  private activateRound(roundId: string): void {
    const round = this.currentRound;
    if (!round || round.roundId !== roundId) return;

    const now = Date.now();
    const deadlineMs = now + round.question.timeLimitMs;
    round.startedAtMs = now;
    round.deadlineMs = deadlineMs;

    this.state.phaseStartedAtMs = now;
    this.state.phaseDeadlineMs = deadlineMs;
    this.setPhase("ROUND_ACTIVE");

    for (const player of this.state.players.values()) {
      const client = this.clients.find((c) => c.sessionId === player.sessionId);
      if (!client) continue;
      const payload: RoundStartedPayload = {
        matchId: this.state.matchId,
        roundId: round.roundId,
        roundIndex: round.roundIndex,
        totalRounds: this.state.totalRounds,
        gameId: round.gameId,
        question: round.question.clientQuestion,
        startedAtMs: now,
        deadlineMs,
        alreadyAnswered: false,
      };
      client.send(SERVER_EVENTS.ROUND_STARTED, payload);
    }

    if (round.gameId === "reflex-royale" && round.question.reflexSignalDelayMs) {
      this.reflexSignalTimeout = this.scheduleTimeout(() => {
        if (this.currentRound?.roundId !== roundId || this.state.phase !== "ROUND_ACTIVE") return;
        const signalAt = Date.now();
        round.reflexSignalEmittedAtMs = signalAt;
        this.broadcast(SERVER_EVENTS.REFLEX_SIGNAL, {
          matchId: this.state.matchId,
          roundId,
          signalServerAtMs: signalAt,
        });
      }, round.question.reflexSignalDelayMs);
    }

    this.roundPhaseTimeout = this.scheduleTimeout(() => {
      this.settleCurrentRound(roundId);
    }, round.question.timeLimitMs + DEADLINE_NETWORK_GRACE_MS);
  }

  private settleCurrentRound(roundId: string): void {
    if (this.settledRoundIds.has(roundId)) return;
    const round = this.currentRound;
    if (!round || round.roundId !== roundId) return;
    if (this.state.phase !== "ROUND_ACTIVE") return;

    this.settledRoundIds.add(roundId);
    this.clearScheduled(this.roundPhaseTimeout);
    this.clearScheduled(this.reflexSignalTimeout);
    this.setPhase("ROUND_SETTLING");

    const mod = getGameModule(round.gameId);

    // Determine fastest valid Reflex Royale winner if applicable
    let reflexWinnerSessionId: string | null = null;
    if (round.gameId === "reflex-royale") {
      let bestRx = Infinity;
      for (const [sid, sub] of round.submissions.entries()) {
        if (!sub.falseStart && typeof sub.reactionMs === "number" && sub.reactionMs < bestRx) {
          bestRx = sub.reactionMs;
          reflexWinnerSessionId = sid;
        }
      }
    }

    const playerResults: PlayerRoundResult[] = [];
    const resultsBySession: RoundHistoryItem["resultsBySession"] = {};

    for (const player of this.state.players.values()) {
      const sub = round.submissions.get(player.sessionId);
      let correct = false;
      let submittedAnswerDisplay = "Timed out";
      let elapsedMs = round.question.timeLimitMs;
      let falseStart = false;
      let reactionMs: number | undefined;

      if (sub) {
        falseStart = sub.falseStart;
        elapsedMs = sub.elapsedMs;
        reactionMs = sub.reactionMs;
        if (falseStart) {
          correct = false;
          submittedAnswerDisplay = "False start";
        } else {
          const check = mod.validate(round.question, sub.answer);
          correct = check.correct;
          submittedAnswerDisplay = check.formattedAnswer;
        }
      }

      const calc = calculateRoundScore({
        correct,
        elapsedMs,
        timeLimitMs: round.question.timeLimitMs,
        previousStreak: player.streak,
        isReflex: round.gameId === "reflex-royale",
        falseStart,
        reactionMs,
        isReflexWinner: reflexWinnerSessionId === player.sessionId,
      });

      player.score += calc.totalPointsEarned;
      player.streak = calc.newStreak;
      if (calc.newStreak > player.bestStreak) {
        player.bestStreak = calc.newStreak;
      }
      if (correct) {
        player.correctCount += 1;
        player.totalResponseMs += elapsedMs;
        if (typeof reactionMs === "number") {
          if (player.bestReactionMs === 0 || reactionMs < player.bestReactionMs) {
            player.bestReactionMs = reactionMs;
          }
        }
      }

      playerResults.push({
        sessionId: player.sessionId,
        nickname: player.nickname,
        avatarId: player.avatarId,
        submitted: Boolean(sub),
        submittedAnswerDisplay,
        correct,
        falseStart,
        elapsedMs,
        reactionMs,
        basePoints: calc.basePoints,
        speedBonus: calc.speedBonus,
        streakBonus: calc.streakBonus,
        totalPointsEarned: calc.totalPointsEarned,
        newTotalScore: player.score,
        streak: player.streak,
      });

      resultsBySession[player.sessionId] = {
        correct,
        pointsEarned: calc.totalPointsEarned,
        elapsedMs,
        reactionMs,
        falseStart,
      };
    }

    this.roundHistory.push({
      roundIndex: round.roundIndex,
      roundId: round.roundId,
      gameId: round.gameId,
      correctDisplay: round.question.correctDisplay,
      resultsBySession,
    });

    const quip = this.selectContextualQuip(playerResults);
    const nextDeadlineMs = Date.now() + ROUND_RESULTS_MS;
    this.state.phaseStartedAtMs = Date.now();
    this.state.phaseDeadlineMs = nextDeadlineMs;
    this.setPhase("ROUND_RESULTS");

    const completedPayload: RoundCompletedPayload = {
      matchId: this.state.matchId,
      roundId: round.roundId,
      roundIndex: round.roundIndex,
      totalRounds: this.state.totalRounds,
      gameId: round.gameId,
      correctAnswerDisplay: round.question.correctDisplay,
      correctAnswerRaw: round.question.correctAnswer,
      explanation: round.question.explanation,
      quip,
      playerResults,
      nextDeadlineMs,
    };

    this.broadcast(SERVER_EVENTS.ROUND_COMPLETED, completedPayload);
    this.broadcast(SERVER_EVENTS.SCORE_UPDATED, {
      players: playerResults.map((r) => ({
        sessionId: r.sessionId,
        score: r.newTotalScore,
        streak: r.streak,
      })),
    });

    this.roundPhaseTimeout = this.scheduleTimeout(() => {
      const nextIndex = round.roundIndex + 1;
      if (nextIndex < this.state.totalRounds) {
        this.setPhase("NEXT_ROUND");
        this.startRoundPrepare(nextIndex);
      } else {
        this.finishMatchNormally();
      }
    }, ROUND_RESULTS_MS);
  }

  private selectContextualQuip(results: PlayerRoundResult[]): string {
    const anySuperFast = results.some((r) => r.correct && r.elapsedMs < 2200);
    const anyWrong = results.some((r) => !r.correct);
    const allWrong = results.every((r) => !r.correct);
    if (allWrong) return pickRandom(QUIPS_OPPONENT_MISS);
    if (anySuperFast) return pickRandom(QUIPS_WIN_FAST);
    if (anyWrong) return pickRandom(QUIPS_COMEBACK);
    return pickRandom(QUIPS_DOMINATION);
  }

  private buildPlayerSummaries(): MatchPlayerSummary[] {
    return [...this.state.players.values()].map((p) => {
      let bestGameId: GameId | null = null;
      let bestPoints = -1;
      for (const r of this.roundHistory) {
        const res = r.resultsBySession[p.sessionId];
        if (res && res.pointsEarned > bestPoints) {
          bestPoints = res.pointsEarned;
          bestGameId = r.gameId;
        }
      }
      return {
        sessionId: p.sessionId,
        nickname: p.nickname,
        avatarId: p.avatarId,
        finalScore: p.score,
        correctCount: p.correctCount,
        incorrectCount: Math.max(0, this.roundHistory.length - p.correctCount),
        bestStreak: p.bestStreak,
        totalResponseMs: p.totalResponseMs,
        bestReactionMs: p.bestReactionMs > 0 ? p.bestReactionMs : null,
        bestGameId,
      };
    });
  }

  private finishMatchNormally(): void {
    this.clearRoundTimers();
    this.currentRound = null;
    this.setPhase("MATCH_RESULTS");

    const summaries = this.buildPlayerSummaries();
    const verdict = determineMatchWinner(summaries);

    const payload: MatchCompletedPayload = {
      matchId: this.state.matchId,
      winnerSessionId: verdict.winnerSessionId,
      isDraw: verdict.isDraw,
      reason: "NORMAL",
      scoreDiff: verdict.scoreDiff,
      players: summaries,
      rounds: this.roundHistory,
    };

    this.broadcast(SERVER_EVENTS.MATCH_COMPLETED, payload);
  }

  private finishMatchWithForfeit(winnerSessionId: string): void {
    this.currentRound = null;
    this.setPhase("MATCH_RESULTS");

    const summaries = this.buildPlayerSummaries();
    const winnerSummary = summaries.find((s) => s.sessionId === winnerSessionId);
    const otherSummary = summaries.find((s) => s.sessionId !== winnerSessionId);

    const payload: MatchCompletedPayload = {
      matchId: this.state.matchId,
      winnerSessionId,
      isDraw: false,
      reason: "FORFEIT",
      scoreDiff: Math.abs((winnerSummary?.finalScore ?? 0) - (otherSummary?.finalScore ?? 0)),
      players: summaries,
      rounds: this.roundHistory,
    };

    this.broadcast(SERVER_EVENTS.MATCH_COMPLETED, payload);
  }

  private clearRoundTimers(): void {
    this.clearScheduled(this.roundPhaseTimeout);
    this.clearScheduled(this.reflexSignalTimeout);
    this.roundPhaseTimeout = null;
    this.reflexSignalTimeout = null;
  }

  async onDispose(): Promise<void> {
    for (const handle of this.activeTimers) {
      clearTimeout(handle);
    }
    this.activeTimers.clear();
    await releaseRoomCode(this.presence, this.roomCode);
  }
}
