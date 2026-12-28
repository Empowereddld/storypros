import { useSyncExternalStore } from "react";

// A reading preference on this browser, kept separate for each reader.
const key = (id: string) => "storypros_clues_" + id;
const inMemory = new Map<string, boolean>();
const eventName = "storypros:clues";

export function readStoryClues(childId: string) {
  if (inMemory.has(childId)) return inMemory.get(childId)!;
  try {
    // Start with support on. Only an explicit opt-out hides clues.
    return window.localStorage.getItem(key(childId)) !== "false";
  } catch {
    return true;
  }
}

export function saveStoryClues(childId: string, enabled: boolean) {
  try {
    window.localStorage.setItem(key(childId), String(enabled));
    inMemory.delete(childId);
  } catch {
    // If the browser blocks storage, retain the choice for this session.
    inMemory.set(childId, enabled);
  }
  window.dispatchEvent(new Event(eventName));
}

function subscribe(update: () => void) {
  window.addEventListener(eventName, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(eventName, update);
    window.removeEventListener("storage", update);
  };
}

export function useStoryClues(childId: string) {
  return useSyncExternalStore(
    subscribe,
    () => readStoryClues(childId),
    () => true,
  );
}
