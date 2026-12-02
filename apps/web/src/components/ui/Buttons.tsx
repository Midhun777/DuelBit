import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const SIZE_CLASSES = {
  sm: "min-h-[40px] px-3.5 py-2 text-sm rounded-xl",
  md: "min-h-[46px] px-5 py-2.5 text-sm font-semibold rounded-xl",
  lg: "min-h-[52px] px-6 py-3.5 text-base font-semibold rounded-2xl",
};

export function PrimaryButton({
  loading = false,
  size = "md",
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 font-semibold text-white",
        "bg-gradient-to-b from-violet-500 to-violet-600 hover:from-violet-400 hover:to-violet-600",
        "active:scale-[0.98] transition-all duration-150",
        "shadow-[0_1px_0_0_rgba(255,255,255,0.22)_inset,0_10px_28px_-8px_rgba(139,92,246,0.55)]",
        "border border-violet-400/30",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]",
        "disabled:opacity-45 disabled:pointer-events-none cursor-pointer",
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function SecondaryButton({
  loading = false,
  size = "md",
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold text-zinc-100",
        "bg-[#181824] hover:bg-[#222234] active:scale-[0.98] transition-all duration-150",
        "border border-white/12 hover:border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]",
        "disabled:opacity-45 disabled:pointer-events-none cursor-pointer",
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-xl",
        "bg-[#151520] hover:bg-[#1E1E2E] text-zinc-300 hover:text-white",
        "border border-white/10 hover:border-white/20 transition-all duration-150 active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]",
        "disabled:opacity-40 disabled:pointer-events-none cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
