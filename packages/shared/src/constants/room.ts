export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 6;
export const MAX_PLAYERS_PER_ROOM = 2;
export const DEFAULT_TOTAL_ROUNDS = 5;

export const RECONNECT_GRACE_MS = 30_000;
export const EMPTY_ROOM_EXPIRY_MS = 10 * 60_000;

export const MATCH_COUNTDOWN_MS = 3_000;
export const ROUND_PREPARE_MS = 2_400;
export const ROUND_RESULTS_MS = 4_500;
export const ROUND_SETTLE_DELAY_MS = 350;
export const DEADLINE_NETWORK_GRACE_MS = 200;

export const SCORING_CONFIG = {
  basePoints: 100,
  maxSpeedBonus: 50,
  streakThreshold: 3,
  streakBonus: 25,
  reflexWinBonus: 25,
} as const;

export const RATE_LIMITS = {
  maxPayloadBytes: 16_384,
  wsMessagesPerSecond: 12,
  reactionCooldownMs: 1_500,
  resolvePerMinutePerIp: 30,
} as const;

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidRoomCodeFormat(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (const ch of code) {
    if (!ROOM_CODE_ALPHABET.includes(ch)) return false;
  }
  return true;
}
