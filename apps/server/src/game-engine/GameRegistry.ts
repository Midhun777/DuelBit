import {
  GAMES_METADATA,
  GAME_IDS,
  IQ_CHALLENGE_LINEUP,
  type Difficulty,
  type GameId,
  type MatchMode,
} from "@brain-brawl/shared";
import type { ServerGameModule } from "./GameContract.js";
import { shuffleArray } from "./GameContract.js";
import { logicDuelGame } from "../games/logic-duel.js";
import { mathPanicGame } from "../games/math-panic.js";
import { memoryClashGame } from "../games/memory-clash.js";
import { mindTrapGame } from "../games/mind-trap.js";
import { numberDetectiveGame } from "../games/number-detective.js";
import { oddOneOutGame } from "../games/odd-one-out.js";
import { patternMasterGame } from "../games/pattern-master.js";
import { reflexRoyaleGame } from "../games/reflex-royale.js";

const REGISTERED_GAMES: Record<GameId, ServerGameModule<any>> = {
  "number-detective": numberDetectiveGame,
  "mind-trap": mindTrapGame,
  "pattern-master": patternMasterGame,
  "memory-clash": memoryClashGame,
  "math-panic": mathPanicGame,
  "logic-duel": logicDuelGame,
  "reflex-royale": reflexRoyaleGame,
  "odd-one-out": oddOneOutGame,
};

export function getGameModule(gameId: GameId): ServerGameModule<any> {
  return REGISTERED_GAMES[gameId] ?? numberDetectiveGame;
}

export function getAvailableGameIds(): GameId[] {
  return [...GAME_IDS];
}

export function selectMatchLineup(
  mode: MatchMode,
  totalRounds: number,
  customGames?: GameId[]
): GameId[] {
  if (mode === "CUSTOM_MATCH" && customGames && customGames.length === totalRounds) {
    return customGames.map((g) => (REGISTERED_GAMES[g] ? g : "number-detective"));
  }

  if (mode === "IQ_CHALLENGE") {
    return IQ_CHALLENGE_LINEUP.slice(0, totalRounds);
  }

  const pool = shuffleArray(GAME_IDS);
  return pool.slice(0, totalRounds);
}

export function difficultyForRound(roundIndex: number, totalRounds: number): Difficulty {
  if (roundIndex === 0) return "easy";
  if (roundIndex >= totalRounds - 2) return "hard";
  return "medium";
}

export function getGameMetadata(gameId: GameId) {
  return GAMES_METADATA[gameId];
}
