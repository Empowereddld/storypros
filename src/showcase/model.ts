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
// Style IDs are persisted. Display order is independent of those IDs.
export const styles = [
  "Puffs",
  "Curls",
  "Fringe",
  "Bob",
  "Bald",
  "Braids",
  "Full curls",
  "Waves",
  "Fade",
  "Coils",
  "Quiff",
  "Twists",
  "Buzz cut",
  "High top",
  "Side part",
  "Ponytail",
  "Bun",
  "Long waves",
  "Locs",
  "Pixie",
];
export const hairRows = [
  [8, 9, 10, 11],
  [12, 13, 14, 7],
  [1, 2, 4, 19],
  [0, 3, 5, 6],
  [15, 16, 17, 18],
];
export const eyeShapes = ["Round", "Almond", "Wide", "Upturned", "Soft", "Hooded"];
export const irisColours = ["#5b3220", "#ac6032", "#648950", "#408aa8", "#474250"];
export const FINAL_ITEM = "storybookWings";
export const danceIds = ["Dance", "Sway", "Disco", "Shuffle", "Robot", "Hula"] as const;
export const moveIds = ["Wave", "Clap", "Hop", "Flex", "Peek", "Heart"] as const;
export const TRAIL_DEMO = "Trail demo";
export const LOOP_LIMIT = 2;
export function motionFrame(id: string, elapsed: number, calm: boolean) {
  const length = id === TRAIL_DEMO ? 2800 : id === "Wave" ? 1750 : 2250;
  const repeats = id === TRAIL_DEMO ? 1 : LOOP_LIMIT;
  const active = !!id && elapsed >= 0 && elapsed < (calm ? 900 : length * repeats);
  return { active, fraction: active ? (calm ? 0.38 : (elapsed % length) / length) : 0 };
}
export const pets = ["Puppy", "Kitten", "Bunny", "Turtle", "Squirrel", "Dragon", "Dinosaur"];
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
export const breaks = ["Jumping jacks", "Frog hops", "Dance", "March", "Stretch"];
export const furniture = ["Lamp", "Plant", "Trophy", "Ball", "Books", "Cushion"];
export type Point = { x: number; y: number };
export function starter() {
  return {
    build: 1,
    skin: 0,
    hair: 0,
    style: 0,
    eyes: 0,
    iris: 0,
    glasses: false,
    chair: false,
    pet: 0,
    collar: 0,
    coins: 100,
    owned: catalog.filter((i) => i.price === 0).map((i) => i.id),
    equipped: {
      Tops: "white",
      Shoes: "black",
      Hats: "none",
      Extras: "bare",
      Moves: "Wave",
      Dances: "Dance",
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
// Retired actions were paid items. Refund each purchase once when importing an old save.
export function migrateAvatar(saved: Save): Save {
  const base = starter();
  const retired: Record<string, number> = { Cartwheel: 35, Glide: 35, Hero: 35, Spin: 25 };
  // The first build called the dance slot "Moves". The second had only Dances.
  const legacy = !Object.hasOwn(saved.equipped, "Dances");
  const owned = [...new Set([...base.owned, ...saved.owned])];
  const equipped = { ...base.equipped, ...saved.equipped };
  if (legacy) {
    equipped.Moves = "Wave";
    equipped.Dances = "Dance";
    if (equipped.Tops === "sun") equipped.Tops = "white";
    if (equipped.Shoes === "red") equipped.Shoes = "black";
  }
  return {
    ...base,
    ...saved,
    build: 1,
    iris: saved.iris ?? (saved.eyes === 2 ? 3 : 0),
    eyes: legacy && saved.eyes === 2 ? 0 : saved.eyes,
    equipped,
    coins:
      saved.coins +
      owned.reduce((sum, id) => sum + (Object.hasOwn(retired, id) ? retired[id] : 0), 0),
    owned: owned.filter((id) => !Object.hasOwn(retired, id)),
  };
}
export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const v = migrateAvatar(JSON.parse(raw) as Save);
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
