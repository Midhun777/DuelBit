import {
  GAMES_METADATA,
  type AnswerValue,
  type MindTrapClientQuestion,
  type MindTrapColorOption,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { shuffleArray, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

const COLOR_POOL: MindTrapColorOption[] = [
  { id: "red", label: "RED", hex: "#F43F5E" },
  { id: "blue", label: "BLUE", hex: "#3B82F6" },
  { id: "green", label: "GREEN", hex: "#10B981" },
  { id: "yellow", label: "YELLOW", hex: "#F59E0B" },
  { id: "purple", label: "PURPLE", hex: "#A855F7" },
  { id: "cyan", label: "CYAN", hex: "#06B6D4" },
];

export const mindTrapGame: ServerGameModule<MindTrapClientQuestion> = {
  id: "mind-trap",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<MindTrapClientQuestion> {
    const promptMode: "ink" | "word" =
      ctx.difficulty === "hard" && Math.random() < 0.4 ? "word" : "ink";

    let picked: MindTrapColorOption[] = [];
    let qId = "";
    for (let attempt = 0; attempt < 12; attempt++) {
      picked = shuffleArray(COLOR_POOL).slice(0, 4);
      qId = `mt-${promptMode}-${picked[0]!.id}-${picked[1]!.id}`;
      if (!ctx.usedQuestionIds.has(qId)) break;
    }
    ctx.usedQuestionIds.add(qId);

    const wordColor = picked[0]!;
    const inkColor = picked[1]!; // Guaranteed distinct from wordColor
    const options = shuffleArray(picked);

    const correctColor = promptMode === "ink" ? inkColor : wordColor;
    const promptText =
      promptMode === "ink"
        ? "Select the INK COLOR of the word"
        : "TWIST: Select the WRITTEN WORD (ignore the ink!)";

    return {
      questionId: qId,
      gameId: "mind-trap",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "mind-trap",
        difficulty: ctx.difficulty,
        promptMode,
        promptText,
        displayedWord: wordColor.label,
        inkColorId: inkColor.id,
        inkColorHex: inkColor.hex,
        options,
      },
      correctAnswer: correctColor.id,
      correctDisplay: correctColor.label,
      explanation:
        promptMode === "ink"
          ? `The word "${wordColor.label}" was printed in ${inkColor.label} ink.`
          : `The prompt asked for the written word ("${wordColor.label}"), not its ${inkColor.label} ink.`,
      timeLimitMs: GAMES_METADATA["mind-trap"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const str = typeof rawAnswer === "string" ? rawAnswer.trim().toLowerCase() : "";
    const match = COLOR_POOL.find((c) => c.id === str);
    return {
      correct: str === question.correctAnswer,
      formattedAnswer: match ? match.label : "No answer",
    };
  },
};
