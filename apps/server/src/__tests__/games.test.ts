import { GAME_IDS, type Difficulty } from "@brain-brawl/shared";
import { describe, expect, it } from "vitest";
import { getGameModule } from "../game-engine/GameRegistry.js";
import { LOGIC_PUZZLE_BANK } from "../games/logic-duel.js";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

describe("Mini-Game Question Quality & Validation", () => {
  it("verifies all 8 games generate valid, leak-free questions across all difficulties", () => {
    for (const gameId of GAME_IDS) {
      const mod = getGameModule(gameId);
      const used = new Set<string>();

      for (const difficulty of DIFFICULTIES) {
        for (let i = 0; i < 10; i++) {
          const q = mod.generate({ difficulty, usedQuestionIds: used });

          expect(q.questionId.length).toBeGreaterThan(0);
          expect(q.gameId).toBe(gameId);
          expect(q.explanation.length).toBeGreaterThan(4);
          expect(q.timeLimitMs).toBeGreaterThanOrEqual(8_000);

          // Ensure no answer key leaks into clientQuestion
          const serializedClient = JSON.stringify(q.clientQuestion);
          expect(serializedClient).not.toContain("correctAnswer");
          expect(serializedClient).not.toContain("reflexSignalDelayMs");

          // Verify correctAnswer passes validate()
          if (gameId !== "reflex-royale") {
            expect(mod.validate(q, q.correctAnswer).correct).toBe(true);
          } else {
            expect(mod.validate(q, true).correct).toBe(true);
            expect(mod.validate(q, false).correct).toBe(false);
          }
        }
      }
    }
  });

  it("validates Number Detective options are 4 unique integers with exactly one correct", () => {
    const mod = getGameModule("number-detective");
    const used = new Set<string>();
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < 20; i++) {
        const q = mod.generate({ difficulty, usedQuestionIds: used });
        if (q.clientQuestion.gameId !== "number-detective") throw new Error("Wrong gameId");
        const opts = q.clientQuestion.options;
        expect(opts).toHaveLength(4);
        expect(new Set(opts).size).toBe(4);
        const correctMatches = opts.filter((o) => mod.validate(q, o).correct);
        expect(correctMatches).toHaveLength(1);
      }
    }
  });

  it("validates Mind Trap has 4 distinct options and mismatched word/ink", () => {
    const mod = getGameModule("mind-trap");
    const used = new Set<string>();
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < 15; i++) {
        const q = mod.generate({ difficulty, usedQuestionIds: used });
        if (q.clientQuestion.gameId !== "mind-trap") throw new Error("Wrong gameId");
        const ids = q.clientQuestion.options.map((o) => o.id);
        expect(ids).toHaveLength(4);
        expect(new Set(ids).size).toBe(4);
        expect(q.clientQuestion.displayedWord.toLowerCase()).not.toBe(
          q.clientQuestion.inkColorId.toLowerCase()
        );
        const matches = ids.filter((id) => mod.validate(q, id).correct);
        expect(matches).toHaveLength(1);
      }
    }
  });

  it("validates Pattern Master has 4 unique visual cells and exactly one valid option index", () => {
    const mod = getGameModule("pattern-master");
    const used = new Set<string>();
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < 15; i++) {
        const q = mod.generate({ difficulty, usedQuestionIds: used });
        if (q.clientQuestion.gameId !== "pattern-master") throw new Error("Wrong gameId");
        const keys = q.clientQuestion.options.map((c) => JSON.stringify(c));
        expect(keys).toHaveLength(4);
        expect(new Set(keys).size).toBe(4);
        const matches = [0, 1, 2, 3].filter((idx) => mod.validate(q, idx).correct);
        expect(matches).toHaveLength(1);
      }
    }
  });

  it("validates Math Panic produces exact integer answers with no negatives or NaN", () => {
    const mod = getGameModule("math-panic");
    const used = new Set<string>();
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < 25; i++) {
        const q = mod.generate({ difficulty, usedQuestionIds: used });
        expect(typeof q.correctAnswer).toBe("number");
        expect(Number.isInteger(q.correctAnswer)).toBe(true);
        expect(q.correctAnswer as number).toBeGreaterThan(0);
        expect(mod.validate(q, q.correctAnswer).correct).toBe(true);
        expect(mod.validate(q, (q.correctAnswer as number) + 1).correct).toBe(false);
      }
    }
  });

  it("validates Logic Duel puzzle bank integrity", () => {
    expect(LOGIC_PUZZLE_BANK.length).toBeGreaterThanOrEqual(24);
    const ids = new Set(LOGIC_PUZZLE_BANK.map((p) => p.id));
    expect(ids.size).toBe(LOGIC_PUZZLE_BANK.length);

    for (const p of LOGIC_PUZZLE_BANK) {
      expect(p.options).toHaveLength(4);
      expect(new Set(p.options).size).toBe(4);
      expect(p.correctIndex).toBeGreaterThanOrEqual(0);
      expect(p.correctIndex).toBeLessThanOrEqual(3);
      expect(p.explanation.length).toBeGreaterThan(8);
    }
  });

  it("validates Odd One Out has exactly one visually distinct tile", () => {
    const mod = getGameModule("odd-one-out");
    const used = new Set<string>();
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < 15; i++) {
        const q = mod.generate({ difficulty, usedQuestionIds: used });
        if (q.clientQuestion.gameId !== "odd-one-out") throw new Error("Wrong gameId");
        const serialized = q.clientQuestion.items.map((item) => JSON.stringify(item));
        const counts = new Map<string, number>();
        for (const s of serialized) {
          counts.set(s, (counts.get(s) ?? 0) + 1);
        }
        expect(counts.size).toBe(2);
        const oddEntry = [...counts.entries()].find(([, count]) => count === 1);
        expect(oddEntry).toBeDefined();
        const oddIdx = serialized.indexOf(oddEntry![0]);
        expect(mod.validate(q, oddIdx).correct).toBe(true);
      }
    }
  });
});
