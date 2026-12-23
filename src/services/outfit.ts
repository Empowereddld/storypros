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
export const LOOP_LIMIT = 2;
export function motionFrame(id: string, elapsed: number, calm: boolean) {
  const length = id === TRAIL_DEMO ? 2800 : id === "Wave" ? 1750 : 2250;
  const repeats = id === TRAIL_DEMO ? 1 : LOOP_LIMIT;
  const active = !!id && elapsed >= 0 && elapsed < (calm ? 900 : length * repeats);
  return { active, fraction: active ? (calm ? 0.38 : (elapsed % length) / length) : 0 };
}
export const categories = ["Tops", "Shoes", "Hats", "Extras", "Moves", "Dances", "Trails"] as const;
export type Slot = (typeof categories)[number];
export type Item = { id: string; name: string; slot: Slot; price: number; color: string };
const items: [string, string, Slot, number, string][] = [
  ["white", "White tee", "Tops", 0, "#ffffff"],
  ["sun", "Sunshine", "Tops", 0, "#ffba22"],
  ["plum", "Violet jacket", "Tops", 25, "#744cd5"],
  ["coral", "Cherry hoodie", "Tops", 30, "#ed5367"],
  ["teal", "Ocean stripes", "Tops", 20, "#159f9d"],
  ["jersey", "Team jersey", "Tops", 30, "#2579c2"],
  ["space", "Space suit", "Tops", 65, "#eef3ff"],
  ["leaf", "Explorer", "Tops", 35, "#78af4d"],
  ["star", "Star cape", "Tops", 70, "#4650b2"],
  ["black", "Black runners", "Shoes", 0, "#1c1d28"],
  ["red", "Red runners", "Shoes", 0, "#ef453b"],
  ["ice", "Ice pops", "Shoes", 15, "#10beb7"],
  ["boots", "Rain boots", "Shoes", 20, "#ffb521"],
  ["skate", "Skates", "Shoes", 40, "#a750e0"],
  ["none", "No hat", "Hats", 0, "#dfd9fb"],
  ["cap", "Ball cap", "Hats", 15, "#4e86ed"],
  ["crown", "Royal crown", "Hats", 40, "#ffbb15"],
  ["beanie", "Winter hat", "Hats", 20, "#ff7162"],
  ["cat", "Cat ears", "Hats", 15, "#764487"],
  ["chef", "Chef hat", "Hats", 35, "#fff4df"],
  [FINAL_ITEM, "Storykeeper wings", "Extras", 450, "#5c47c8"],
  ["bare", "No extra", "Extras", 0, "#dfd9fb"],
  ["scarf", "Cosy scarf", "Extras", 10, "#d84b4f"],
  ["wings", "Fairy wings", "Extras", 45, "#b38bff"],
  ["bag", "Backpack", "Extras", 20, "#00ac98"],
  ["bow", "Pink bow", "Extras", 10, "#f05587"],
  ["phones", "Headphones", "Extras", 30, "#0078b9"],
  ["Wave", "Wave", "Moves", 0, "#358acb"],
  ["Clap", "Clap", "Moves", 0, "#f39d24"],
  ["Hop", "Joy jump", "Moves", 15, "#3da476"],
  ["Flex", "Flex", "Moves", 20, "#7759cb"],
  ["Peek", "Peekaboo", "Moves", 25, "#0dafa9"],
  ["Heart", "Heart hands", "Moves", 35, "#d9447a"],
  ["Dance", "Bounce", "Dances", 0, "#784ee8"],
  ["Sway", "Side sway", "Dances", 20, "#1d9287"],
  ["Disco", "Disco", "Dances", 30, "#ea7a42"],
  ["Shuffle", "Shuffle", "Dances", 35, "#2885c4"],
  ["Robot", "Robot", "Dances", 40, "#c04787"],
  ["Hula", "Hula", "Dances", 45, "#16a188"],
  ["plain", "No trail", "Trails", 0, "#dfd9fb"],
  ["bubbles", "Bubbles", "Trails", 0, "#1eacdf"],
  ["rainbow", "Rainbow", "Trails", 40, "#fa6763"],
  ["sparkle", "Stardust", "Trails", 20, "#ffc330"],
  ["hearts", "Hearts", "Trails", 20, "#fb5876"],
  ["leaves", "Leaves", "Trails", 25, "#1da35d"],
  ["notes", "Music notes", "Trails", 30, "#9c5fef"],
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
export function avatar(equipped: Outfit) {
  return {
    build: 1,
    skin: 0,
    hair: 0,
    style: 0,
    eyes: 0,
    iris: 0,
    glasses: false,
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
