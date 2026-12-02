import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, Loader2, RefreshCw, Wifi, WifiOff, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useMatchStore } from "../../stores/matchStore";
import { cn } from "../../utils/cn";
import { PrimaryButton, SecondaryButton } from "./Buttons";

export function ConnectionIndicator() {
  const status = useMatchStore((s) => s.connectionStatus);
  const rttMs = useMatchStore((s) => s.rttMs);

  const label =
    status === "connected"
      ? rttMs !== null
        ? `${rttMs}ms`
        : "Live"
      : status === "reconnecting"
      ? "Reconnecting"
      : status === "connecting"
      ? "Connecting"
      : "Offline";

  const color =
    status === "connected"
      ? rttMs !== null && rttMs > 180
        ? "text-amber-300 border-amber-500/30 bg-amber-500/10"
        : "text-emerald-300 border-emerald-500/30 bg-emerald-500/10"
      : status === "reconnecting" || status === "connecting"
      ? "text-amber-300 border-amber-500/30 bg-amber-500/10"
      : "text-rose-300 border-rose-500/30 bg-rose-500/10";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums",
        color
      )}
      aria-label={`Network status: ${label}`}
    >
      {status === "connected" ? (
        <Wifi className="h-3.5 w-3.5" />
      ) : (
        <WifiOff className="h-3.5 w-3.5" />
      )}
      <span>{label}</span>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useMatchStore((s) => s.toasts);
  const dismissToast = useMatchStore((s) => s.dismissToast);

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-[90vw] sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className={cn(
              "pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm shadow-xl backdrop-blur-md",
              t.type === "error" && "border-rose-500/35 bg-rose-950/90 text-rose-100",
              t.type === "warning" && "border-amber-500/35 bg-amber-950/90 text-amber-100",
              t.type === "success" && "border-emerald-500/35 bg-emerald-950/90 text-emerald-100",
              t.type === "info" && "border-white/15 bg-[#181826]/95 text-zinc-100"
            )}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-white/60 hover:text-white cursor-pointer p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/12 bg-[#13131D] p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-display text-lg font-bold text-white">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="text-sm text-zinc-400 mt-1">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function LoadingState({ message = "Connecting to arena..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <Loader2 className="h-8 w-8 text-violet-400 animate-spin" />
      <p className="text-sm font-medium text-zinc-300">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  onHome,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  onHome?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <h3 className="font-display text-lg font-bold text-white">{title}</h3>
        <p className="mt-1 text-sm text-zinc-300">{message}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {onRetry && (
          <PrimaryButton onClick={onRetry} size="sm">
            <RefreshCw className="h-4 w-4" /> Retry
          </PrimaryButton>
        )}
        {onHome && (
          <SecondaryButton onClick={onHome} size="sm">
            Return Home
          </SecondaryButton>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/14 bg-[#11111A] p-8 text-center space-y-3">
      <h3 className="font-display text-base font-semibold text-white">{title}</h3>
      <p className="text-sm text-zinc-400 max-w-sm mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ReconnectionOverlay({
  onRetry,
  onLeave,
}: {
  onRetry: () => void;
  onLeave: () => void;
}) {
  const status = useMatchStore((s) => s.connectionStatus);
  const error = useMatchStore((s) => s.connectionError);
  const roomCode = useMatchStore((s) => s.roomCode);

  if (!roomCode || (status !== "reconnecting" && status !== "failed")) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl border border-white/12 bg-[#13131D] p-6 text-center space-y-4 shadow-2xl">
        {status === "reconnecting" ? (
          <>
            <Loader2 className="h-9 w-9 text-amber-400 animate-spin mx-auto" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">Reconnecting...</h3>
              <p className="text-sm text-zinc-400 mt-1">
                Restoring your seat in room <span className="font-mono text-zinc-200">{roomCode}</span>.
              </p>
            </div>
            <SecondaryButton size="sm" onClick={onLeave} className="w-full">
              Cancel & Leave
            </SecondaryButton>
          </>
        ) : (
          <ErrorState
            title="Connection Lost"
            message={error || "Disconnected from the game server."}
            onRetry={onRetry}
            onHome={onLeave}
          />
        )}
      </div>
    </div>
  );
}
