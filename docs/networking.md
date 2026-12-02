# BRAIN BRAWL — Multiplayer Networking & Event Protocol

## 1. Transport & State Synchronization

- **Transport**: WebSocket via Colyseus `0.18` (`@colyseus/ws-transport` + `@colyseus/sdk`). No polling is used for gameplay synchronization.
- **Authoritative State (`BrainBrawlState`)**:
  - `roomCode: string` (6-char public code)
  - `matchId: string` (UUID per match)
  - `hostSessionId: string`
  - `phase: MatchPhase`
  - `matchMode: MatchMode` (`RANDOM_BRAWL` | `IQ_CHALLENGE` | `CUSTOM_MATCH`)
  - `selectedGamesJson: string` (5 selected `GameId`s)
  - `totalRounds: number` (5)
  - `currentRoundIndex: number` (0–4)
  - `currentRoundId: string`
  - `currentGameId: GameId | ""`
  - `phaseStartedAtMs: number`
  - `phaseDeadlineMs: number`
  - `players: MapSchema<PlayerState>` (`sessionId`, `nickname`, `avatarId`, `isHost`, `ready`, `connected`, `disconnectedAtMs`, `score`, `correctCount`, `streak`, `bestStreak`, `totalResponseMs`, `bestReactionMs`, `answeredCurrentRound`, `rematchVote`)

## 2. Typed Event Contract (`@brain-brawl/shared`)

All message types and payloads are validated with Zod on the server and strictly typed on both sides.

### Client -> Server Events (`CLIENT_EVENTS`)
| Event | Payload | Purpose |
|---|---|---|
| `PLAYER_READY` | `{}` | Mark player ready in lobby |
| `PLAYER_NOT_READY` | `{}` | Unmark ready in lobby |
| `UPDATE_MATCH_CONFIG` | `{ matchMode, selectedGames? }` | Host updates mode/game lineup |
| `START_MATCH` | `{}` | Host starts match when 2 connected players are ready |
| `SUBMIT_ANSWER` | `{ matchId, roundId, submissionId, answer, reactionMs?, falseStart? }` | Submit round answer (idempotent per `roundId` + player) |
| `SEND_REACTION` | `{ emoji }` | Rate-limited social emoji reaction |
| `REQUEST_REMATCH` | `{}` | Vote yes for rematch |
| `DECLINE_REMATCH` | `{}` | Decline rematch |
| `FORFEIT_DISCONNECTED` | `{}` | Connected opponent claims forfeit after grace expiry |
| `LEAVE_ROOM` | `{}` | Intentional leave |
| `REQUEST_STATE_SYNC` | `{}` | Re-send active question & clock after reconnect |
| `PING_CLOCK` | `{ clientSentAt }` | Clock synchronization & RTT measurement |

### Server -> Client Events (`SERVER_EVENTS`)
| Event | Payload | Purpose |
|---|---|---|
| `ROOM_CREATED` | `{ roomCode, roomId, hostSessionId }` | Confirms room creation |
| `PLAYER_JOINED` | `{ sessionId, nickname, avatarId }` | Broadcast when player joins |
| `PLAYER_LEFT` | `{ sessionId, reason, permanent }` | Broadcast on disconnect or leave |
| `PLAYER_READY_CHANGED` | `{ sessionId, ready }` | Ready state update |
| `MATCH_STARTING` | `{ matchId, countdownMs, deadlineMs, roundPlan }` | 3-second pre-match countdown |
| `ROUND_PREPARE` | `{ matchId, roundId, roundIndex, totalRounds, gameId, title, instructions, prepareDeadlineMs }` | Brief game intro card before round starts |
| `ROUND_STARTED` | `{ matchId, roundId, roundIndex, gameId, question, startedAtMs, deadlineMs }` | Sanitized question payload (no answer key!) |
| `REFLEX_SIGNAL` | `{ matchId, roundId, signalServerAtMs }` | Authoritative GO trigger for Reflex Royale |
| `ANSWER_ACKNOWLEDGED` | `{ roundId, submissionId, accepted, reason? }` | Immediate confirmation of locked answer |
| `ROUND_COMPLETED` | `{ matchId, roundId, roundIndex, gameId, correctAnswer, explanation, playerResults, nextDeadlineMs }` | Full round breakdown + scores |
| `SCORE_UPDATED` | `{ players }` | Authoritative score snapshot |
| `MATCH_COMPLETED` | `{ matchId, winnerSessionId, isDraw, reason, summary, rounds }` | Final match results & stats |
| `REMATCH_REQUESTED` | `{ sessionId, votes }` | Rematch voting update |
| `CONNECTION_WARNING` | `{ sessionId, status, graceDeadlineMs? }` | Disconnected opponent warning |
| `PLAYER_RECONNECTED` | `{ sessionId }` | Opponent reconnected |
| `MATCH_CANCELLED` | `{ reason }` | Match ended due to abandonment/forfeit |
| `REACTION_BROADCAST` | `{ id, sessionId, emoji, quip? }` | Ephemeral animated reaction |
| `PONG_CLOCK` | `{ clientSentAt, serverTime }` | Clock offset response |
| `ERROR_NOTICE` | `{ code, message }` | Safe non-disclosing validation/rate-limit notice |

## 3. Reconnection & Failure Handling

- **Grace Period**: 30 seconds (`allowReconnection(client, 30)`).
- **Client Persistence**: `sessionStorage` stores `{ roomId, roomCode, reconnectionToken, playerToken, nickname, avatarId }` so page reloads automatically attempt `client.reconnect(reconnectionToken)` before falling back cleanly.
- **Abandonment**: After 30 seconds, the waiting player can choose **Claim Forfeit Win** (`FORFEIT_DISCONNECTED`) or **Return Home**.
- **Anti-Cheat & Rate Limits**:
  - Max payload size enforced on WS messages & JSON body (16 KB).
  - Per-client sliding window rate limits (10 msg/sec general, 1 reaction / 1.5s).
  - Duplicate submissions for the same `roundId` are rejected idempotently (`ALREADY_SUBMITTED`).
  - Submissions for wrong `matchId`/`roundId` or past `deadlineMs + 150ms` network grace are rejected (`ROUND_EXPIRED` / `STALE_ROUND`).
