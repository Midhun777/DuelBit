import {
  DEFAULT_TOTAL_ROUNDS,
  GAMES_METADATA,
  GAME_IDS,
  type GameId,
  type MatchMode,
} from "@brain-brawl/shared";
import {
  Brain,
  Check,
  LogOut,
  Play,
  QrCode,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { PrimaryButton, SecondaryButton } from "../components/ui/Buttons";
import { ConnectionIndicator } from "../components/ui/FeedbackOverlays";
import { PlayerCard } from "../components/ui/PlayerComponents";
import { CopyCodeButton, QRCodeDisplay, RoomCodeDisplay } from "../components/ui/RoomSharing";
import { multiplayer } from "../multiplayer/colyseusClient";
import { useMatchStore } from "../stores/matchStore";
import { cn } from "../utils/cn";
import { soundFx } from "../utils/sound";

const MODE_INFO: {
  id: MatchMode;
  title: string;
  desc: string;
  icon: typeof Shuffle;
}[] = [
  {
    id: "RANDOM_BRAWL",
    title: "Random Brawl",
    desc: "5 surprise games with escalating difficulty",
    icon: Shuffle,
  },
  {
    id: "IQ_CHALLENGE",
    title: "IQ Challenge",
    desc: "Curated logic, math, memory & visual gauntlet",
    icon: Brain,
  },
  {
    id: "CUSTOM_MATCH",
    title: "Custom Match",
    desc: "Host selects the exact 5-round lineup",
    icon: SlidersHorizontal,
  },
];

export function LobbyPage() {
  const roomCode = useMatchStore((s) => s.roomCode) || "------";
  const mySessionId = useMatchStore((s) => s.mySessionId);
  const hostSessionId = useMatchStore((s) => s.hostSessionId);
  const playersMap = useMatchStore((s) => s.players);
  const matchMode = useMatchStore((s) => s.matchMode);
  const selectedGames = useMatchStore((s) => s.selectedGames);

  const [showQr, setShowQr] = useState(false);

  const players = Object.values(playersMap);
  const me = mySessionId ? playersMap[mySessionId] ?? null : null;
  const opponent = players.find((p) => p.sessionId !== mySessionId) ?? null;
  const isHost = Boolean(mySessionId && mySessionId === hostSessionId);

  const bothConnected = players.length === 2 && players.every((p) => p.connected);
  const bothReady = bothConnected && players.every((p) => p.ready);

  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/?join=${roomCode}`
      : `/?join=${roomCode}`;

  const handleToggleReady = () => {
    if (!me) return;
    soundFx.ready();
    multiplayer.setReady(!me.ready);
  };

  const handleModeChange = (mode: MatchMode) => {
    if (!isHost) return;
    soundFx.tap();
    if (mode === "CUSTOM_MATCH") {
      const lineup: GameId[] =
        selectedGames.length === DEFAULT_TOTAL_ROUNDS
          ? selectedGames
          : GAME_IDS.slice(0, DEFAULT_TOTAL_ROUNDS);
      multiplayer.updateMatchConfig("CUSTOM_MATCH", lineup);
    } else {
      multiplayer.updateMatchConfig(mode);
    }
  };

  const handleToggleCustomGame = (gameId: GameId) => {
    if (!isHost || matchMode !== "CUSTOM_MATCH") return;
    soundFx.tap();
    const current = [...selectedGames];
    if (current.includes(gameId)) {
      if (current.length <= 1) return;
      const filtered = current.filter((g) => g !== gameId);
      while (filtered.length < DEFAULT_TOTAL_ROUNDS) {
        filtered.push(filtered[0] ?? gameId);
      }
      multiplayer.updateMatchConfig("CUSTOM_MATCH", filtered);
    } else {
      const next = [...current.slice(1), gameId].slice(0, DEFAULT_TOTAL_ROUNDS);
      while (next.length < DEFAULT_TOTAL_ROUNDS) {
        next.push(gameId);
      }
      multiplayer.updateMatchConfig("CUSTOM_MATCH", next);
    }
  };

  const handleCustomSlotChange = (slotIdx: number, gameId: GameId) => {
    if (!isHost) return;
    const base: GameId[] =
      selectedGames.length === DEFAULT_TOTAL_ROUNDS
        ? [...selectedGames]
        : [...GAME_IDS.slice(0, DEFAULT_TOTAL_ROUNDS)];
    base[slotIdx] = gameId;
    useMatchStore.setState({ matchMode: "CUSTOM_MATCH", selectedGames: base });
    multiplayer.updateMatchConfig("CUSTOM_MATCH", base);
  };

  return (
    <div className="min-h-dvh bg-[#0B0B10] px-4 py-5 sm:py-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600">
              <Brain className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="font-display text-base font-extrabold text-white">Private Lobby</h1>
              <p className="text-xs text-zinc-400">
                {bothConnected ? "2/2 Players Connected" : "Waiting for Player 2"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ConnectionIndicator />
            <SecondaryButton
              size="sm"
              onClick={() => void multiplayer.leaveRoom()}
              aria-label="Leave room"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Leave</span>
            </SecondaryButton>
          </div>
        </div>

        {/* Room Code & Invite Card */}
        <section className="rounded-3xl border border-white/10 bg-[#12121B] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Private Room Code
              </span>
              <div>
                <RoomCodeDisplay code={roomCode} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyCodeButton text={roomCode} label="Copy Code" variant="code" />
              <CopyCodeButton text={joinUrl} label="Copy Link" variant="link" />
              <SecondaryButton
                size="sm"
                onClick={() => setShowQr((q) => !q)}
                aria-expanded={showQr}
              >
                <QrCode className="h-4 w-4" />
                QR
              </SecondaryButton>
            </div>
          </div>

          {showQr && (
            <div className="pt-3 border-t border-white/8 flex flex-col sm:flex-row items-center gap-4">
              <QRCodeDisplay url={joinUrl} />
              <div className="text-center sm:text-left space-y-1">
                <p className="text-sm font-semibold text-white">Scan on another phone</p>
                <p className="text-xs text-zinc-400 max-w-xs">
                  Opening this QR link pre-fills room <span className="font-mono text-zinc-200">{roomCode}</span> for instant joining.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Players */}
        <section className="space-y-3" aria-label="Players in room">
          <div className="grid gap-3 sm:grid-cols-2">
            <PlayerCard player={me} isSelf showReadyStatus />
            <PlayerCard player={opponent} showReadyStatus />
          </div>
        </section>

        {/* Match Configuration */}
        <section className="rounded-3xl border border-white/10 bg-[#12121B] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-white">Match Mode</h2>
              <p className="text-xs text-zinc-400">
                {isHost ? "Choose how the 5 rounds are picked." : "Host controls match settings."}
              </p>
            </div>
            <span className="rounded-full bg-white/6 px-2.5 py-1 text-xs font-semibold text-zinc-300">
              5 Rounds
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {MODE_INFO.map((m) => {
              const Icon = m.icon;
              const active = matchMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => handleModeChange(m.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all",
                    isHost ? "cursor-pointer" : "cursor-default",
                    active
                      ? "border-violet-400/70 bg-violet-500/15 text-white"
                      : "border-white/10 bg-[#161622] text-zinc-300 hover:border-white/20 disabled:hover:border-white/10"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon className={cn("h-4 w-4", active ? "text-violet-300" : "text-zinc-400")} />
                    {active && <Check className="h-4 w-4 text-violet-300" />}
                  </div>
                  <div className="font-display text-sm font-bold">{m.title}</div>
                  <div className="text-xs text-zinc-400 leading-snug">{m.desc}</div>
                </button>
              );
            })}
          </div>

          {matchMode === "CUSTOM_MATCH" && (
            <div className="pt-3 border-t border-white/8 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Custom 5-Round Lineup
              </div>
              <div className="grid gap-2 sm:grid-cols-5">
                {Array.from({ length: DEFAULT_TOTAL_ROUNDS }).map((_, idx) => {
                  const chosen =
                    selectedGames[idx] ?? GAME_IDS[idx % GAME_IDS.length]!;
                  return (
                    <div key={idx} className="space-y-1">
                      <label className="text-[11px] font-medium text-zinc-400">
                        Round {idx + 1}
                      </label>
                      <select
                        disabled={!isHost}
                        value={chosen}
                        onChange={(e) => handleCustomSlotChange(idx, e.target.value as GameId)}
                        onClick={() => {
                          if (!selectedGames.length && isHost) {
                            handleToggleCustomGame(chosen);
                          }
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-white/12 bg-[#0D0D14] px-2.5 text-xs font-semibold text-zinc-100 focus:border-violet-400 focus:outline-none"
                      >
                        {GAME_IDS.map((gid) => (
                          <option key={gid} value={gid}>
                            {GAMES_METADATA[gid].shortTitle}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Ready & Start Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1 safe-bottom">
          <SecondaryButton
            size="lg"
            onClick={handleToggleReady}
            className={cn(
              "sm:flex-1",
              me?.ready && "border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20"
            )}
          >
            {me?.ready ? "Ready! (Tap to Cancel)" : "Ready Up"}
          </SecondaryButton>

          {isHost ? (
            <PrimaryButton
              size="lg"
              disabled={!bothReady}
              onClick={() => {
                soundFx.tap();
                multiplayer.startMatch();
              }}
              className="sm:flex-1"
            >
              <Play className="h-4 w-4" />
              {bothReady
                ? "Start Brawl"
                : !bothConnected
                ? "Waiting for Opponent"
                : "Waiting for Both Ready"}
            </PrimaryButton>
          ) : (
            <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-[#12121B] px-5 py-3.5 text-sm font-medium text-zinc-300 sm:flex-1">
              {bothReady
                ? "Waiting for host to start..."
                : "Ready up to begin the match"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
