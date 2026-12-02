import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Link2 } from "lucide-react";
import { cn } from "../../utils/cn";

export function RoomCodeDisplay({ code }: { code: string }) {
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-2xl border border-violet-500/30 bg-[#141322] px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      aria-label={`Room code ${code}`}
    >
      {code.split("").map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          className="font-mono text-2xl sm:text-3xl font-bold tracking-wider text-white w-7 sm:w-8 text-center"
        >
          {char}
        </span>
      ))}
    </div>
  );
}

export function CopyCodeButton({
  text,
  label = "Copy Code",
  variant = "code",
  className,
}: {
  text: string;
  label?: string;
  variant?: "code" | "link";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all cursor-pointer",
        "border border-white/12 bg-[#181824] hover:bg-[#222234] text-zinc-100 active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
        copied && "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        className
      )}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" />
          Copied!
        </>
      ) : (
        <>
          {variant === "link" ? <Link2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {label}
        </>
      )}
    </button>
  );
}

export function QRCodeDisplay({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: 180,
      margin: 2,
      color: {
        dark: "#0B0B10",
        light: "#FFFFFF",
      },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        // Ignore QR error
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (!dataUrl) {
    return (
      <div className="h-[144px] w-[144px] rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
    );
  }

  return (
    <div className="inline-flex flex-col items-center rounded-2xl bg-white p-2.5 shadow-lg">
      <img
        src={dataUrl}
        alt="Scan QR code to join room"
        className="h-[132px] w-[132px] rounded-lg"
      />
    </div>
  );
}
