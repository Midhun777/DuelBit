# BRAIN BRAWL — Game Rules, Scoring & Quality System

## 1. Match Modes

1. **Random Brawl** (`RANDOM_BRAWL`): Server selects 5 distinct mini-games at random with progressive difficulty (Easy -> Medium -> Medium -> Hard -> Hard).
2. **IQ Challenge** (`IQ_CHALLENGE`): Server selects a balanced 5-round cognitive gauntlet covering Numerical (`number-detective`), Visual (`pattern-master`), Memory (`memory-clash`), Arithmetic (`math-panic`), and Deductive (`logic-duel`).
3. **Custom Match** (`CUSTOM_MATCH`): Host picks any 5 mini-games (with optional repeats allowed or distinct selection) before starting.

## 2. Scoring System (Server-Authoritative)

- **Correct Answer**: `100` base points.
- **Speed Bonus**: `0–50` points calculated as:
  `speedBonus = clamp(Math.round(50 * (1 - elapsedMs / timeLimitMs)), 0, 50)`
- **Streak Bonus**: `+25` points when a player achieves 3 or more consecutive correct answers (`streak >= 3`).
- **Wrong Answer / Timeout / False Start**: `0` points (resets streak to `0`).
- **Reflex Royale Scoring**: Both valid (non-false-start) players can earn points scaled cleanly to avoid one game overpowering others:
  - Fastest valid reaction wins the round bonus (`+25` if faster than opponent, or `100 + speedBonus` if valid within window where `speedBonus = clamp(round(50 * (1 - clamp(reactionMs - 150, 0, 850) / 850)), 0, 50)`). False start = `0` points.
- **Tie-Breaking Order**:
  1. Higher total score
  2. Higher total correct answers
  3. Lower cumulative valid response time (`totalResponseMs`)
  4. Exact tie -> **Draw**

## 3. The Eight Mini-Games

1. **Number Detective** (`number-detective`, 16s): Identify the next number in a rule-generated mathematical sequence (arithmetic, geometric, squares/cubes, second-order differences, alternating, multiply+add, Fibonacci-variant).
2. **Mind Trap** (`mind-trap`, 12s): Stroop interference challenge. Identify the **ink color** (or on hard rounds, follow the explicit prompt asking either ink color or written word) among 4 distinct options.
3. **Pattern Master** (`pattern-master`, 18s): Complete a 2x2 or 3x3 SVG visual matrix governed by deterministic row/column transformation rules (shape cycle, rotation step, dot count, fill mode, color).
4. **Memory Clash** (`memory-clash`, 18s after playback): Watch an illuminated tile sequence on a 3x3 or 4x4 grid, then reproduce the exact sequence from memory.
5. **Math Panic** (`math-panic`, 14s): Solve mental arithmetic problems quickly using an ergonomic touch numpad or keyboard (`+`, `-`, `×`, `÷`, and two-step precedence on Hard).
6. **Logic Duel** (`logic-duel`, 20s): Solve curated, unambiguous deductive reasoning puzzles (ordering, conditionals, truth-tellers, syllogisms, quantitative logic).
7. **Reflex Royale** (`reflex-royale`, 10s max wait+tap): Wait for the randomized server-triggered `GO` signal and tap as fast as possible while avoiding false starts.
8. **Odd One Out** (`odd-one-out`, 14s): Spot the single visually distinct SVG tile in a 4/6/9/12-tile grid (differing uniquely in shape, rotation, dot count, size, stroke, or color).
