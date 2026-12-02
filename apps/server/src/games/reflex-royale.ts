import {
  GAMES_METADATA,
  type AnswerValue,
  type ReflexRoyaleClientQuestion,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { randInt, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

export const reflexRoyaleGame: ServerGameModule<ReflexRoyaleClientQuestion> = {
  id: "reflex-royale",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<ReflexRoyaleClientQuestion> {
    const reflexSignalDelayMs = randInt(1_900, 4_400);
    const qId = `rr-${Date.now()}-${randInt(100, 999)}`;
    ctx.usedQuestionIds.add(qId);

    return {
      questionId: qId,
      gameId: "reflex-royale",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "reflex-royale",
        difficulty: ctx.difficulty,
        waitPrompt: "Steady... wait for GREEN",
        goPrompt: "TAP NOW!",
      },
      correctAnswer: true,
      correctDisplay: "Fastest valid tap after GO",
      explanation:
        "Reaction time is measured from the server-synchronized GO signal. Early taps count as a false start.",
      timeLimitMs: GAMES_METADATA["reflex-royale"].timeLimitMs,
      reflexSignalDelayMs,
    };
  },

  validate(_question, rawAnswer: AnswerValue) {
    const valid = rawAnswer === true || rawAnswer === "tap";
    return {
      correct: valid,
      formattedAnswer: valid ? "Valid tap" : "Invalid",
    };
  },
};
