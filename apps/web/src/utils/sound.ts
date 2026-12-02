import { useIdentityStore } from "../stores/identityStore";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!useIdentityStore.getState().soundEnabled) return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq: number, durationSec: number, type: OscillatorType = "sine", gainVal = 0.06) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Ignore audio context restrictions
  }
}

export const soundFx = {
  tap: () => playTone(520, 0.06, "triangle", 0.04),
  ready: () => {
    playTone(523.25, 0.08, "sine", 0.05);
    setTimeout(() => playTone(659.25, 0.12, "sine", 0.05), 65);
  },
  correct: () => {
    playTone(587.33, 0.08, "sine", 0.06);
    setTimeout(() => playTone(880, 0.16, "sine", 0.06), 75);
  },
  wrong: () => {
    playTone(220, 0.14, "sawtooth", 0.04);
    setTimeout(() => playTone(165, 0.18, "sawtooth", 0.04), 100);
  },
  go: () => playTone(987.77, 0.14, "triangle", 0.07),
  tick: () => playTone(440, 0.04, "sine", 0.025),
};
