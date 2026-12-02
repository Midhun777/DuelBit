import {
  GAMES_METADATA,
  type AnswerValue,
  type Difficulty,
  type NumberDetectiveClientQuestion,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { randInt, shuffleArray, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

interface SequenceCandidate {
  id: string;
  sequence: number[];
  next: number;
  explanation: string;
}

function generateSequenceByDifficulty(difficulty: Difficulty): SequenceCandidate {
  if (difficulty === "easy") {
    const variant = randInt(0, 2);
    if (variant === 0) {
      // Arithmetic
      const start = randInt(2, 18);
      const step = randInt(3, 12);
      const seq = [0, 1, 2, 3].map((i) => start + i * step);
      const next = start + 4 * step;
      return {
        id: `nd-arith-${start}-${step}`,
        sequence: seq,
        next,
        explanation: `Each term increases by +${step} (${seq[3]} + ${step} = ${next}).`,
      };
    }
    if (variant === 1) {
      // Decreasing arithmetic
      const start = randInt(48, 85);
      const step = randInt(4, 11);
      const seq = [0, 1, 2, 3].map((i) => start - i * step);
      const next = start - 4 * step;
      return {
        id: `nd-sub-${start}-${step}`,
        sequence: seq,
        next,
        explanation: `Each term decreases by ${step} (${seq[3]} - ${step} = ${next}).`,
      };
    }
    // Simple geometric ×2 or ×3
    const base = randInt(2, 6);
    const ratio = randInt(2, 3);
    const seq = [0, 1, 2, 3].map((i) => base * ratio ** i);
    const next = base * ratio ** 4;
    return {
      id: `nd-geo-${base}-${ratio}`,
      sequence: seq,
      next,
      explanation: `Each term is multiplied by ${ratio} (${seq[3]} × ${ratio} = ${next}).`,
    };
  }

  if (difficulty === "medium") {
    const variant = randInt(0, 2);
    if (variant === 0) {
      // Increasing differences: +d, +2d, +3d, +4d
      const start = randInt(2, 14);
      const baseStep = randInt(2, 5);
      const seq = [start];
      for (let i = 1; i <= 4; i++) {
        seq.push(seq[i - 1]! + i * baseStep);
      }
      const next = seq.pop()!;
      return {
        id: `nd-diff-${start}-${baseStep}`,
        sequence: seq,
        next,
        explanation: `Differences grow by +${baseStep} each step (+${baseStep}, +${2 * baseStep}, +${3 * baseStep}, +${4 * baseStep}).`,
      };
    }
    if (variant === 1) {
      // Squares + offset
      const offset = randInt(0, 5);
      const shift = randInt(1, 4);
      const seq = [0, 1, 2, 3].map((i) => (i + shift) ** 2 + offset);
      const next = (4 + shift) ** 2 + offset;
      return {
        id: `nd-sq-${shift}-${offset}`,
        sequence: seq,
        next,
        explanation:
          offset === 0
            ? `Consecutive square numbers starting at ${shift}² (${4 + shift}² = ${next}).`
            : `Consecutive squares + ${offset} (${4 + shift}² + ${offset} = ${next}).`,
      };
    }
    // Multiply by 2 + k
    const start = randInt(2, 6);
    const add = randInt(1, 5);
    const seq = [start];
    for (let i = 0; i < 4; i++) {
      seq.push(seq[seq.length - 1]! * 2 + add);
    }
    const next = seq.pop()!;
    return {
      id: `nd-muladd-${start}-${add}`,
      sequence: seq,
      next,
      explanation: `Double the previous term and add ${add} (${seq[3]} × 2 + ${add} = ${next}).`,
    };
  }

  // Hard difficulty
  const variant = randInt(0, 2);
  if (variant === 0) {
    // Fibonacci-like sum of previous two
    const a = randInt(2, 7);
    const b = randInt(3, 9);
    const seq = [a, b];
    for (let i = 0; i < 4; i++) {
      seq.push(seq[seq.length - 1]! + seq[seq.length - 2]!);
    }
    const next = seq.pop()!;
    return {
      id: `nd-fib-${a}-${b}`,
      sequence: seq,
      next,
      explanation: `Each number is the sum of the two before it (${seq[seq.length - 2]} + ${seq[seq.length - 1]} = ${next}).`,
    };
  }
  if (variant === 1) {
    // Alternating two interleaved rules (+a, +b)
    const start = randInt(3, 12);
    const stepA = randInt(5, 11);
    const stepB = randInt(-4, -1);
    const seq = [start];
    for (let i = 0; i < 4; i++) {
      const prev = seq[seq.length - 1]!;
      seq.push(i % 2 === 0 ? prev + stepA : prev + stepB);
    }
    const next = seq.pop()!;
    return {
      id: `nd-alt-${start}-${stepA}-${stepB}`,
      sequence: seq,
      next,
      explanation: `Alternating rule: +${stepA}, then ${stepB}. Next step applies +${stepA} (${seq[3]} + ${stepA} = ${next}).`,
    };
  }

  // n^2 + n (pronic numbers) with shift
  const shift = randInt(1, 5);
  const seq = [0, 1, 2, 3].map((i) => {
    const n = i + shift;
    return n * (n + 1);
  });
  const nextN = 4 + shift;
  const next = nextN * (nextN + 1);
  return {
    id: `nd-pronic-${shift}`,
    sequence: seq,
    next,
    explanation: `Pattern n × (n + 1) for consecutive n (${nextN} × ${nextN + 1} = ${next}).`,
  };
}

function buildUniqueDistractors(correct: number): number[] {
  const candidates = new Set<number>([correct]);
  const offsets = shuffleArray([-12, -8, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8, 10, 12, 16]);
  for (const offset of offsets) {
    if (candidates.size >= 4) break;
    const val = correct + offset;
    if (val >= 0 && !candidates.has(val)) {
      candidates.add(val);
    }
  }
  let fallback = 1;
  while (candidates.size < 4) {
    candidates.add(correct + fallback * 5);
    fallback++;
  }
  return shuffleArray([...candidates]);
}

export const numberDetectiveGame: ServerGameModule<NumberDetectiveClientQuestion> = {
  id: "number-detective",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<NumberDetectiveClientQuestion> {
    let chosen: SequenceCandidate | null = null;
    for (let i = 0; i < 15; i++) {
      const candidate = generateSequenceByDifficulty(ctx.difficulty);
      if (!ctx.usedQuestionIds.has(candidate.id)) {
        chosen = candidate;
        break;
      }
    }
    if (!chosen) {
      chosen = generateSequenceByDifficulty(ctx.difficulty);
    }
    ctx.usedQuestionIds.add(chosen.id);

    const options = buildUniqueDistractors(chosen.next);

    return {
      questionId: chosen.id,
      gameId: "number-detective",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "number-detective",
        difficulty: ctx.difficulty,
        sequence: [...chosen.sequence, null],
        options,
      },
      correctAnswer: chosen.next,
      correctDisplay: String(chosen.next),
      explanation: chosen.explanation,
      timeLimitMs: GAMES_METADATA["number-detective"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const parsed = typeof rawAnswer === "number" ? rawAnswer : Number(rawAnswer);
    const correct = Number.isFinite(parsed) && parsed === question.correctAnswer;
    return {
      correct,
      formattedAnswer: Number.isFinite(parsed) ? String(parsed) : "No answer",
    };
  },
};
