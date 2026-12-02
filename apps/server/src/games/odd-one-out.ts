import {
  GAMES_METADATA,
  type AnswerValue,
  type OddOneOutClientQuestion,
  type PatternFill,
  type PatternShape,
  type ServerRoundQuestion,
  type VisualCell,
} from "@brain-brawl/shared";
import { randInt, shuffleArray, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

const SHAPES: PatternShape[] = ["circle", "triangle", "square", "diamond", "hexagon", "star"];
const COLORS = ["#8B5CF6", "#3B82F6", "#10B981", "#F59E0B", "#EC4899"];
const FILLS: PatternFill[] = ["solid", "outline", "striped"];

export const oddOneOutGame: ServerGameModule<OddOneOutClientQuestion> = {
  id: "odd-one-out",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<OddOneOutClientQuestion> {
    const columns: 2 | 3 | 4 =
      ctx.difficulty === "easy" ? 2 : ctx.difficulty === "medium" ? 3 : 4;
    const total = ctx.difficulty === "easy" ? 4 : ctx.difficulty === "medium" ? 9 : 12;

    const baseShape = shuffleArray(SHAPES)[0]!;
    const baseColor = shuffleArray(COLORS)[0]!;
    const baseFill = ctx.difficulty === "easy" ? "solid" : shuffleArray(FILLS)[0]!;
    const baseCount = ctx.difficulty === "hard" ? randInt(2, 3) : 1;
    const baseRotation =
      ctx.difficulty === "easy"
        ? 0
        : (["triangle", "diamond"].includes(baseShape) ? randInt(0, 3) * 90 : 0);

    const baseItem: VisualCell = {
      shape: baseShape,
      color: baseColor,
      rotationDeg: baseRotation,
      count: baseCount,
      fill: baseFill,
      scale: 1,
    };

    let oddItem: VisualCell = { ...baseItem };
    let reason = "";

    if (ctx.difficulty === "easy") {
      if (Math.random() < 0.5) {
        const altShape = SHAPES.find((s) => s !== baseShape)!;
        oddItem = { ...baseItem, shape: altShape };
        reason = `One tile has a different shape (${altShape} instead of ${baseShape}).`;
      } else {
        const altColor = COLORS.find((c) => c !== baseColor)!;
        oddItem = { ...baseItem, color: altColor };
        reason = "One tile has a distinct color.";
      }
    } else if (ctx.difficulty === "medium") {
      const mode = randInt(0, 2);
      if (mode === 0) {
        const altFill = FILLS.find((f) => f !== baseFill)!;
        oddItem = { ...baseItem, fill: altFill };
        reason = `One tile uses ${altFill} fill instead of ${baseFill}.`;
      } else if (mode === 1) {
        const rotShape: PatternShape = "triangle";
        baseItem.shape = rotShape;
        oddItem = { ...baseItem, rotationDeg: (baseItem.rotationDeg + 180) % 360 };
        reason = "One triangle is rotated 180° relative to the others.";
      } else {
        oddItem = { ...baseItem, count: baseCount + 1 };
        reason = `One tile displays ${oddItem.count} elements instead of ${baseCount}.`;
      }
    } else {
      // Hard: subtle 45-deg rotation on diamond/triangle, count 3 vs 4, or scale/fill
      const mode = randInt(0, 2);
      if (mode === 0) {
        baseItem.shape = "triangle";
        oddItem = { ...baseItem, rotationDeg: (baseItem.rotationDeg + 90) % 360 };
        reason = "One triangle is rotated 90° differently from all the rest.";
      } else if (mode === 1) {
        baseItem.count = 3;
        oddItem = { ...baseItem, count: 4 };
        reason = "One tile contains 4 shapes while all others contain 3.";
      } else {
        const altFill = FILLS.find((f) => f !== baseFill)!;
        oddItem = { ...baseItem, fill: altFill };
        reason = `One tile has ${altFill} shading instead of ${baseFill}.`;
      }
    }

    const oddIndex = randInt(0, total - 1);
    const items: VisualCell[] = Array.from({ length: total }, (_, idx) =>
      idx === oddIndex ? { ...oddItem } : { ...baseItem }
    );

    const qId = `ooo-${ctx.difficulty}-${oddIndex}-${baseItem.shape}-${oddItem.fill}-${oddItem.rotationDeg}-${oddItem.count}`;
    ctx.usedQuestionIds.add(qId);

    return {
      questionId: qId,
      gameId: "odd-one-out",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "odd-one-out",
        difficulty: ctx.difficulty,
        columns,
        items,
      },
      correctAnswer: oddIndex,
      correctDisplay: `Tile #${oddIndex + 1}`,
      explanation: `${reason} (Tile #${oddIndex + 1}).`,
      timeLimitMs: GAMES_METADATA["odd-one-out"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const idx = typeof rawAnswer === "number" ? rawAnswer : Number(rawAnswer);
    const total = question.clientQuestion.items.length;
    const correct = Number.isInteger(idx) && idx === question.correctAnswer;
    return {
      correct,
      formattedAnswer:
        Number.isInteger(idx) && idx >= 0 && idx < total ? `Tile #${idx + 1}` : "No answer",
    };
  },
};
