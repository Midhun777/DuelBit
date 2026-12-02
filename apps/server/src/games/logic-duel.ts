import {
  GAMES_METADATA,
  type AnswerValue,
  type Difficulty,
  type LogicDuelClientQuestion,
  type ServerRoundQuestion,
} from "@brain-brawl/shared";
import { shuffleArray, type GameGeneratorContext, type ServerGameModule } from "../game-engine/GameContract.js";

export interface LogicPuzzleItem {
  id: string;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const LOGIC_PUZZLE_BANK: LogicPuzzleItem[] = [
  // EASY
  {
    id: "ld-e1",
    difficulty: "easy",
    prompt: "Mia is taller than Leo. Leo is taller than Sam. Who is the shortest?",
    options: ["Mia", "Leo", "Sam", "Cannot be determined"],
    correctIndex: 2,
    explanation: "Mia > Leo > Sam, so Sam is the shortest.",
  },
  {
    id: "ld-e2",
    difficulty: "easy",
    prompt: "All blips are zaps. Every zap glows blue. Which statement MUST be true?",
    options: [
      "All blips glow blue",
      "All blue things are blips",
      "Some blips do not glow",
      "No zaps are blips",
    ],
    correctIndex: 0,
    explanation: "Since every blip is a zap and every zap glows blue, all blips glow blue.",
  },
  {
    id: "ld-e3",
    difficulty: "easy",
    prompt: "If it is Tuesday today, what day was 2 days before yesterday?",
    options: ["Friday", "Saturday", "Sunday", "Monday"],
    correctIndex: 1,
    explanation: "Yesterday was Monday. Two days before Monday is Saturday.",
  },
  {
    id: "ld-e4",
    difficulty: "easy",
    prompt: "A race has 5 runners. You overtake the runner in 2nd place. What place are you in now?",
    options: ["1st place", "2nd place", "3rd place", "4th place"],
    correctIndex: 1,
    explanation: "Taking over 2nd place puts you into 2nd place—1st place is still ahead.",
  },
  {
    id: "ld-e5",
    difficulty: "easy",
    prompt: "Box A has twice as many coins as Box B. Together they hold 18 coins. How many are in Box A?",
    options: ["6", "9", "12", "14"],
    correctIndex: 2,
    explanation: "If B = x, then 2x + x = 18 → x = 6, so Box A has 2 × 6 = 12 coins.",
  },
  {
    id: "ld-e6",
    difficulty: "easy",
    prompt: "If every red key opens Door X, and Door X is locked right now, what follows?",
    options: [
      "No red key has been used",
      "Red keys are broken",
      "Door X has no lock",
      "All keys are red",
    ],
    correctIndex: 0,
    explanation: "By contrapositive: if a red key opens Door X and Door X is still locked, no red key was used.",
  },
  {
    id: "ld-e7",
    difficulty: "easy",
    prompt: "Three clocks are set to 3:00, 6:00, and 9:00. Each gains 1 hour. What is the new middle time?",
    options: ["4:00", "7:00", "8:00", "10:00"],
    correctIndex: 1,
    explanation: "The times become 4:00, 7:00, and 10:00, so 7:00 is in the middle.",
  },
  {
    id: "ld-e8",
    difficulty: "easy",
    prompt: "Ava sits directly left of Ben. Ben sits directly left of Cleo. Who sits in the middle?",
    options: ["Ava", "Ben", "Cleo", "Cannot tell"],
    correctIndex: 1,
    explanation: "Left to right order is Ava, Ben, Cleo—so Ben is in the middle.",
  },

  // MEDIUM
  {
    id: "ld-m1",
    difficulty: "medium",
    prompt: "If the alarm rings, the vault locks. The vault is unlocked. What must be true?",
    options: [
      "The alarm did not ring",
      "The alarm rang late",
      "The vault is empty",
      "The alarm is broken",
    ],
    correctIndex: 0,
    explanation: "Modus tollens: P → Q and ¬Q implies ¬P (the alarm did not ring).",
  },
  {
    id: "ld-m2",
    difficulty: "medium",
    prompt: "4 friends finish a quiz. Kai beat Nora. Omar beat Kai. Liam finished right after Nora. Who came 3rd?",
    options: ["Omar", "Kai", "Nora", "Liam"],
    correctIndex: 2,
    explanation: "Order from 1st to 4th is Omar → Kai → Nora → Liam, so Nora is 3rd.",
  },
  {
    id: "ld-m3",
    difficulty: "medium",
    prompt: "A snail climbs 3m up a 9m wall each day, and slips 1m down each night. On which day does it reach the top?",
    options: ["Day 3", "Day 4", "Day 5", "Day 6"],
    correctIndex: 1,
    explanation: "After 3 full cycles it is at 6m. On Day 4 it climbs +3m to reach 9m before nightfall!",
  },
  {
    id: "ld-m4",
    difficulty: "medium",
    prompt: "Only one statement is true: (1) Prize is in Red. (2) Prize is not in Blue. (3) Prize is not in Red. Where is the prize?",
    options: ["Red box", "Blue box", "Green box", "Impossible"],
    correctIndex: 1,
    explanation: "If it's in Blue: (1) false, (2) false, (3) true — exactly one true statement!",
  },
  {
    id: "ld-m5",
    difficulty: "medium",
    prompt: "It takes 4 machines 4 minutes to make 4 widgets. How long does it take 10 machines to make 10 widgets?",
    options: ["1 minute", "4 minutes", "10 minutes", "40 minutes"],
    correctIndex: 1,
    explanation: "Each machine makes 1 widget in 4 minutes, so 10 machines working in parallel take 4 minutes.",
  },
  {
    id: "ld-m6",
    difficulty: "medium",
    prompt: "In a bag of 5 red and 5 blue marbles, how many must you draw blindfolded to guarantee 2 of the SAME color?",
    options: ["2", "3", "5", "6"],
    correctIndex: 1,
    explanation: "By the Pigeonhole Principle, 2 marbles could be 1 red + 1 blue; the 3rd guarantees a pair.",
  },
  {
    id: "ld-m7",
    difficulty: "medium",
    prompt: "No cats are reptiles. Some pets are cats. Which conclusion is guaranteed?",
    options: [
      "Some pets are not reptiles",
      "No pets are reptiles",
      "All reptiles are pets",
      "All pets are cats",
    ],
    correctIndex: 0,
    explanation: "The pets that are cats cannot be reptiles, so at least some pets are not reptiles.",
  },
  {
    id: "ld-m8",
    difficulty: "medium",
    prompt: "A code has 3 distinct digits. '482' has 1 correct digit in the right spot. '419' has 0 digits in the code. Which digit from '482' is eliminated?",
    options: ["4", "8", "2", "None"],
    correctIndex: 0,
    explanation: "Since '419' has 0 digits in the code, 4 cannot be in the code.",
  },

  // HARD
  {
    id: "ld-h1",
    difficulty: "hard",
    prompt: "Alice always lies on Mondays; Bob always lies on Tuesdays. Both tell the truth all other days. Today both say: 'I lied yesterday.' What day is it?",
    options: ["Monday", "Tuesday", "Wednesday", "Sunday"],
    correctIndex: 1,
    explanation: "On Tuesday: Alice tells the truth ('I lied on Monday' = true!), and Bob lies ('I lied on Monday' = lie, since he tells truth Monday!).",
  },
  {
    id: "ld-h2",
    difficulty: "hard",
    prompt: "Three boxes are mislabeled: 'Apples', 'Oranges', 'Mixed'. You may pick 1 fruit from 1 box to fix ALL labels. Which box do you pick from?",
    options: ["'Apples'", "'Oranges'", "'Mixed'", "Need at least 2 picks"],
    correctIndex: 2,
    explanation: "Since 'Mixed' is mislabeled, it holds only Apples or only Oranges. One fruit reveals its true label, forcing the other two.",
  },
  {
    id: "ld-h3",
    difficulty: "hard",
    prompt: "Either P is true or Q is true (or both). If P is true, R is false. R is true and Q is false unless S is true. What must be true?",
    options: ["S is true", "P is true", "R is false", "Q is false"],
    correctIndex: 0,
    explanation: "R is true → P is false (contrapositive). Since P or Q is true, Q must be true. Q is false unless S → S must be true.",
  },
  {
    id: "ld-h4",
    difficulty: "hard",
    prompt: "100 lockers are closed. Student 1 toggles all; Student 2 toggles multiples of 2; ... Student 100 toggles #100. How many lockers remain open?",
    options: ["10", "25", "50", "1"],
    correctIndex: 0,
    explanation: "A locker ends open iff it has an odd number of divisors—which only holds for perfect squares (1, 4, 9, ..., 100): 10 lockers.",
  },
  {
    id: "ld-h5",
    difficulty: "hard",
    prompt: "Five houses in a row: Red is left of Blue. Green is not next to Blue. Yellow is at the far right (5). White is at 1. Where is Blue?",
    options: ["House 2", "House 3", "House 4", "Cannot be determined"],
    correctIndex: 2,
    explanation: "Positions 1=White, 5=Yellow. Green can't touch Blue, and Red is left of Blue → 2=Green, 3=Red, 4=Blue.",
  },
  {
    id: "ld-h6",
    difficulty: "hard",
    prompt: "Two fathers and two sons go fishing. Each catches 1 fish, yet only 3 fish are caught in total. How?",
    options: [
      "Grandfather, father, and son",
      "One fish escaped",
      "Twins shared a rod",
      "Math error",
    ],
    correctIndex: 0,
    explanation: "Three people: grandfather (father), father (both son & father), and grandson (son) = 2 fathers and 2 sons.",
  },
  {
    id: "ld-h7",
    difficulty: "hard",
    prompt: "A bat and ball cost \$1.10 total. The bat costs \$1.00 more than the ball. How much does the ball cost?",
    options: ["5 cents", "10 cents", "15 cents", "1 cent"],
    correctIndex: 0,
    explanation: "If ball = x, bat = x + 1.00, so 2x + 1.00 = 1.10 → x = \$0.05 (5 cents).",
  },
  {
    id: "ld-h8",
    difficulty: "hard",
    prompt: "In a tournament of 32 knockout players (1 loser eliminated per match), how many total matches are played to crown 1 champion?",
    options: ["16", "31", "32", "63"],
    correctIndex: 1,
    explanation: "Each match eliminates 1 player. Eliminating 31 players takes exactly 31 matches.",
  },
];

export const logicDuelGame: ServerGameModule<LogicDuelClientQuestion> = {
  id: "logic-duel",

  generate(ctx: GameGeneratorContext): ServerRoundQuestion<LogicDuelClientQuestion> {
    const matching = LOGIC_PUZZLE_BANK.filter(
      (p) => p.difficulty === ctx.difficulty && !ctx.usedQuestionIds.has(p.id)
    );
    const pool =
      matching.length > 0
        ? matching
        : LOGIC_PUZZLE_BANK.filter((p) => !ctx.usedQuestionIds.has(p.id));
    const chosen = shuffleArray(pool.length > 0 ? pool : LOGIC_PUZZLE_BANK)[0]!;
    ctx.usedQuestionIds.add(chosen.id);

    const indexed = chosen.options.map((text, idx) => ({
      text,
      isCorrect: idx === chosen.correctIndex,
    }));
    const shuffled = shuffleArray(indexed);
    const correctIndex = shuffled.findIndex((x) => x.isCorrect);

    return {
      questionId: chosen.id,
      gameId: "logic-duel",
      difficulty: ctx.difficulty,
      clientQuestion: {
        gameId: "logic-duel",
        difficulty: ctx.difficulty,
        prompt: chosen.prompt,
        options: shuffled.map((x) => x.text),
      },
      correctAnswer: correctIndex,
      correctDisplay: shuffled[correctIndex]!.text,
      explanation: chosen.explanation,
      timeLimitMs: GAMES_METADATA["logic-duel"].timeLimitMs,
    };
  },

  validate(question, rawAnswer: AnswerValue) {
    const idx = typeof rawAnswer === "number" ? rawAnswer : Number(rawAnswer);
    const opts = question.clientQuestion.options;
    const correct = Number.isInteger(idx) && idx === question.correctAnswer;
    return {
      correct,
      formattedAnswer: Number.isInteger(idx) && opts[idx] ? opts[idx]! : "No answer",
    };
  },
};
