import { NicknameSchema, RoomCodeSchema, normalizeRoomCode } from "@brain-brawl/shared";
import { ArrowLeft, ArrowRight, KeyRound } from "lucide-react";
import { useState } from "react";
import { IdentityPicker } from "../components/IdentityPicker";
import { IconButton, PrimaryButton } from "../components/ui/Buttons";
import { useIdentityStore } from "../stores/identityStore";

export function JoinPage({
  initialCode = "",
  onJoinRoom,
  onBack,
}: {
  initialCode?: string;
  onJoinRoom: (code: string) => Promise<void>;
  onBack: () => void;
}) {
  const nickname = useIdentityStore((s) => s.nickname);
  const [code, setCode] = useState(() => normalizeRoomCode(initialCode).slice(0, 6));
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validCode = RoomCodeSchema.safeParse(code).success;
  const validName = NicknameSchema.safeParse(nickname).success;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validCode) {
      setError("Enter a valid 6-character room code.");
      return;
    }
    if (!validName) {
      setError("Enter a valid nickname (2–18 characters).");
      return;
    }
    setJoining(true);
    try {
      await onJoinRoom(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#0B0B10] px-4 py-6 sm:py-12 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="Back to home">
            <ArrowLeft className="h-4 w-4" />
          </IconButton>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">Join Private Room</h1>
            <p className="text-sm text-zinc-400">Enter the 6-character code from your friend.</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/10 bg-[#12121B] p-5 sm:p-6 space-y-6 shadow-2xl"
        >
          <div>
            <label
              htmlFor="bb-room-code"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2"
            >
              Room Code
            </label>
            <div className="relative">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                id="bb-room-code"
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setError(null);
                  setCode(normalizeRoomCode(e.target.value).slice(0, 6));
                }}
                placeholder="ABC234"
                className="w-full min-h-[54px] rounded-2xl border border-white/14 bg-[#0B0B12] pl-11 pr-4 font-mono text-2xl font-bold tracking-[0.25em] text-white uppercase placeholder:text-zinc-600 placeholder:tracking-normal placeholder:text-base focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
              />
            </div>
          </div>

          <IdentityPicker />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          <PrimaryButton
            type="submit"
            size="lg"
            loading={joining}
            disabled={!validCode || !validName}
            className="w-full"
          >
            Join Room
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}
