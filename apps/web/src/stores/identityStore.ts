import { AVATARS } from "@brain-brawl/shared";
import { create } from "zustand";

export interface PlayerIdentity {
  nickname: string;
  avatarId: string;
  playerToken: string;
}

const STORAGE_KEY = "brain_brawl_identity_v1";

function createPlayerToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `bb_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function loadInitialIdentity(): PlayerIdentity {
  const defaultAvatar = AVATARS[0]?.id ?? "volt-fox";
  if (typeof window === "undefined") {
    return { nickname: "", avatarId: defaultAvatar, playerToken: createPlayerToken() };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerIdentity>;
      return {
        nickname: typeof parsed.nickname === "string" ? parsed.nickname : "",
        avatarId:
          typeof parsed.avatarId === "string" && AVATARS.some((a) => a.id === parsed.avatarId)
            ? parsed.avatarId
            : defaultAvatar,
        playerToken:
          typeof parsed.playerToken === "string" && parsed.playerToken.length >= 12
            ? parsed.playerToken
            : createPlayerToken(),
      };
    }
  } catch {
    // Ignore storage failures in restricted contexts
  }
  const fresh: PlayerIdentity = {
    nickname: "",
    avatarId: defaultAvatar,
    playerToken: createPlayerToken(),
  };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore
  }
  return fresh;
}

interface IdentityStoreState extends PlayerIdentity {
  soundEnabled: boolean;
  setNickname: (nickname: string) => void;
  setAvatarId: (avatarId: string) => void;
  setIdentity: (nickname: string, avatarId: string) => void;
  toggleSound: () => void;
}

const initial = loadInitialIdentity();

function persist(identity: PlayerIdentity) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore
  }
}

export const useIdentityStore = create<IdentityStoreState>((set, get) => ({
  ...initial,
  soundEnabled: true,

  setNickname: (nickname) => {
    const next = { nickname, avatarId: get().avatarId, playerToken: get().playerToken };
    persist(next);
    set({ nickname });
  },

  setAvatarId: (avatarId) => {
    const next = { nickname: get().nickname, avatarId, playerToken: get().playerToken };
    persist(next);
    set({ avatarId });
  },

  setIdentity: (nickname, avatarId) => {
    const next = { nickname, avatarId, playerToken: get().playerToken };
    persist(next);
    set({ nickname, avatarId });
  },

  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
}));
