import { AVATARS, NicknameSchema } from "@brain-brawl/shared";
import { Check } from "lucide-react";
import { useState } from "react";
import { useIdentityStore } from "../stores/identityStore";
import { cn } from "../utils/cn";

export function IdentityPicker({
  onValidChange,
}: {
  onValidChange?: (valid: boolean) => void;
}) {
  const nickname = useIdentityStore((s) => s.nickname);
  const avatarId = useIdentityStore((s) => s.avatarId);
  const setNickname = useIdentityStore((s) => s.setNickname);
  const setAvatarId = useIdentityStore((s) => s.setAvatarId);
  const [touched, setTouched] = useState(false);

  const parsed = NicknameSchema.safeParse(nickname);
  const errorMsg = touched && !parsed.success ? parsed.error.issues[0]?.message : null;

  const handleNameChange = (val: string) => {
    setTouched(true);
    setNickname(val);
    onValidChange?.(NicknameSchema.safeParse(val).success);
  };

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="bb-nickname"
          className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2"
        >
          Your Nickname
        </label>
        <input
          id="bb-nickname"
          type="text"
          maxLength={18}
          value={nickname}
          onChange={(e) => handleNameChange(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="e.g. PixelWizard"
          autoComplete="off"
          className={cn(
            "w-full min-h-[48px] rounded-2xl border bg-[#0E0E16] px-4 py-3 text-base font-medium text-white placeholder:text-zinc-500",
            "focus:outline-none focus:ring-2 focus:ring-violet-500/70 transition-colors",
            errorMsg ? "border-rose-500/60" : "border-white/12 focus:border-violet-400"
          )}
        />
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className={errorMsg ? "text-rose-400" : "text-zinc-500"}>
            {errorMsg || "2–18 chars (letters, numbers, spaces, _ or -)"}
          </span>
          <span className="text-zinc-500 tabular-nums">{nickname.trim().length}/18</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Choose Avatar
          </span>
          <span className="text-xs font-medium text-violet-300">
            {AVATARS.find((a) => a.id === avatarId)?.name}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Avatar selection">
          {AVATARS.map((av) => {
            const active = av.id === avatarId;
            return (
              <button
                key={av.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={av.name}
                onClick={() => setAvatarId(av.id)}
                className={cn(
                  "relative flex h-14 items-center justify-center rounded-2xl border transition-all cursor-pointer",
                  "bg-gradient-to-br text-2xl select-none active:scale-95",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
                  av.bgGradient,
                  active
                    ? "border-white ring-2 ring-violet-400 shadow-lg"
                    : "border-white/15 opacity-75 hover:opacity-100"
                )}
              >
                <span aria-hidden="true">{av.badge}</span>
                {active && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-violet-500 text-white shadow">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
