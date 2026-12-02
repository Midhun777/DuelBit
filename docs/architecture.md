# BRAIN BRAWL — System Architecture

## 1. Overview

BRAIN BRAWL is a real-time, authoritative 2-player competitive brain-game platform built as a TypeScript monorepo. Two players connect from independent devices (mobile phones, tablets, desktops) to a private room using a cryptographically generated 6-character room code or QR invite link and compete across a 5-round match spanning eight skill-based mini-games.

## 2. Monorepo Layout

```text
brain-brawl/
├── apps/
│   ├── web/            # React 19 + Vite + Tailwind CSS v4 + Motion + Zustand + @colyseus/sdk
│   └── server/         # Node.js + Colyseus 0.18 + @colyseus/schema 5 + Express
├── packages/
│   └── shared/         # Shared TypeScript contracts, Zod schemas, FSM types, scoring, constants
├── docs/               # Architecture, networking, game rules, testing, deployment, ADRs
├── package.json        # npm workspaces root
└── .env.example
```

## 3. Core Architectural Principles

1. **Server Authority**: The Colyseus server owns room lifecycle, match FSM, question generation, round timers, answer validation, score calculation, streak tracking, and tie-breaking. Clients never compute or submit authoritative scores.
2. **Zero Answer Leakage**: Question payloads delivered to clients during `ROUND_ACTIVE` omit `correctAnswer` and `explanation`. Answers and explanations are broadcast only inside `ROUND_COMPLETED` after all players answer or the deadline expires.
3. **Synchronized Deadlines**: Both clients synchronize an estimated clock offset (`serverTimeOffsetMs`) via `PING_CLOCK` / `PONG_CLOCK`. Countdowns derive from `phaseDeadlineMs - (Date.now() + serverTimeOffsetMs)` so timers stay aligned across devices despite local clock skew.
4. **Strict Finite State Machine**: `BrainBrawlRoom` enforces valid transitions across:
   `WAITING_FOR_PLAYERS` → `WAITING_FOR_READY` → `COUNTDOWN` → `ROUND_INITIALIZING` → `ROUND_ACTIVE` → `ROUND_SETTLING` → `ROUND_RESULTS` → `NEXT_ROUND` / `MATCH_RESULTS` → `REMATCH_PENDING` / `MATCH_CANCELLED`.
5. **Resilient Reconnection**: Disconnecting unexpectedly triggers a 30-second reconnection grace window via `allowReconnection(client, 30)` while notifying the opponent and pausing/preserving match state. Reconnecting restores identity, room state, active question, remaining deadline, and prevents duplicate submission replay.
6. **Modular Game Contract**: Every mini-game implements a shared `GameDefinition` interface on the server (question generation, validation, scoring, explanation) and lazy-loaded React renderer on the client.
