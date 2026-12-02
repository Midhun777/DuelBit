import cors from "cors";
import express from "express";
import { defineRoom, defineServer, matchMaker } from "colyseus";
import {
  RATE_LIMITS,
  ResolveRoomRequestSchema,
  type MatchPhase,
  type RoomLookupResponse,
} from "@brain-brawl/shared";
import { loadEnv } from "./config/env.js";
import { BrainBrawlRoom } from "./rooms/BrainBrawlRoom.js";
import { SlidingWindowRateLimiter } from "./security/rateLimiter.js";
import { lookupRoomIdByCode } from "./security/roomCode.js";

const env = loadEnv();
const resolveLimiter = new SlidingWindowRateLimiter(RATE_LIMITS.resolvePerMinutePerIp, 60_000);
const startedAt = Date.now();

export const serverConfig = defineServer({
  rooms: {
    brain_brawl: defineRoom(BrainBrawlRoom),
  },

  express: (app) => {
    app.disable("x-powered-by");
    app.use(
      cors({
        origin: env.isProd ? env.allowedOrigins : true,
        credentials: true,
      })
    );
    app.use(express.json({ limit: "16kb" }));

    app.get("/health", async (_req, res) => {
      try {
        const rooms = await matchMaker.query({ name: "brain_brawl" });
        res.status(200).json({
          status: "ok",
          uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
          activeRooms: rooms.length,
          version: "1.0.0",
        });
      } catch {
        res.status(200).json({
          status: "ok",
          uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
          activeRooms: 0,
          version: "1.0.0",
        });
      }
    });

    app.post("/api/rooms/resolve", async (req, res) => {
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      if (!resolveLimiter.allow(clientIp)) {
        const body: RoomLookupResponse = {
          ok: false,
          code: "RATE_LIMITED",
          message: "Too many room lookups. Wait a moment and try again.",
        };
        res.status(429).json(body);
        return;
      }

      const parsed = ResolveRoomRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        const body: RoomLookupResponse = {
          ok: false,
          code: "INVALID_ROOM_CODE",
          message: "Enter a valid 6-character room code.",
        };
        res.status(400).json(body);
        return;
      }

      const code = parsed.data.code;
      try {
        const roomId = await lookupRoomIdByCode(matchMaker.presence, code);
        if (!roomId) {
          const body: RoomLookupResponse = {
            ok: false,
            code: "ROOM_NOT_FOUND",
            message: "No active room found with that code.",
          };
          res.status(404).json(body);
          return;
        }

        const listings = await matchMaker.query({ roomId });
        const listing = listings[0];
        if (!listing) {
          const body: RoomLookupResponse = {
            ok: false,
            code: "ROOM_EXPIRED",
            message: "That room has closed or expired.",
          };
          res.status(404).json(body);
          return;
        }

        if (listing.clients >= listing.maxClients) {
          const body: RoomLookupResponse = {
            ok: false,
            code: "ROOM_FULL",
            message: "This room already has two players.",
          };
          res.status(409).json(body);
          return;
        }

        if (listing.locked) {
          const body: RoomLookupResponse = {
            ok: false,
            code: "MATCH_ALREADY_STARTED",
            message: "This match has already started.",
          };
          res.status(409).json(body);
          return;
        }

        // Extra check if room instance is in local process
        const localRoom = matchMaker.getLocalRoomById(roomId);
        if (localRoom) {
          const phase = (localRoom.state as { phase?: MatchPhase })?.phase;
          if (phase && phase !== "WAITING_FOR_PLAYERS" && phase !== "WAITING_FOR_READY") {
            const body: RoomLookupResponse = {
              ok: false,
              code: "MATCH_ALREADY_STARTED",
              message: "This match has already started.",
            };
            res.status(409).json(body);
            return;
          }
        }

        const okBody: RoomLookupResponse = {
          ok: true,
          roomId,
          roomCode: code,
        };
        res.status(200).json(okBody);
      } catch {
        const body: RoomLookupResponse = {
          ok: false,
          code: "ROOM_NOT_FOUND",
          message: "Unable to resolve room right now.",
        };
        res.status(500).json(body);
      }
    });
  },
});

export default serverConfig;
