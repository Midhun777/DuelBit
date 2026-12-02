# BRAIN BRAWL

Real-time authoritative 2-player multiplayer brain-game platform built with React 19, TypeScript, Tailwind CSS v4, Motion, Zustand, and Colyseus 0.18.

## Quick Start

### 1. Environment Setup

Copy `.env.example` to `.env` if you need custom ports or origins:

```bash
cp .env.example .env
```

### 2. Install & Build

```bash
npm install
npm run build
```

### 3. Run Locally (Server + Web)

```bash
npm run dev
```

- Web UI: `http://localhost:5173`
- Colyseus Server: `http://localhost:2567` (`GET /health`, `POST /api/rooms/resolve`)

### 4. Run Tests

```bash
# Unit, question quality, Colyseus integration & component tests
npm run test

# Two-browser Playwright E2E suite (desktop + mobile 390px)
npm run test:e2e
```

## Architecture & Docs

- [System Architecture](docs/architecture.md)
- [Architecture Decisions](docs/decisions.md)
- [Networking & Event Protocol](docs/networking.md)
- [Game Rules & Scoring](docs/game-rules.md)
- [Testing Plan](docs/testing.md)
- [Deployment Guide](docs/deployment.md)
