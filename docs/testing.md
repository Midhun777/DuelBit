# BRAIN BRAWL — Testing & Deployment Plan

## Testing Strategy (`docs/testing.md`)

1. **Unit Tests (Vitest)**:
   - Shared scoring & tie-breaker calculations
   - Room code cryptographic generator & normalization
   - Rate limiter & Zod validation schemas
   - Question generators & curated banks across all 8 games (uniqueness of correct answer, zero duplicates within match, valid options, no NaN/division by zero)
   - FSM transition guard checks
2. **Multiplayer Integration Tests (Vitest + `@colyseus/testing`)**:
   - Room creation, code lookup, invalid/full/started room errors
   - 2-player join, duplicate self-join rejection, ready/unready toggle
   - Full 5-round match lifecycle, simultaneous/late/duplicate answer rejection
   - Score synchronization and match completion
   - Disconnect + reconnect within 30s grace window + forfeit after grace
   - Rematch voting & reset
3. **End-to-End Browser Tests (Playwright)**:
   - Two independent browser contexts (`playerA`, `playerB`) against live Vite + Colyseus server
   - Room create -> QR/code join -> ready -> 5 rounds across games -> results -> rematch
   - Mobile viewport (`390x844`) layout & no-horizontal-overflow checks
   - Disconnect/reload recovery & invalid room code error handling
