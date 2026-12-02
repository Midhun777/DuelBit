import type {
  AnswerValue,
  ClientQuestion,
  Difficulty,
  GameId,
  ServerRoundQuestion,
} from "@brain-brawl/shared";

export interface GameGeneratorContext {
  difficulty: Difficulty;
  usedQuestionIds: Set<string>;
}

export interface ValidationResult {
  correct: boolean;
  formattedAnswer: string;
}

export interface ServerGameModule<T extends ClientQuestion = ClientQuestion> {
  id: GameId;
  generate(ctx: GameGeneratorContext): ServerRoundQuestion<T>;
  validate(question: ServerRoundQuestion<T>, rawAnswer: AnswerValue): ValidationResult;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
