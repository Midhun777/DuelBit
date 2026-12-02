import {
  GAMES_METADATA,
  type AnswerValue,
  type Difficulty,
  type PatternFill,
  type PatternMasterClientQuestion,
  type PatternShape,
  type ServerRoundQuestion,
  type VisualCell,
} from "@brain-brawl/shared";
import { randInt, shuffleArray, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

const SHAPES: PatternShape[] = ["circle", "triangle", "square", "diamond", "hexagon", "star"];
const COLORS = ["#8B5CF6", "#3B82F6", "#10B981", "#F59E0B", "#EC4899"];
const FILLS: PatternFill[] = ["solid", "outline", "striped"];

function cellKey(c: VisualCell): string {
  return `${c.shape}|${c.color}|${((c.rotationDeg % 360) + 360) % 360}|${c.count}|${c.fill}`;
}

function buildPatternMatrix(difficulty: Difficulty): {
  id: string;
  gridSize: 2 | 3;
  cells: VisualCell[];
  answer: VisualCell;
  explanation: string;
} {
  if (difficulty === "easy") {
    // 2x2: Row defines shape, Column defines color
    const shapes = shuffleArray(SHAPES).slice(0, 2);
    const colors = shuffleArray(COLORS).slice(0, 2);
    const cells: VisualCell[] = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        cells.push({
          shape: shapes[r]!,
          color: colors[c]!,
          rotationDeg: 0,
          count: 1,
          fill: "solid",
        });
      }
    }
    const answer = cells[3]!;
    return {
      id: `pm-easy-${shapes.join("-")}-${colors.join("-")}`,
      gridSize: 2,
      cells,
      answer,
      explanation: `Each row shares the same shape (${shapes[1]}) and each column shares the same color.`,
    };
  }

  if (difficulty === "medium") {
    const variant = randInt(0, 1);
    if (variant === 0) {
      // 3x3: Row = shape, Column = dot/item count (1, 2, 3) + color
      const shapes = shuffleArray(SHAPES).slice(0, 3);
      const colors = shuffleArray(COLORS).slice(0, 3);
      const cells: VisualCell[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          cells.push({
            shape: shapes[r]!,
            color: colors[c]!,
            rotationDeg: 0,
            count: c + 1,
            fill: "solid",
          });
        }
      }
      const answer = cells[8]!;
      return {
        id: `pm-med-cnt-${shapes.join("-")}`,
        gridSize: 3,
        cells,
        answer,
        explanation: `Row 3 uses ${shapes[2]}s, and Column 3 always has 3 items in the column color.`,
      };
    }

    // 3x3 Rotation progression across columns (+90 deg per step)
    const rotShapes: PatternShape[] = ["triangle", "diamond", "star"];
    const shapes = shuffleArray(rotShapes);
    const colors = shuffleArray(COLORS).slice(0, 3);
    const baseRot = randInt(0, 3) * 90;
    const cells: VisualCell[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        cells.push({
          shape: shapes[r]!,
          color: colors[r]!,
          rotationDeg: (baseRot + c * 90) % 360,
          count: 1,
          fill: FILLS[c]!,
        });
      }
    }
    const answer = cells[8]!;
    return {
      id: `pm-med-rot-${shapes.join("-")}-${baseRot}`,
      gridSize: 3,
      cells,
      answer,
      explanation: `Each row rotates +90° and cycles fill style (solid → outline → striped) across columns.`,
    };
  }

  // Hard: 3x3 Latin square of shapes & colors + fill progression
  const shapes = shuffleArray(SHAPES).slice(0, 3);
  const colors = shuffleArray(COLORS).slice(0, 3);
  const fills = shuffleArray(FILLS);
  const cells: VisualCell[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      cells.push({
        shape: shapes[(r + c) % 3]!,
        color: colors[(r + 2 * c) % 3]!,
        rotationDeg: 0,
        count: ((r + c) % 3) + 1,
        fill: fills[c]!,
      });
    }
  }
  const answer = cells[8]!;
  return {
    id: `pm-hard-latin-${shapes.join("-")}-${colors.join("-")}`,
    gridSize: 3,
    cells,
    answer,
    explanation: `Each row and column contains every shape, color, and count (1–3) once, while column 3 uses ${answer.fill} fill.`,
  };
}

