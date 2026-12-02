import { boot, type ColyseusTestServer } from "@colyseus/testing";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  type RoundStartedPayload,
} from "@brain-brawl/shared";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import serverConfig from "../app.config.js";

describe("BrainBrawlRoom Integration (Colyseus 0.18)", () => {
  let colyseus: ColyseusTestServer;

  beforeAll(async () => {
    colyseus = await boot(serverConfig);
  });

  afterEach(async () => {
    await colyseus.cleanup();
  });

  afterAll(async () => {
    await colyseus.shutdown();
  });

  it("exposes /health and resolves private room codes safely", async () => {
    const health = await colyseus.http.get("/health");
    expect(health.statusCode).toBe(200);
    expect(health.data.status).toBe("ok");

    try {
      await colyseus.http.post("/api/rooms/resolve", {
        body: { code: "BAD!" },
      });
      expect.fail("Expected 400 error");
    } catch (err: unknown) {
      const e = err as { statusCode?: number; data?: { code?: string } };
      expect(e.statusCode).toBe(400);
      expect(e.data?.code).toBe("INVALID_ROOM_CODE");
    }

    try {
      await colyseus.http.post("/api/rooms/resolve", {
        body: { code: "XYZ234" },
      });
      expect.fail("Expected 404 error");
    } catch (err: unknown) {
      const e = err as { statusCode?: number; data?: { code?: string } };
      expect(e.statusCode).toBe(404);
      expect(e.data?.code).toBe("ROOM_NOT_FOUND");
    }
  });

  it("enforces two-player join, prevents duplicate tokens, validates answers, and rejects double submissions", async () => {
    const hostClient = await colyseus.sdk.create("brain_brawl", {
      nickname: "Alpha",
      avatarId: "volt-fox",
      playerToken: "token-alpha-123456",
    });

    await new Promise((r) => setTimeout(r, 80));
    const roomCode = hostClient.state.roomCode;
    expect(roomCode).toHaveLength(6);

    const resolveOk = await colyseus.http.post("/api/rooms/resolve", {
      body: { code: roomCode },
    });
    expect(resolveOk.statusCode).toBe(200);
    expect(resolveOk.data.ok).toBe(true);
    expect(resolveOk.data.roomId).toBe(hostClient.roomId);

    // Same playerToken cannot join twice
    await expect(
      colyseus.sdk.joinById(hostClient.roomId, {
        roomCode,
        nickname: "AlphaClone",
        avatarId: "volt-fox",
        playerToken: "token-alpha-123456",
      })
    ).rejects.toThrow();

    // Player 2 joins with valid room code
    const guestClient = await colyseus.sdk.joinById(hostClient.roomId, {
      roomCode,
      nickname: "Bravo",
      avatarId: "cyber-owl",
      playerToken: "token-bravo-654321",
    });

    await new Promise((r) => setTimeout(r, 80));
    expect(hostClient.state.players.size).toBe(2);
    expect(hostClient.state.phase).toBe("WAITING_FOR_READY");

    // Host configures custom lineup & both ready up
    hostClient.send(CLIENT_EVENTS.UPDATE_MATCH_CONFIG, {
      matchMode: "CUSTOM_MATCH",
      selectedGames: [
        "number-detective",
        "mind-trap",
        "math-panic",
        "logic-duel",
        "odd-one-out",
      ],
    });

    const hostAcks: Array<{ accepted: boolean; reason?: string }> = [];
    let firstRoundStarted: RoundStartedPayload | null = null;
    let roundCompletedCount = 0;

    hostClient.onMessage(SERVER_EVENTS.ANSWER_ACKNOWLEDGED, (ack) => {
      hostAcks.push(ack);
    });
    hostClient.onMessage(SERVER_EVENTS.ROUND_STARTED, (payload: RoundStartedPayload) => {
      firstRoundStarted = payload;
    });
    hostClient.onMessage(SERVER_EVENTS.ROUND_COMPLETED, () => {
      roundCompletedCount++;
    });

    hostClient.send(CLIENT_EVENTS.PLAYER_READY);
    guestClient.send(CLIENT_EVENTS.PLAYER_READY);
    await new Promise((r) => setTimeout(r, 80));

    hostClient.send(CLIENT_EVENTS.START_MATCH);
    await new Promise((r) => setTimeout(r, 120));
    expect(hostClient.state.phase).toBe("COUNTDOWN");

    // Wait for countdown (3000ms) + round prepare (2400ms) to enter ROUND_ACTIVE
    await new Promise((r) => setTimeout(r, 5_650));

    expect(hostClient.state.phase).toBe("ROUND_ACTIVE");
    expect(firstRoundStarted).not.toBeNull();

    // Submit answer from host, then try duplicate submission & stale round submission
    const rPayload = firstRoundStarted!;
    hostClient.send(CLIENT_EVENTS.SUBMIT_ANSWER, {
      matchId: rPayload.matchId,
      roundId: rPayload.roundId,
      submissionId: "sub-first-1",
      answer: 42,
    });
    hostClient.send(CLIENT_EVENTS.SUBMIT_ANSWER, {
      matchId: rPayload.matchId,
      roundId: rPayload.roundId,
      submissionId: "sub-dup-2",
      answer: 99,
    });
    hostClient.send(CLIENT_EVENTS.SUBMIT_ANSWER, {
      matchId: rPayload.matchId,
      roundId: "wrong-round-id",
      submissionId: "sub-stale-3",
      answer: 12,
    });

    // Guest also submits so round settles immediately
    guestClient.send(CLIENT_EVENTS.SUBMIT_ANSWER, {
      matchId: rPayload.matchId,
      roundId: rPayload.roundId,
      submissionId: "sub-guest-1",
      answer: 42,
    });

    await new Promise((r) => setTimeout(r, 550));

    expect(hostAcks[0]?.accepted).toBe(true);
    expect(hostAcks[1]).toMatchObject({ accepted: false, reason: "ALREADY_SUBMITTED" });
    expect(hostAcks[2]).toMatchObject({ accepted: false, reason: "STALE_ROUND" });
    expect(roundCompletedCount).toBe(1);
    expect(hostClient.state.phase).toBe("ROUND_RESULTS");
  }, 15_000);
});
