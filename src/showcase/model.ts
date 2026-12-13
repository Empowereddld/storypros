// A sandbox save. These records never share IDs, balances or storage with child profiles.
export const SAVE_KEY = "storypros-village-showcase-v1";
export const places = {
  village: "Village",
  stories: "Story portal",
  avatar: "My avatar",
  shop: "Shop",
  park: "Adventure park",
  moves: "Playground",
  room: "My room",
  pets: "Pet centre",
  club: "Clubhouse",
  garden: "Group garden",
  collection: "Rewards",
};
export type Place = keyof typeof places;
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
export const styles = ["Puffs", "Curls", "Fringe", "Bob", "Bald", "Braids"];
export const pets = ["Puppy", "Kitten", "Bunny", "Turtle", "Squirrel", "Dragon", "Dinosaur"];
export const categories = ["Tops", "Shoes", "Hats", "Extras", "Moves", "Trails"] as const;
export type Slot = (typeof categories)[number];
export type Item = { id: string; name: string; slot: Slot; price: number; color: string };
const items: [string, string, Slot, number, string][] = [
  ["sun", "Sunshine", "Tops", 0, "#ffba22"],
  ["plum", "Violet jacket", "Tops", 25, "#744cd5"],
  ["coral", "Cherry hoodie", "Tops", 30, "#ed5367"],
  ["teal", "Ocean stripes", "Tops", 20, "#159f9d"],
  ["jersey", "Team jersey", "Tops", 30, "#2579c2"],
  ["space", "Space suit", "Tops", 65, "#eef3ff"],
  ["leaf", "Explorer", "Tops", 35, "#78af4d"],
  ["star", "Star cape", "Tops", 70, "#4650b2"],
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
  ["bare", "No extra", "Extras", 0, "#dfd9fb"],
  ["scarf", "Cosy scarf", "Extras", 10, "#d84b4f"],
  ["wings", "Fairy wings", "Extras", 45, "#b38bff"],
  ["bag", "Backpack", "Extras", 20, "#00ac98"],
  ["bow", "Pink bow", "Extras", 10, "#f05587"],
  ["Dance", "Dance", "Moves", 0, "#784ee8"],
  ["Cartwheel", "Cartwheel", "Moves", 35, "#1fb2c6"],
  ["Glide", "Glide", "Moves", 35, "#e6725a"],
  ["Hero", "Hero landing", "Moves", 35, "#f9bc2c"],
  ["Spin", "Spin", "Moves", 25, "#379c6c"],
  ["plain", "No trail", "Trails", 0, "#dfd9fb"],
  ["rainbow", "Rainbow", "Trails", 40, "#fa6763"],
  ["sparkle", "Stardust", "Trails", 20, "#ffc330"],
];
export const catalog: Item[] = items.map(([id, name, slot, price, color]) => ({
  id,
  name,
  slot,
  price,
  color,
}));
export const byId = Object.fromEntries(catalog.map((i) => [i.id, i]));
export const prizes = [
  ["Looping plane", "Plane"],
  ["Carnival wheel", "Ferris"],
  ["Soccer ball", "Kick"],
  ["Puzzle board", "Puzzle"],
  ["Treasure chest", "Treasure"],
  ["Flying kite", "Kite"],
  ["Sandcastle", "Castle"],
  ["Bubble wand", "Bubbles"],
  ["Scooter", "Scoot"],
  ["Picnic basket", "Picnic"],
  ["Watering can", "Water"],
] as const;
export const moves = [
  "Wave",
  "Jump",
  "Dance",
  "Skip",
  "Run",
  "Spin",
  "Cartwheel",
  "Glide",
  "Hero",
  "Laugh",
  "Think",
  "Surprise",
  "Shrug",
  "Clap",
  "Cheer",
  "Sit",
  "Teleport",
  "Moonwalk",
];
export const breaks = ["Jumping jacks", "Frog hops", "Dance", "March", "Stretch"];
export const furniture = ["Lamp", "Plant", "Trophy", "Ball", "Books", "Cushion"];
export type Point = { x: number; y: number };
export function starter() {
  return {
    build: 0,
    skin: 0,
    hair: 0,
    style: 0,
    eyes: 0,
    glasses: false,
    chair: false,
    pet: 0,
    collar: 0,
    coins: 100,
    owned: catalog.filter((i) => i.price === 0).map((i) => i.id),
    equipped: {
      Tops: "sun",
      Shoes: "red",
      Hats: "none",
      Extras: "bare",
      Moves: "Dance",
      Trails: "plain",
    } as Record<Slot, string>,
    stars: {} as Record<number, number>,
    reader: null as null | { book: number; page: number; missed: number[] },
    wall: 0,
    floor: 0,
    lights: true,
    decor: {
      Plant: { x: 780, y: 390 },
      Books: { x: 175, y: 457 },
      Cushion: { x: 634, y: 487 },
    } as Record<string, Point>,
    garden: 0,
    muted: true,
    calm: false,
    blocked: [] as number[],
    plane: 0,
  };
}
export type Save = ReturnType<typeof starter>;
export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Save;
      if (
        Array.isArray(v.owned) &&
        v.stars &&
        v.equipped &&
        categories.every(
          (slot) => byId[v.equipped[slot]]?.slot === slot && v.owned.includes(v.equipped[slot]),
        ) &&
        Number.isInteger(v.coins) &&
        v.coins >= 0
      )
        return { ...starter(), ...v };
    }
  } catch {
    /* Private mode can prevent device storage. */
  }
  return starter();
}
export function equip(s: Save, id: string): Save {
  const item = byId[id];
  if (!item) return s;
  const owned = s.owned.includes(id);
  if (!owned && s.coins < item.price) return s;
  return {
    ...s,
    coins: s.coins - (owned ? 0 : item.price),
    owned: owned ? s.owned : [...s.owned, id],
    equipped: { ...s.equipped, [item.slot]: id },
  };
}
export function finish(s: Save, book: number, misses: number): Save {
  const score = (6 - misses) / 6;
  const rating = score >= 0.9 ? 3 : score >= 0.7 ? 2 : score >= 0.5 ? 1 : 0;
  return {
    ...s,
    reader: null,
    coins: s.coins + (book in s.stars ? 0 : 50),
    stars: { ...s.stars, [book]: Math.max(s.stars[book] ?? 0, rating) },
  };
}
