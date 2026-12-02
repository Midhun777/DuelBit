# BRAIN BRAWL — Performance & Optimization Report

## 1. Bundle & Code-Splitting Metrics (`vite build`)

All 8 mini-games are lazy-loaded via `React.lazy()` and `Suspense`, ensuring the initial landing route downloads only the core shell and shared chunks:

- **Main entry (`index-*.js`)**: `119.08 kB` (`38.37 kB` gzipped)
- **CSS (`index-*.css`)**: `61.69 kB` (`10.20 kB` gzipped)
- **Vendor chunks**:
  - `react-vendor`: `220.98 kB` (`69.43 kB` gzipped)
  - `colyseus`: `178.91 kB` (`55.78 kB` gzipped)
  - `motion`: `129.04 kB` (`42.04 kB` gzipped)
- **Lazy-loaded mini-game chunks** (loaded on demand per round):
  - `LogicDuelGame`: `1.06 kB` (`0.63 kB` gzipped)
  - `NumberDetectiveGame`: `1.41 kB` (`0.80 kB` gzipped)
  - `OddOneOutGame`: `1.47 kB` (`0.86 kB` gzipped)
  - `MindTrapGame`: `1.50 kB` (`0.82 kB` gzipped)
  - `PatternMasterGame`: `2.05 kB` (`1.03 kB` gzipped)
  - `ReflexRoyaleGame`: `2.10 kB` (`1.20 kB` gzipped)
  - `MemoryClashGame`: `2.77 kB` (`1.42 kB` gzipped)
  - `MathPanicGame`: `3.45 kB` (`1.47 kB` gzipped)

## 2. Runtime & Networking Architecture

- **Synchronized Timers**: `useSynchronizedTimer` throttles React state updates to ~22 Hz (`45ms` RAF guard) while computing remaining time from server-synchronized `phaseDeadlineMs - (Date.now() + serverTimeOffsetMs)`.
- **Zero Polling Gameplay**: All state updates, round transitions, reactions, and clock pings travel over a single persistent Colyseus 0.18 WebSocket.
- **Reduced Motion**: Root app wraps everything in `<MotionConfig reducedMotion="user">` alongside CSS `@media (prefers-reduced-motion: reduce)` fallbacks.
- **Leak Prevention**: All timers (`setTimeout`, `setInterval`, `requestAnimationFrame`), window keyboard listeners, and Colyseus room subscriptions are cleaned up on round change, leave, and unmount.

## 3. Observed Verification Timings

- **Web production build**: `659 ms`
- **Unit + Question Quality + Colyseus Integration Tests (`npm run test`)**:
  - `@brain-brawl/shared`: 4 tests passed (`317 ms`)
  - `@brain-brawl/server`: 9 tests passed (`7.61 s`, including live 2-player Colyseus match lifecycle)
  - `@brain-brawl/web`: 3 tests passed (`1.95 s`)
- **Full 2-Browser Playwright E2E (`npx playwright test`)**: 1 end-to-end suite (room creation, invalid code check, QR URL join, reload reconnection, 5-round live match across desktop + `390×844` mobile, final results, rematch) passed in `48.4 s` (`52.2 s` total) with `0` browser console errors.
