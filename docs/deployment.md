# BRAIN BRAWL — Deployment Guide

## Architecture Split

Because BRAIN BRAWL uses stateful WebSocket rooms via Colyseus 0.18, the frontend and backend deploy separately:
- **Frontend (`apps/web`)**: Static build deployed to Vercel (`vite build` -> `dist/`).
- **Game Server (`apps/server`)**: Persistent Node.js process deployed to Railway, Render, Fly.io, or Colyseus Cloud (`npm run build -w @brain-brawl/server && npm run start -w @brain-brawl/server`).

## Environment Variables

See `.env.example` at the repository root:
- `PORT`: Server listening port (default `2567`)
- `ALLOWED_ORIGINS`: Comma-separated allowed frontend origins (e.g. `https://brainbrawl.vercel.app`)
- `VITE_SERVER_URL`: Public HTTPS/WSS or HTTP/WS base URL of the game server (e.g. `https://api.brainbrawl.example.com`)
- `REDIS_URL` *(optional)*: Enables Colyseus `RedisPresence` + `RedisDriver` for multi-instance horizontal scaling.

## Health & Shutdown

- `GET /health` returns `{ status: "ok", uptimeSeconds, activeRooms, version }`.
- Server handles `SIGINT` and `SIGTERM` gracefully, notifying connected clients and shutting down Colyseus cleanly.
