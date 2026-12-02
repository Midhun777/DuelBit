import { AVATARS } from "@brain-brawl/shared";
import { CheckCircle2, Crown, Wifi, WifiOff } from "lucide-react";
import { cn } from "../../utils/cn";
import type { ClientPlayerView } from "../../stores/matchStore";

export function PlayerAvatar({
  avatarId,
  size = "md",
  className,
}: {
  avatarId: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const avatar = AVATARS.find((a) => a.id === avatarId) ?? AVATARS[0]!;
  const sizes = {
    sm: "h-9 w-9 text-lg rounded-xl",
    md: "h-12 w-12 text-2xl rounded-2xl",
    lg: "h-16 w-16 text-3xl rounded-2xl",
    xl: "h-20 w-20 text-4xl rounded-3xl",
  };
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center bg-gradient-to-br shrink-0 select-none",
        "border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]",
        avatar.bgGradient,
        sizes[size],
        className
      )}
      aria-label={avatar.name}
    >
      <span role="img" aria-hidden="true">
        {avatar.badge}
      </span>
    </div>
  );
}

export function PlayerCard({
  player,
  isSelf,
  showReadyStatus = false,
  showScore = false,
}: {
  player: ClientPlayerView | null;
  isSelf?: boolean;
  showReadyStatus?: boolean;
  showScore?: boolean;
}) {
  if (!player) {
    return (
      <div className="flex items-center gap-3.5 rounded-2xl border border-dashed border-white/14 bg-[#111119]/70 p-4">
        <div className="h-12 w-12 rounded-2xl border border-white/10 bg-white/[0.03] flex items-center justify-center">
          <span className="h-2.5 w-2.5 rounded-full bg-violet-400/70 animate-pulse" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-300">Waiting for opponent...</p>
          <p className="text-xs text-zinc-500">Share the room code or QR link to invite Player 2</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-2xl border p-3.5 sm:p-4 transition-colors",
        isSelf
          ? "border-violet-500/35 bg-[#151423]"
          : "border-white/10 bg-[#12121B]",
        !player.connected && "opacity-75 border-amber-500/40"
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative">
          <PlayerAvatar avatarId={player.avatarId} size="md" />
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#12121B]",
              player.connected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
            )}
            title={player.connected ? "Connected" : "Reconnecting"}
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-semibold text-zinc-100 text-sm sm:text-base">
              {player.nickname}
            </span>
            {isSelf && (
              <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                You
              </span>
            )}
            {player.isHost && (
              <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-label="Room Host" />
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
            {player.connected ? (
              <span className="inline-flex items-center gap-1 text-emerald-400/90">
                <Wifi className="h-3 w-3" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-400">
                <WifiOff className="h-3 w-3" /> Reconnecting...
              </span>
            )}
            {player.streak >= 2 && (
              <span className="text-amber-300 font-medium">🔥 {player.streak} streak</span>
            )}
          </div>
        </div>
      </div>

      {showReadyStatus && (
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold shrink-0",
            player.ready
              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              : "bg-white/5 text-zinc-400 border border-white/10"
          )}
        >
          {player.ready && <CheckCircle2 className="h-3.5 w-3.5" />}
          {player.ready ? "Ready" : "Not ready"}
        </div>
      )}

      {showScore && (
        <div className="text-right shrink-0">
          <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums text-white">
            {player.score}
          </div>
          <div className="text-[11px] text-zinc-400">pts</div>
        </div>
      )}
    </div>
  );
}
