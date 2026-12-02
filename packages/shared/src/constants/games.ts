export const GAME_IDS = [
  "number-detective",
  "mind-trap",
  "pattern-master",
  "memory-clash",
  "math-panic",
  "logic-duel",
  "reflex-royale",
  "odd-one-out",
] as const;

export type GameId = (typeof GAME_IDS)[number];

export type Difficulty = "easy" | "medium" | "hard";

export type MatchMode = "RANDOM_BRAWL" | "IQ_CHALLENGE" | "CUSTOM_MATCH";

export interface GameMetadata {
  id: GameId;
  title: string;
  shortTitle: string;
  category: string;
  tagline: string;
  instructions: string;
  timeLimitMs: number;
  accentColor: string;
  iconName:
    | "Hash"
    | "Palette"
    | "Grid3x3"
    | "Sparkles"
    | "Calculator"
    | "Scale"
    | "Zap"
    | "Eye";
}

export const GAMES_METADATA: Record<GameId, GameMetadata> = {
  "number-detective": {
    id: "number-detective",
    title: "Number Detective",
    shortTitle: "Numbers",
    category: "Numerical Reasoning",
    tagline: "Crack the rule behind the sequence.",
    instructions: "Find the pattern and pick the missing number.",
    timeLimitMs: 16_000,
    accentColor: "#8B5CF6",
    iconName: "Hash",
  },
  "mind-trap": {
    id: "mind-trap",
    title: "Mind Trap",
    shortTitle: "Mind Trap",
    category: "Cognitive Control",
    tagline: "Ignore the word. Trust only the prompt.",
    instructions: "Select the INK COLOR of the word (watch for rule twists!).",
    timeLimitMs: 12_000,
    accentColor: "#3B82F6",
    iconName: "Palette",
  },
  "pattern-master": {
    id: "pattern-master",
    title: "Pattern Master",
    shortTitle: "Patterns",
    category: "Visual Intelligence",
    tagline: "Predict the missing cell in the matrix.",
    instructions: "Decode the row and column rules to complete the grid.",
    timeLimitMs: 18_000,
    accentColor: "#06B6D4",
    iconName: "Grid3x3",
  },
  "memory-clash": {
    id: "memory-clash",
    title: "Memory Clash",
    shortTitle: "Memory",
    category: "Working Memory",
    tagline: "Watch the pulse. Replay it cleanly.",
    instructions: "Memorize the lit tile sequence, then tap them in exact order.",
    timeLimitMs: 22_000,
    accentColor: "#EC4899",
    iconName: "Sparkles",
  },
  "math-panic": {
    id: "math-panic",
    title: "Math Panic",
    shortTitle: "Math",
    category: "Mental Arithmetic",
    tagline: "Rapid-fire calculations under pressure.",
    instructions: "Compute the exact integer answer and submit fast.",
    timeLimitMs: 14_000,
    accentColor: "#F59E0B",
    iconName: "Calculator",
  },
  "logic-duel": {
    id: "logic-duel",
    title: "Logic Duel",
    shortTitle: "Logic",
    category: "Deductive Reasoning",
    tagline: "Out-think the riddle before the clock dies.",
    instructions: "Read carefully and deduce the single logically valid answer.",
    timeLimitMs: 22_000,
    accentColor: "#10B981",
    iconName: "Scale",
  },
  "reflex-royale": {
    id: "reflex-royale",
    title: "Reflex Royale",
    shortTitle: "Reflex",
    category: "Reaction Speed",
    tagline: "Wait for green. Tap first. Don't flinch.",
    instructions: "Hold steady until GO turns green. Tapping early costs the round!",
    timeLimitMs: 10_000,
    accentColor: "#22C55E",
    iconName: "Zap",
  },
  "odd-one-out": {
    id: "odd-one-out",
    title: "Odd One Out",
    shortTitle: "Odd One",
    category: "Visual Observation",
    tagline: "Spot the subtle rebel in the grid.",
    instructions: "Find the single tile that differs from every other tile.",
    timeLimitMs: 14_000,
    accentColor: "#A855F7",
    iconName: "Eye",
  },
};

export const IQ_CHALLENGE_LINEUP: GameId[] = [
  "number-detective",
  "pattern-master",
  "memory-clash",
  "math-panic",
  "logic-duel",
];

export interface AvatarDefinition {
  id: string;
  name: string;
  badge: string;
  bgGradient: string;
  accentHex: string;
}

export const AVATARS: AvatarDefinition[] = [
  {
    id: "volt-fox",
    name: "Volt Fox",
    badge: "🦊",
    bgGradient: "from-violet-500 to-indigo-600",
    accentHex: "#8B5CF6",
  },
  {
    id: "cyber-owl",
    name: "Cyber Owl",
    badge: "🦉",
    bgGradient: "from-blue-500 to-cyan-600",
    accentHex: "#3B82F6",
  },
  {
    id: "neon-cat",
    name: "Neon Lynx",
    badge: "🐱",
    bgGradient: "from-fuchsia-500 to-purple-600",
    accentHex: "#D946EF",
  },
  {
    id: "mint-bot",
    name: "Mint Bot",
    badge: "🤖",
    bgGradient: "from-emerald-500 to-teal-600",
    accentHex: "#10B981",
  },
  {
    id: "solar-tiger",
    name: "Solar Tiger",
    badge: "🐯",
    bgGradient: "from-amber-500 to-orange-600",
    accentHex: "#F59E0B",
  },
  {
    id: "crimson-wolf",
    name: "Crimson Wolf",
    badge: "🐺",
    bgGradient: "from-rose-500 to-red-600",
    accentHex: "#F43F5E",
  },
  {
    id: "astro-octopus",
    name: "Astro Octo",
    badge: "🐙",
    bgGradient: "from-cyan-500 to-sky-600",
    accentHex: "#06B6D4",
  },
  {
    id: "pixel-dragon",
    name: "Pixel Dragon",
    badge: "🐉",
    bgGradient: "from-purple-500 to-pink-600",
    accentHex: "#A855F7",
  },
];

export const AVATAR_IDS = AVATARS.map((a) => a.id);

export const REACTION_EMOJIS = ["😂", "😭", "🤡", "🔥", "🧠", "👀", "💀", "🏆"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export const QUIPS_WIN_FAST = [
  "That was suspiciously fast.",
  "Did you even read the question?",
  "Absolute speedrun mentality.",
  "Neurons firing at Mach 2.",
] as const;

export const QUIPS_OPPONENT_MISS = [
  "Your brain needs a restart.",
  "The braincell has left the room.",
  "404: Logic not found.",
  "A slight miscalculation.",
] as const;

export const QUIPS_COMEBACK = [
  "A comeback is possible.",
  "Don't blink yet.",
  "Momentum is shifting.",
  "Still anyone's brawl.",
] as const;

export const QUIPS_DOMINATION = [
  "Absolutely destroyed.",
  "Unstoppable brainpower.",
  "Send help to the opponent.",
  "Clinical precision.",
] as const;
