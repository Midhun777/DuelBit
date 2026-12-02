import {
  GAMES_METADATA,
  type AnswerValue,
  type MemoryClashClientQuestion,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { randInt, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

export const memoryClashGame: ServerGameModule<MemoryClashClientQuestion> = {
  id: "memory-clash",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<MemoryClashClientQuestion> {
    const gridSize: 3 | 4 = ctx.difficulty === "hard" ? 4 : 3;
    const totalTiles = gridSize * gridSize;
    const seqLen = ctx.difficulty === "easy" ? 4 : ctx.difficulty === "medium" ? 5 : 6;
    const stepDurationMs = ctx.difficulty === "easy" ? 520 : ctx.difficulty === "medium" ? 440 : 390;
    const gapDurationMs = ctx.difficulty === "easy" ? 160 : 135;

    const sequence: number[] = [];
    for (let i = 0; i < seqLen; i++) {
      let next = randInt(0, totalTiles - 1);
      // Avoid immediate consecutive duplicate for clear perception
      while (sequence.length > 0 && next === sequence[sequence.length - 1]) {
        next = randInt(0, totalTiles - 1);
      }
      sequence.push(next);
    }

    const playbackTotalMs = seqLen * (stepDurationMs + gapDurationMs);
    const qId = `mc-${gridSize}-${sequence.join("-")}-${Date.now().toString(36)}`;
    ctx.usedQuestionIds.add(qId);

    return {
      questionId: qId,
      gameId: "memory-clash",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "memory-clash",
        difficulty: ctx.difficulty,
        gridSize,
        sequence,
        stepDurationMs,
        gapDurationMs,
        playbackTotalMs,
      },
      correctAnswer: sequence,
      correctDisplay: sequence.map((n) => `#${n + 1}`).join(" → "),
      explanation: `Exact tile order was ${sequence.map((n) => `#${n + 1}`).join(" → ")}.`,
      timeLimitMs: GAMES_METADATA["memory-clash"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const expected = question.correctAnswer as number[];
    if (!Array.isArray(rawAnswer)) {
      return { correct: false, formattedAnswer: "No answer" };
    }
    const clean = rawAnswer.map((n) => Number(n));
    const correct =
      clean.length === expected.length &&
      clean.every((val, idx) => Number.isInteger(val) && val === expected[idx]);

    return {
      correct,
      formattedAnswer: clean.length > 0 ? clean.map((n) => `#${n + 1}`).join(" → ") : "Empty",
    };
  },
};
