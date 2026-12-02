import {
  GAMES_METADATA,
  GAME_IDS,
  NicknameSchema,
} from "@brain-brawl/shared";
import {
  ArrowRight,
  Brain,
  Calculator,
  Eye,
  Grid3x3,
  Hash,
  Palette,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { IdentityPicker } from "../components/IdentityPicker";
import { PrimaryButton, SecondaryButton, IconButton } from "../components/ui/Buttons";
import { Modal } from "../components/ui/FeedbackOverlays";
import { useIdentityStore } from "../stores/identityStore";

const ICON_MAP = {
  Hash,
  Palette,
  Grid3x3,
  Sparkles,
  Calculator,
  Scale,
  Zap,
  Eye,
} as const;

export function LandingPage({
  onCreateRoom,
  onNavigateJoin,
}: {
  onCreateRoom: () => Promise<void>;
  onNavigateJoin: () => void;
}) {
  const nickname = useIdentityStore((s) => s.nickname);
  const soundEnabled = useIdentityStore((s) => s.soundEnabled);
  const toggleSound = useIdentityStore((s) => s.toggleSound);

  const [identityModalOpen, setIdentityModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleStartCreate = async () => {
    setCreateError(null);
    const valid = NicknameSchema.safeParse(nickname).success;
    if (!valid) {
      setIdentityModalOpen(true);
      return;
    }
    await executeCreate();
  };

  const executeCreate = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      await onCreateRoom();
      setIdentityModalOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not create room.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#0B0B10] text-zinc-100">
      {/* Subtle radial atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(139,92,246,0.22),rgba(59,130,246,0.08)_50%,transparent_80%)]"
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 shadow-lg shadow-violet-500/20">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            BRAIN BRAWL
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#13131D] px-3 py-1 text-xs font-medium text-zinc-300">
            <Users className="h-3.5 w-3.5 text-violet-400" />
            2-Player Private Arena
          </span>
          <IconButton
            onClick={toggleSound}
            aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
            title={soundEnabled ? "Sound On" : "Sound Off"}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </IconButton>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-12 space-y-16">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-center max-w-2xl mx-auto space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-300">
            <Zap className="h-3.5 w-3.5" />
            Real-Time 1v1 Multiplayer • No Sign-Up
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.06]">
            Think fast. Play smart.{" "}
            <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Destroy your friends.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Challenge a friend on any phone or browser in a 5-round gauntlet of speed, memory, logic,
            and pure cognitive chaos. Create a room and play in under a minute.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <PrimaryButton
              size="lg"
              loading={creating}
              onClick={handleStartCreate}
              className="sm:min-w-[200px]"
            >
              Create Room
              <ArrowRight className="h-4 w-4" />
            </PrimaryButton>
            <SecondaryButton
              size="lg"
              onClick={onNavigateJoin}
              className="sm:min-w-[180px]"
            >
              Join with Code
            </SecondaryButton>
          </div>

          {createError && (
            <p className="text-sm text-rose-400 font-medium" role="alert">
              {createError}
            </p>
          )}
        </motion.section>

        {/* How to play */}
        <section aria-labelledby="how-to-play-heading" className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 id="how-to-play-heading" className="font-display text-lg font-bold text-white">
              How a Brawl Works
            </h2>
            <span className="text-xs text-zinc-500">Under 60s to start</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Open a Private Room",
                desc: "Create a 6-character code or QR invite link. Zero accounts or downloads.",
              },
              {
                step: "02",
                title: "Pick Your Gauntlet",
                desc: "Choose Random Brawl, IQ Challenge, or hand-pick 5 mini-games.",
              },
              {
                step: "03",
                title: "Outscore & Outthink",
                desc: "Earn up to 150+ points per round with speed and streak bonuses.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/8 bg-[#12121B] p-5 space-y-2"
              >
                <span className="font-mono text-xs font-bold text-violet-400">{item.step}</span>
                <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8 Mini-games preview */}
        <section aria-labelledby="games-heading" className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="games-heading" className="font-display text-lg font-bold text-white">
                Eight Skill-Based Mini-Games
              </h2>
              <p className="text-sm text-zinc-400">
                Every round is server-synchronized and fair across devices.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {GAME_IDS.map((id) => {
              const g = GAMES_METADATA[id];
              const Icon = ICON_MAP[g.iconName];
              return (
                <div
                  key={id}
                  className="group rounded-2xl border border-white/8 bg-[#12121B] p-4 hover:border-white/16 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10"
                      style={{ backgroundColor: `${g.accentColor}20`, color: g.accentColor }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500">{g.category}</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white">{g.title}</h3>
                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{g.tagline}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy strip */}
        <section className="rounded-2xl border border-white/8 bg-[#111119] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
            <p className="text-xs sm:text-sm text-zinc-400">
              <strong className="text-zinc-200 font-semibold">Privacy-first by design:</strong>{" "}
              No login, no tracking cookies, and no chat spam. Your nickname stays in temporary
              session storage only for the match.
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/8 py-6 text-center text-xs text-zinc-500">
        BRAIN BRAWL • Authoritative 2-Player Multiplayer Arena
      </footer>

      {/* Identity confirmation modal before room creation */}
      <Modal
        open={identityModalOpen}
        onOpenChange={setIdentityModalOpen}
        title="Claim Your Arena Identity"
        description="Pick a nickname and avatar before opening your private room."
      >
        <div className="space-y-5">
          <IdentityPicker />
          {createError && (
            <p className="text-sm text-rose-400 font-medium" role="alert">
              {createError}
            </p>
          )}
          <PrimaryButton
            size="lg"
            loading={creating}
            disabled={!NicknameSchema.safeParse(nickname).success}
            onClick={executeCreate}
            className="w-full"
          >
            Open Private Room
          </PrimaryButton>
        </div>
      </Modal>
    </div>
  );
}
