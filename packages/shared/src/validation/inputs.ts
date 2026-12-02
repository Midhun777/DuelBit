import { z } from "zod";
import { AVATAR_IDS, GAME_IDS, REACTION_EMOJIS } from "../constants/games.js";
import { DEFAULT_TOTAL_ROUNDS, normalizeRoomCode, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "../constants/room.js";

const BANNED_SUBSTRINGS = ["admin", "moderator", "system"];

export const NicknameSchema = z
  .string()
  .trim()
  .min(2, { error: "Nickname must be at least 2 characters." })
  .max(18, { error: "Nickname must be at most 18 characters." })
  .regex(/^[a-zA-Z0-9 _-]+$/, {
    error: "Use letters, numbers, spaces, hyphens, or underscores.",
  })
  .refine(
    (val) => {
      const lower = val.toLowerCase();
      return !BANNED_SUBSTRINGS.some((word) => lower === word);
    },
    { error: "That nickname is reserved." }
  );

export const AvatarIdSchema = z.enum(AVATAR_IDS as [string, ...string[]]);

export const PlayerTokenSchema = z
  .string()
  .trim()
  .min(12, { error: "Invalid player session token." })
  .max(128, { error: "Invalid player session token." });

export const RoomCodeSchema = z
  .string()
  .transform((val) => normalizeRoomCode(val))
  .refine(
    (val) =>
      val.length === ROOM_CODE_LENGTH &&
      [...val].every((ch) => ROOM_CODE_ALPHABET.includes(ch)),
    { error: "Enter a valid 6-character room code." }
  );

export const JoinOptionsSchema = z.object({
  nickname: NicknameSchema,
  avatarId: AvatarIdSchema,
  playerToken: PlayerTokenSchema,
  roomCode: RoomCodeSchema.optional(),
});

export const ResolveRoomRequestSchema = z.object({
  code: RoomCodeSchema,
});

export const MatchModeSchema = z.enum(["RANDOM_BRAWL", "IQ_CHALLENGE", "CUSTOM_MATCH"]);

export const GameIdSchema = z.enum(GAME_IDS);

export const UpdateMatchConfigSchema = z.object({
  matchMode: MatchModeSchema,
  selectedGames: z
    .array(GameIdSchema)
    .length(DEFAULT_TOTAL_ROUNDS)
    .optional(),
});

export const SubmitAnswerSchema = z.object({
  matchId: z.string().min(1).max(64),
  roundId: z.string().min(1).max(64),
  submissionId: z.string().min(4).max(64),
  answer: z.union([
    z.number().finite(),
    z.string().max(120),
    z.boolean(),
    z.array(z.number().int().min(0).max(31)).max(16),
  ]),
  reactionMs: z.number().finite().min(0).max(30_000).optional(),
  falseStart: z.boolean().optional(),
});

export const SendReactionSchema = z.object({
  emoji: z.enum(REACTION_EMOJIS),
});

export const PingClockSchema = z.object({
  clientSentAt: z.number().finite().nonnegative(),
});
