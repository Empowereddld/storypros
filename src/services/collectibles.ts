export type CollectibleCategory =
  "airplane_design" | "badge" | "wallpaper" | "lore_card" | "airplane_trick";

export interface Collectible {
  id: string;
  category: CollectibleCategory;
  name: string;
  description: string;
  icon: string; // emoji for V1
  price: number; // 0 = auto-awarded badge
  rarity: "common" | "uncommon" | "rare" | "legendary";
  unlockCondition?: string; // human-readable for badges
}

// ── Seed catalog ──

const CATALOG: Collectible[] = [
  // Airplane designs
  {
    id: "plane-classic",
    category: "airplane_design",
    name: "Classic White",
    description: "The original paper plane.",
    icon: "✈️",
    price: 0,
    rarity: "common",
  },
  {
    id: "plane-sunset",
    category: "airplane_design",
    name: "Sunset Glider",
    description: "Orange and pink gradient wings.",
    icon: "🌅",
    price: 100,
    rarity: "common",
  },
  {
    id: "plane-ocean",
    category: "airplane_design",
    name: "Ocean Breeze",
    description: "Blue waves painted on the wings.",
    icon: "🌊",
    price: 200,
    rarity: "uncommon",
  },
  {
    id: "plane-star",
    category: "airplane_design",
    name: "Starlight Jet",
    description: "Covered in twinkling stars.",
    icon: "⭐",
    price: 350,
    rarity: "uncommon",
  },
  {
    id: "plane-rainbow",
    category: "airplane_design",
    name: "Rainbow Racer",
    description: "Every color of the rainbow!",
    icon: "🌈",
    price: 500,
    rarity: "rare",
  },
  {
    id: "plane-golden",
    category: "airplane_design",
    name: "Golden Eagle",
    description: "A legendary golden plane.",
    icon: "🦅",
    price: 1000,
    rarity: "legendary",
  },

  // Badges (auto-awarded, price = 0)
  {
    id: "badge-first-story",
    category: "badge",
    name: "First Flight",
    description: "Completed your first story!",
    icon: "🏅",
    price: 0,
    rarity: "common",
    unlockCondition: "Complete 1 story",
  },
  {
    id: "badge-3-stories",
    category: "badge",
    name: "Frequent Flyer",
    description: "Completed 3 stories.",
    icon: "🎖️",
    price: 0,
    rarity: "uncommon",
    unlockCondition: "Complete 3 stories",
  },
  {
    id: "badge-perfect",
    category: "badge",
    name: "Perfect Landing",
    description: "Got 100% on a story!",
    icon: "💎",
    price: 0,
    rarity: "rare",
    unlockCondition: "100% first-attempt accuracy",
  },
  {
    id: "badge-5-streak",
    category: "badge",
    name: "Five Day Streak",
    description: "Played 5 days in a row!",
    icon: "🔥",
    price: 0,
    rarity: "rare",
    unlockCondition: "5-day streak",
  },
  {
    id: "badge-all-elements",
    category: "badge",
    name: "Story Master",
    description: "Aced every story element.",
    icon: "👑",
    price: 0,
    rarity: "legendary",
    unlockCondition: "All domains above 90%",
  },
  {
    id: "badge-level-2",
    category: "badge",
    name: "Level Up!",
    description: "Reached Level 2!",
    icon: "🚀",
    price: 0,
    rarity: "rare",
    unlockCondition: "Advance to Level 2",
  },
  {
    id: "badge-all-stories",
    category: "badge",
    name: "Story Explorer",
    description: "Completed all 11 stories!",
    icon: "🗺️",
    price: 0,
    rarity: "legendary",
    unlockCondition: "Complete all Level 1 stories",
  },

  // Wallpapers
  {
    id: "wall-meadow",
    category: "wallpaper",
    name: "Sunny Meadow",
    description: "A bright field of wildflowers.",
    icon: "🌻",
    price: 100,
    rarity: "common",
  },
  {
    id: "wall-night",
    category: "wallpaper",
    name: "Starry Night",
    description: "A sky full of twinkling stars.",
    icon: "🌙",
    price: 200,
    rarity: "uncommon",
  },
  {
    id: "wall-underwater",
    category: "wallpaper",
    name: "Under the Sea",
    description: "Coral reefs and friendly fish.",
    icon: "🐠",
    price: 350,
    rarity: "uncommon",
  },
  {
    id: "wall-castle",
    category: "wallpaper",
    name: "Enchanted Castle",
    description: "A magical castle in the clouds.",
    icon: "🏰",
    price: 500,
    rarity: "rare",
  },

  // Lore cards (Dan & Daria backstories)
  {
    id: "lore-dan-origin",
    category: "lore_card",
    name: "Dan's First Word",
    description: "How Dan discovered his love for stories.",
    icon: "📖",
    price: 100,
    rarity: "common",
  },
  {
    id: "lore-daria-wings",
    category: "lore_card",
    name: "Daria Gets Wings",
    description: "The day Daria learned to fly.",
    icon: "🦋",
    price: 200,
    rarity: "uncommon",
  },
  {
    id: "lore-secret-map",
    category: "lore_card",
    name: "The Secret Map",
    description: "A hidden map behind the bookshelf...",
    icon: "🗺️",
    price: 350,
    rarity: "rare",
  },
  {
    id: "lore-founders",
    category: "lore_card",
    name: "The Founders' Tale",
    description: "Who built the Story Pros world?",
    icon: "📜",
    price: 500,
    rarity: "legendary",
  },

  // Airplane tricks (visual animations)
  {
    id: "trick-loop",
    category: "airplane_trick",
    name: "Loop-de-Loop",
    description: "Your plane does a loop!",
    icon: "🔄",
    price: 200,
    rarity: "common",
  },
  {
    id: "trick-barrel",
    category: "airplane_trick",
    name: "Barrel Roll",
    description: "Spin through the air!",
    icon: "🌀",
    price: 350,
    rarity: "uncommon",
  },
  {
    id: "trick-skywrite",
    category: "airplane_trick",
    name: "Sky Writer",
    description: "Write your name in the clouds.",
    icon: "☁️",
    price: 500,
    rarity: "rare",
  },
  {
    id: "trick-sonic",
    category: "airplane_trick",
    name: "Sonic Boom",
    description: "Break the sound barrier!",
    icon: "💥",
    price: 750,
    rarity: "legendary",
  },
];

export function getCatalog(): Collectible[] {
  return CATALOG;
}

export function getCatalogByCategory(category: CollectibleCategory): Collectible[] {
  return CATALOG.filter((c) => c.category === category);
}
