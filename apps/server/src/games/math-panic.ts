import {
  GAMES_METADATA,
  type AnswerValue,
  type Difficulty,
  type MathPanicClientQuestion,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { randInt, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

function generateArithmetic(difficulty: Difficulty): {
  id: string;
  expression: string;
  answer: number;
  explanation: string;
} {
  if (difficulty === "easy") {
    const op = randInt(0, 2);
    if (op === 0) {
      const a = randInt(12, 68);
      const b = randInt(11, 49);
      return {
        id: `mp-add-${a}-${b}`,
        expression: `${a} + ${b}`,
        answer: a + b,
        explanation: `${a} + ${b} = ${a + b}.`,
      };
    }
    if (op === 1) {
      const b = randInt(12, 38);
      const ans = randInt(11, 55);
      const a = b + ans;
      return {
        id: `mp-sub-${a}-${b}`,
        expression: `${a} − ${b}`,
        answer: ans,
        explanation: `${a} − ${b} = ${ans}.`,
      };
    }
    const a = randInt(4, 12);
    const b = randInt(3, 9);
    return {
      id: `mp-mul-${a}-${b}`,
      expression: `${a} × ${b}`,
      answer: a * b,
      explanation: `${a} × ${b} = ${a * b}.`,
    };
  }

  if (difficulty === "medium") {
    const op = randInt(0, 2);
    if (op === 0) {
      const a = randInt(13, 28);
      const b = randInt(4, 9);
      return {
        id: `mp-m2-${a}-${b}`,
        expression: `${a} × ${b}`,
        answer: a * b,
        explanation: `${a} × ${b} = ${a * b}.`,
      };
    }
    if (op === 1) {
      const divisor = randInt(4, 14);
      const quotient = randInt(6, 18);
      const dividend = divisor * quotient;
      return {
        id: `mp-div-${dividend}-${divisor}`,
        expression: `${dividend} ÷ ${divisor}`,
        answer: quotient,
        explanation: `${dividend} ÷ ${divisor} = ${quotient}.`,
      };
    }
    const a = randInt(35, 89);
    const b = randInt(24, 67);
    const c = randInt(11, 29);
    return {
      id: `mp-tri-${a}-${b}-${c}`,
      expression: `${a} + ${b} − ${c}`,
      answer: a + b - c,
      explanation: `${a} + ${b} = ${a + b}, then − ${c} = ${a + b - c}.`,
    };
  }

  // Hard: two-step order of operations
  const variant = randInt(0, 1);
  if (variant === 0) {
    const a = randInt(7, 15);
    const b = randInt(4, 9);
    const c = randInt(12, 34);
    const ans = a * b + c;
    return {
      id: `mp-h1-${a}-${b}-${c}`,
      expression: `${a} × ${b} + ${c}`,
      answer: ans,
      explanation: `Multiply first: ${a} × ${b} = ${a * b}, then + ${c} = ${ans}.`,
    };
  }

  const a = randInt(6, 14);
  const b = randInt(3, 9);
  const c = randInt(4, 8);
  const ans = (a + b) * c;
  return {
    id: `mp-h2-${a}-${b}-${c}`,
    expression: `(${a} + ${b}) × ${c}`,
    answer: ans,
    explanation: `Parentheses first: ${a} + ${b} = ${a + b}, then × ${c} = ${ans}.`,
  };
}

export const mathPanicGame: ServerGameModule<MathPanicClientQuestion> = {
  id: "math-panic",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<MathPanicClientQuestion> {
    let chosen = generateArithmetic(ctx.difficulty);
    for (let i = 0; i < 12; i++) {
      if (!ctx.usedQuestionIds.has(chosen.id)) break;
      chosen = generateArithmetic(ctx.difficulty);
    }
    ctx.usedQuestionIds.add(chosen.id);

    return {
      questionId: chosen.id,
      gameId: "math-panic",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "math-panic",
        difficulty: ctx.difficulty,
        expression: chosen.expression,
        allowNegative: false,
      },
      correctAnswer: chosen.answer,
      correctDisplay: String(chosen.answer),
      explanation: chosen.explanation,
      timeLimitMs: GAMES_METADATA["math-panic"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const str = String(rawAnswer).trim();
    if (!str || !/^-?\d+$/.test(str)) {
      return { correct: false, formattedAnswer: "Invalid" };
    }
    const num = Number(str);
    return {
      correct: num === question.correctAnswer,
      formattedAnswer: str,
    };
  },
};