function buildUniqueCellOptions(answer: VisualCell): { options: VisualCell[]; correctIndex: number } {
  const seen = new Set<string>([cellKey(answer)]);
  const distractors: VisualCell[] = [];

  const mutations: (() => VisualCell)[] = [
    () => ({
      ...answer,
      shape: SHAPES.find((s) => s !== answer.shape) ?? "hexagon",
    }),
    () => ({
      ...answer,
      color: COLORS.find((c) => c !== answer.color) ?? "#F43F5E",
    }),
    () => ({
      ...answer,
      count: answer.count === 3 ? 1 : answer.count + 1,
    }),
    () => ({
      ...answer,
      fill: FILLS.find((f) => f !== answer.fill) ?? "outline",
    }),
    () => ({
      ...answer,
      rotationDeg: (answer.rotationDeg + 90) % 360,
      shape: answer.shape === "circle" ? "triangle" : answer.shape,
    }),
    () => ({
      ...answer,
      shape: SHAPES.filter((s) => s !== answer.shape)[1] ?? "star",
      color: COLORS.filter((c) => c !== answer.color)[1] ?? "#EC4899",
    }),
  ];

  for (const mutate of shuffleArray(mutations)) {
    if (distractors.length >= 3) break;
    const cand = mutate();
    const k = cellKey(cand);
    if (!seen.has(k)) {
      seen.add(k);
      distractors.push(cand);
    }
  }

  let safety = 0;
  while (distractors.length < 3 && safety < 20) {
    const cand: VisualCell = {
      shape: SHAPES[safety % SHAPES.length]!,
      color: COLORS[safety % COLORS.length]!,
      rotationDeg: (safety * 90) % 360,
      count: (safety % 3) + 1,
      fill: FILLS[safety % FILLS.length]!,
    };
    const k = cellKey(cand);
    if (!seen.has(k)) {
      seen.add(k);
      distractors.push(cand);
    }
    safety++;
  }

  const options = shuffleArray([answer, ...distractors]);
  const correctIndex = options.findIndex((o) => cellKey(o) === cellKey(answer));
  return { options, correctIndex };
}

export const patternMasterGame: ServerGameModule<PatternMasterClientQuestion> = {
  id: "pattern-master",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<PatternMasterClientQuestion> {
    let built = buildPatternMatrix(ctx.difficulty);
    for (let i = 0; i < 8; i++) {
      if (!ctx.usedQuestionIds.has(built.id)) break;
      built = buildPatternMatrix(ctx.difficulty);
    }
    ctx.usedQuestionIds.add(built.id);

    const { options, correctIndex } = buildUniqueCellOptions(built.answer);
    const clientCells: (VisualCell | null)[] = built.cells.map((c, idx) =>
      idx === built.cells.length - 1 ? null : c
    );

    return {
      questionId: built.id,
      gameId: "pattern-master",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "pattern-master",
        difficulty: ctx.difficulty,
        gridSize: built.gridSize,
        cells: clientCells,
        options,
      },
      correctAnswer: correctIndex,
      correctDisplay: `Option ${String.fromCharCode(65 + correctIndex)}`,
      explanation: built.explanation,
      timeLimitMs: GAMES_METADATA["pattern-master"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const idx = typeof rawAnswer === "number" ? rawAnswer : Number(rawAnswer);
    const correct = Number.isInteger(idx) && idx === question.correctAnswer;
    return {
      correct,
      formattedAnswer:
        Number.isInteger(idx) && idx >= 0 && idx < 4
          ? `Option ${String.fromCharCode(65 + idx)}`
          : "No answer",
    };
  },
};
