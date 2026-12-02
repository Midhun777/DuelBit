import type { Difficulty, GameId } from "../constants/games.js";

export type PatternShape = "circle" | "triangle" | "square" | "diamond" | "hexagon" | "star";
export type PatternFill = "solid" | "outline" | "striped";

export interface VisualCell {
  shape: PatternShape;
  color: string;
  rotationDeg: number;
  count: number;
  fill: PatternFill;
  scale?: number;
}

export interface NumberDetectiveClientQuestion {
  gameId: "number-detective";
  difficulty: Difficulty;
  sequence: (number | null)[]; // null marks the missing ? slot
  options: number[];
}

export interface MindTrapColorOption {
  id: string;
  label: string;
  hex: string;
}

export interface MindTrapClientQuestion {
  gameId: "mind-trap";
  difficulty: Difficulty;
  promptMode: "ink" | "word";
  promptText: string;
  displayedWord: string;
  inkColorId: string;
  inkColorHex: string;
  options: MindTrapColorOption[];
}

export interface PatternMasterClientQuestion {
  gameId: "pattern-master";
  difficulty: Difficulty;
  gridSize: 2 | 3;
  cells: (VisualCell | null)[]; // null is the missing target cell
  options: VisualCell[];
}

export interface MemoryClashClientQuestion {
  gameId: "memory-clash";
  difficulty: Difficulty;
  gridSize: 3 | 4;
  sequence: number[]; // tile indices shown during playback phase only
  stepDurationMs: number;
  gapDurationMs: number;
  playbackTotalMs: number;
}

export interface MathPanicClientQuestion {
  gameId: "math-panic";
  difficulty: Difficulty;
  expression: string;
  allowNegative: boolean;
}

export interface LogicDuelClientQuestion {
  gameId: "logic-duel";
  difficulty: Difficulty;
  prompt: string;
  options: string[];
}

export interface ReflexRoyaleClientQuestion {
  gameId: "reflex-royale";
  difficulty: Difficulty;
  waitPrompt: string;
  goPrompt: string;
}

export interface OddOneOutClientQuestion {
  gameId: "odd-one-out";
  difficulty: Difficulty;
  columns: 2 | 3 | 4;
  items: VisualCell[];
}

export type ClientQuestion =
  | NumberDetectiveClientQuestion
  | MindTrapClientQuestion
  | PatternMasterClientQuestion
  | MemoryClashClientQuestion
  | MathPanicClientQuestion
  | LogicDuelClientQuestion
  | ReflexRoyaleClientQuestion
  | OddOneOutClientQuestion;

export type AnswerValue = number | string | number[] | boolean;

export interface ServerRoundQuestion<T extends ClientQuestion = ClientQuestion> {
  questionId: string;
  gameId: GameId;
  difficulty: Difficulty;
  clientQuestion: T;
  correctAnswer: AnswerValue;
  correctDisplay: string;
  explanation: string;
  timeLimitMs: number;
  // Reflex Royale specific server-only delay
  reflexSignalDelayMs?: number;
}
