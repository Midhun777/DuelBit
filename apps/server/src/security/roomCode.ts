import { randomInt } from "node:crypto";
import type { Presence } from "colyseus";
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "@brain-brawl/shared";

export const ROOM_CODE_HASH_KEY = "brain_brawl:room_codes";

export function generateCryptoRoomCode(length = ROOM_CODE_LENGTH): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    const idx = randomInt(0, ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

export async function allocateUniqueRoomCode(
  presence: Presence,
  roomId: string,
  maxAttempts = 12
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generateCryptoRoomCode();
    const existing = await presence.hget(ROOM_CODE_HASH_KEY, candidate);
    if (!existing) {
      await presence.hset(ROOM_CODE_HASH_KEY, candidate, roomId);
      return candidate;
    }
  }
  throw new Error("Unable to allocate unique room code after multiple attempts.");
}

export async function releaseRoomCode(presence: Presence, roomCode: string): Promise<void> {
  if (!roomCode) return;
  await presence.hdel(ROOM_CODE_HASH_KEY, roomCode);
}

export async function lookupRoomIdByCode(
  presence: Presence,
  roomCode: string
): Promise<string | null> {
  const id = await presence.hget(ROOM_CODE_HASH_KEY, roomCode);
  return id || null;
}
