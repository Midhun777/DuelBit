# BRAIN BRAWL — Architecture Decision Records (ADRs)

## ADR-001: npm Workspaces over pnpm
- **Context**: The target Windows development environment has Node.js `v24.15.0` and `npm 11.12.1` preinstalled, while `pnpm` is not installed globally.
- **Decision**: Use `npm` workspaces in root `package.json` (`"workspaces": ["apps/*", "packages/*"]`) with clear `packages/shared`, `apps/server`, and `apps/web` boundaries.
- **Consequence**: Zero external package-manager bootstrapping friction on developer machines and CI while preserving strict monorepo isolation.

## ADR-002: Colyseus 0.18 with `@colyseus/schema` 5.x `schema()` Builder
- **Context**: Legacy Colyseus examples use `@type` decorators requiring `experimentalDecorators` and `useDefineForClassFields: false`, which conflicts with modern Vite/esbuild defaults. Colyseus 0.18 + `@colyseus/schema` 5.x provides the `schema({ ... })` functional builder and `Callbacks.get(room)` client utility.
- **Decision**: Use `@colyseus/schema` v5 `schema()` builder for `BrainBrawlState` and `Callbacks.get(room)` on the client SDK (`@colyseus/sdk` 0.18).
- **Consequence**: Full strict TypeScript support across server, shared package, and Vite frontend with zero decorator transpilation issues.

## ADR-003: Private 6-Char Room Code Resolution via Rate-Limited Express Endpoint + `onAuth`
- **Context**: Using `joinOrCreate` with `filterBy(['roomCode'])` for user-entered codes would silently create a new room if Player 2 mistyped a room code.
- **Decision**: Host creates a room via `client.create("brain_brawl", ...)`. The server generates a cryptographically random 6-character code from an unambiguous 32-character alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), marks the room unlisted (`setMatchmaking({ unlisted: true })`), and maps `roomCode -> roomId` in Colyseus `presence`. Joiners call `POST /api/rooms/resolve` (IP rate-limited) to validate the code and receive `{ roomId }` or a non-disclosing error (`ROOM_NOT_FOUND`, `ROOM_FULL`, `MATCH_ALREADY_STARTED`, `INVALID_ROOM_CODE`, `ROOM_EXPIRED`), then connect via `client.joinById(roomId, ...)` verified in `onAuth`.
- **Consequence**: Eliminates accidental ghost-room creation on typos, enforces `maxClients = 2`, prevents duplicate self-joins, and isolates internal `roomId` from the human-facing code.

## ADR-004: Tailwind CSS v4 + Radix UI + Motion (`motion/react`)
- **Context**: Premium mobile-first UI requires accessible primitives, crisp dark-theme contrast, and 60fps purposeful animations respecting `prefers-reduced-motion`.
- **Decision**: Use Tailwind CSS v4 (`@tailwindcss/vite`), accessible Radix UI primitives (`@radix-ui/react-dialog`, `@radix-ui/react-tooltip`, etc.) wrapped in custom shadcn-style components, `lucide-react` icons, and `motion/react` with `<MotionConfig reducedMotion="user">`.
- **Consequence**: Minimal bundle size, full keyboard/screen-reader accessibility, and smooth mobile responsiveness down to 360px width.

## ADR-005: Separate Static Frontend & Stateful WebSocket Server Deployment
- **Context**: Serverless edge platforms (e.g., Vercel) cannot host long-lived stateful Colyseus WebSocket rooms.
- **Decision**: Deploy `apps/web` to Vercel (static/SPA) and `apps/server` to a persistent Node.js host (Railway, Fly.io, Render, or Colyseus Cloud) configured via `VITE_SERVER_URL` and `ALLOWED_ORIGINS`.
- **Consequence**: Production-grade WebSocket stability, clean CORS/origin validation, and optional future Redis presence scaling.
