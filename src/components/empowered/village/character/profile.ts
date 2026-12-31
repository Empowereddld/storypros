import { drawnStyle } from "./hairstyles";
import { starterShirt, type StarterShirt } from "./shirts";
import { useMemo, useSyncExternalStore } from "react";
import { getOutfit } from "@/services/shop";
import type { Outfit } from "@/services/outfit";

export const skinTones = [
  "#ffe4da",
  "#fbdcc5",
  "#ecdac0",
  "#f8bb88",
  "#da9059",
  "#bd7146",
  "#954f2a",
  "#633623",
];
export const hairColours = ["#21181c", "#48231a", "#6b331e", "#b84e1c", "#edb957", "#713cb9"];
const styles = Object.keys(drawnStyle);

const faces = ["bright", "gentle", "soft", "sunny"] as const;
export type CharacterLook = {
  skin: string;
  hair: string;
  style: keyof typeof drawnStyle;
  face: (typeof faces)[number];
  outfit: StarterShirt;
  glasses: boolean;
  aids: boolean;
  equipped?: Outfit;
};
export const defaultLook: CharacterLook = {
  skin: skinTones[0],
  hair: hairColours[0],
  style: "bare",
  face: "bright",
  outfit: "yellow",
  glasses: false,
  aids: false,
};

// Like Story Clues, each reader has a separate preference on this device.
// Never put shop ownership, a child's name or any other profile data here.
const key = (id: string) => "storypros_character_" + id;
const event = "storypros:character-updated";
const memory = new Map<string, string>();
function read(id: string) {
  if (!id) return null;
  if (memory.has(id)) return memory.get(id)!;
  try {
    return window.localStorage.getItem(key(id));
  } catch {
    return null;
  }
}
function parse(raw: string | null): CharacterLook | undefined {
  if (!raw) return;
  try {
    const { skin, hair, style, face, outfit: savedOutfit, glasses, aids } = JSON.parse(raw);
    const outfit = savedOutfit === "ocean" ? "green"
      : ["star", "berry", "violet"].includes(savedOutfit) ? "yellow" : savedOutfit;
    if (
      skinTones.includes(skin) &&
      hairColours.includes(hair) &&
      styles.includes(style) &&
      faces.includes(face) &&
      starterShirt(outfit) &&
      typeof glasses === "boolean" &&
      typeof aids === "boolean"
    )
      return { skin, hair, style, face, outfit, glasses, aids };
  } catch {
    /* Corrupt preferences restart the creator. */
  }
}
export function saveCharacter(id: string, look: CharacterLook) {
  if (!id) return;
  const clean = parse(JSON.stringify(look));
  if (!clean) return;
  const value = JSON.stringify(clean);
  try {
    window.localStorage.setItem(key(id), value);
    memory.delete(id);
  } catch {
    memory.set(id, value);
  }
  window.dispatchEvent(new Event(event));
}
function subscribe(update: () => void) {
  window.addEventListener(event, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(event, update);
    window.removeEventListener("storage", update);
  };
}
export function useCharacter(childId: string) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(childId),
    () => null,
  );
  return useMemo(() => parse(raw), [raw]);
}
export function useDressedCharacter(childId: string) {
  const look = useCharacter(childId);
  const equipped = getOutfit(childId);
  return useMemo(() => (look ? { ...look, equipped } : undefined), [look, equipped]);
}
