import { getStoriesByLevel } from "../services/stories";
import { FINAL_ITEM, equip, migrateAvatar, starter, categories, byId, type Save } from "./model";

export const books = getStoriesByLevel(1);
export const walls = Array.from({ length: Math.ceil(books.length / 3) }, (_, w) =>
  books.map((_, i) => i).slice(3 * w, 3 * w + 3),
);
export const modes = { path: "Story path", first: "First story", all: "All stories" };
export type Mode = keyof typeof modes;

export const villageKey = "storypros-focused-village-v1";
export type Bookmark = NonNullable<Save["reader"]>;
export type Profile = ReturnType<typeof fresh>;
export function fresh() {
  return {
    player: { ...starter(), hair: 6, skin: 5, style: 9 },
    mode: "path" as Mode,
    wall: 0,
    bookmarks: {} as Record<number, Bookmark>,
  };
}
// A local review switch only. This does not grant or check child account entitlements.
export function available({ player, mode }: Profile, i: number) {
  if (!Number.isInteger(i) || !books[i]) return false;
  if (mode === "first") return books[i].id === "dan-and-the-paper-cut";
  return (
    mode === "all" ||
    i in player.stars ||
    books.slice(0, i).filter((_, j) => !(j in player.stars)).length < 2
  );
}
export function enter(p: Profile, i: number): Profile {
  if (!available(p, i)) return p;
  const reader = p.bookmarks[i] ?? { book: i, page: 0, missed: [] };
  return { ...p, wall: Math.floor(i / 3), player: { ...p.player, reader } };
}
export function record(p: Profile, player: Save): Profile {
  const bookmarks = { ...p.bookmarks };
  if (player.reader) bookmarks[player.reader.book] = player.reader;
  else if (p.player.reader) delete bookmarks[p.player.reader.book];
  return { ...p, player, bookmarks };
}
export function restore(raw: string | null): Profile {
  if (!raw) return fresh();
  try {
    const p = JSON.parse(raw) as Profile;
    const s = migrateAvatar(p.player);
    if (
      !Object.hasOwn(modes, p.mode) ||
      !walls[p.wall] ||
      !Number.isInteger(s.coins) ||
      s.coins < 0 ||
      !Array.isArray(s.owned) ||
      !categories.every(
        (k) => byId[s.equipped[k]]?.slot === k && s.owned.includes(s.equipped[k]),
      ) ||
      !s.stars ||
      typeof s.stars !== "object" ||
      !Object.entries(p.bookmarks).every(
        ([key, b]) =>
          books[b.book] &&
          String(b.book) === key &&
          Number.isInteger(b.page) &&
          b.page >= 0 &&
          b.page < 14 &&
          Array.isArray(b.missed),
      )
    )
      return fresh();
    return { ...p, player: { ...starter(), ...s, reader: null } };
  } catch {
    return fresh();
  }
}

// The wallet is finite. A full collection earns the wings even if all the stars were spent.
export function completedLibrary(player: Save) {
  return books.length > 0 && books.every((_, i) => Object.hasOwn(player.stars, i));
}

export function wearPreview(player: Save, id: string) {
  const earned = id === FINAL_ITEM && !player.owned.includes(id) && completedLibrary(player);
  return equip(earned ? { ...player, owned: [...player.owned, id] } : player, id);
}
