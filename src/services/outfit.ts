import type { CharacterLook } from "@/components/empowered/village/character/profile";

export const skins = ["#da9059", "#ffdaaf", "#8d4d31", "#faaf77", "#633623", "#bd7146"];
export const hairColours = [
  "#342033",
  "#211b28",
  "#7e4025",
  "#d27636",
  "#ffce63",
  "#6850ad",
  "#391b18",
  "#69341d",
];
export const irisColours = ["#5b3220", "#ac6032", "#648950", "#408aa8", "#474250"];
export const FINAL_ITEM = "storybookWings";
export const TRAIL_DEMO = "Trail demo";
export function motionFrame(id: string, elapsed: number, calm: boolean) {
  const length = id === TRAIL_DEMO ? 2800 : id === "Wave" ? 1750 : 2250;
  const active = !!id && elapsed >= 0 && elapsed < (calm ? 900 : length);
  return { active, fraction: active ? (calm ? 0.38 : elapsed / length) : 0 };
}
export const categories = ["Tops", "Shoes", "Hats", "Extras", "Moves", "Dances", "Trails"] as const;
export type Slot = (typeof categories)[number];
export type Item = { id: string; name: string; slot: Slot; price: number; color: string };
const items: [string, string, Slot, number, string][] = [
  ["pilot", "Pilot jacket", "Tops", 35, "#204887"],
  ["petal", "Petal dress", "Tops", 30, "#f65497"],
  ["sun", "Sunshine", "Tops", 0, "#ffba22"],
  ["jersey", "Team jersey", "Tops", 30, "#2579c2"],
  ["nova", "Star jacket", "Tops", 35, "#8b4bd4"],
  ["teal", "Ocean stripes", "Tops", 20, "#159f9d"],
  ["dino", "Dino hoodie", "Tops", 30, "#209964"],
  ["kitty", "Kitty hoodie", "Tops", 30, "#f571a6"],
  ["leaf", "Explorer", "Tops", 35, "#78af4d"],
  ["race", "Race suit", "Tops", 45, "#df3737"],
  ["moon", "Moon dress", "Tops", 45, "#7645d9"],
  ["coral", "Cherry hoodie", "Tops", 30, "#ed5367"],
  ["white", "White tee", "Tops", 0, "#ffffff"],
  ["plum", "Violet jacket", "Tops", 25, "#744cd5"],
  ["space", "Space suit", "Tops", 65, "#eef3ff"],
  ["star", "Star cape", "Tops", 70, "#4650b2"],
  ["bolt", "Bolt kicks", "Shoes", 20, "#215bc4"],
  ["blush", "Bow shoes", "Shoes", 20, "#f24989"],
  ["red", "Red runners", "Shoes", 0, "#ef453b"],
  ["black", "Black runners", "Shoes", 0, "#1c1d28"],
  ["violet", "Star boots", "Shoes", 10, "#8c60da"],
  ["boots", "Rain boots", "Shoes", 20, "#ffb521"],
  ["skate", "Skates", "Shoes", 40, "#a750e0"],
  ["ice", "Ice pops", "Shoes", 15, "#10beb7"],
  ["cap", "Ball cap", "Hats", 15, "#4e86ed"],
  ["blooms", "Flower crown", "Hats", 20, "#ff88ab"],
  ["beanie", "Winter hat", "Hats", 20, "#ff7162"],
  ["crown", "Royal crown", "Hats", 40, "#ffbb15"],
  ["cat", "Cat ears", "Hats", 15, "#764487"],
  ["chef", "Chef hat", "Hats", 35, "#fff4df"],
  ["none", "No hat", "Hats", 0, "#dfd9fb"],
  ["rocket", "Jet pack", "Extras", 45, "#e74631"],
  ["wings", "Fairy wings", "Extras", 45, "#b38bff"],
  ["phones", "Headphones", "Extras", 30, "#0078b9"],
  ["goggles", "Pilot goggles", "Extras", 10, "#d98135"],
  ["bow", "Pink bow", "Extras", 10, "#f05587"],
  ["bag", "Backpack", "Extras", 20, "#00ac98"],
  ["scarf", "Cosy scarf", "Extras", 10, "#d84b4f"],
  [FINAL_ITEM, "Storykeeper wings", "Extras", 450, "#5c47c8"],
  ["bare", "No extra", "Extras", 0, "#dfd9fb"],
  ["Hop", "Joy jump", "Moves", 15, "#3da476"],
  ["Dance", "Bounce", "Dances", 0, "#784ee8"],
  ["Flex", "Flex", "Moves", 20, "#7759cb"],
  ["Wave", "Wave", "Moves", 0, "#358acb"],
  ["Robot", "Robot", "Dances", 40, "#c04787"],
  ["Heart", "Heart hands", "Moves", 35, "#d9447a"],
  ["Clap", "Clap", "Moves", 0, "#f39d24"],
  ["Disco", "Disco", "Dances", 30, "#ea7a42"],
  ["Shuffle", "Shuffle", "Dances", 35, "#2885c4"],
  ["Peek", "Peekaboo", "Moves", 25, "#0dafa9"],
  ["Sway", "Side sway", "Dances", 20, "#1d9287"],
  ["Hula", "Hula", "Dances", 45, "#16a188"],
  ["planes", "Paper planes", "Trails", 20, "#ffba16"],
  ["hearts", "Hearts", "Trails", 20, "#fb5876"],
  ["bubbles", "Bubbles", "Trails", 0, "#1eacdf"],
  ["leaves", "Leaves", "Trails", 25, "#1da35d"],
  ["sparkle", "Stardust", "Trails", 20, "#ffc330"],
  ["rainbow", "Rainbow", "Trails", 40, "#fa6763"],
  ["notes", "Music notes", "Trails", 30, "#9c5fef"],
  ["plain", "No trail", "Trails", 0, "#dfd9fb"],
];
export const catalog: Item[] = items.map(([id, name, slot, price, color]) => ({
  id,
  name,
  slot,
  price,
  color,
}));
export const byId = Object.fromEntries(catalog.map((i) => [i.id, i]));

// The same tall avatar and starting clothes as the published Village.
// Prices and choices come from the Village branch. Coins come from the child's wallet.
export type Outfit = Record<Slot, string>;
export const startingOutfit: Outfit = {
  Tops: "sun",
  Shoes: "red",
  Hats: "none",
  Extras: "bare",
  Moves: "Wave",
  Dances: "Dance",
  Trails: "plain",
};
const drawnEyes = { bright: 0, gentle: 1, soft: 4, sunny: 2 };
const drawnStyle = {
  puffs: 0,
  bob: 3,
  side: 7,
  fringe: 19,
  ringlets: 6,
  waves: 17,
  curls: 9,
  bare: 4,
};
export function avatar(equipped: Outfit, look?: CharacterLook) {
  return {
    build: 1,
    skin: 0,
    hair: 0,
    style: look ? drawnStyle[look.style] : 0,
    eyes: look ? drawnEyes[look.face] : 0,
    iris: 0,
    glasses: look?.glasses ?? false,
    look,
    chair: false,
    equipped,
  };
}
export type Avatar = ReturnType<typeof avatar>;

export const outfitKey = (id: string) => "outfit:" + id;
export function findOutfitItem(key: string): Item | undefined {
  if (!key.startsWith("outfit:")) return;
  const id = key.slice("outfit:".length);
  return Object.hasOwn(byId, id) ? byId[id] : undefined;
}
