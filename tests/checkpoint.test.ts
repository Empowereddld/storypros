// Run with bun test tests/checkpoint.test.ts
import { afterEach, beforeEach, expect, test } from "bun:test";
import { clearCheckpoint, getCheckpoint, saveCheckpoint } from "../src/services/checkpoint";
import { PHASE_ORDER, TOTAL_PLAYABLE_PHASES, storyPercent } from "../src/services/storySequence";

const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const store = new Map<string, string>();
const key = "storypros_checkpoint_reader_book";

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  });
});
afterEach(() => {
  if (original) Object.defineProperty(globalThis, "localStorage", original);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

test("the closing celebration is excluded from the activity total", () => {
  expect(PHASE_ORDER[TOTAL_PLAYABLE_PHASES]).toBe("story-complete");
  expect(new Set(PHASE_ORDER).size).toBe(PHASE_ORDER.length);
  expect(storyPercent(0)).toBe(0);
  expect(storyPercent(0, 2, 6)).toBeGreaterThan(0);
  expect(storyPercent(0, 2, 6)).toBeLessThan(storyPercent(1));
  expect(storyPercent(2, 4, 6)).toBe(storyPercent(2));
  expect(storyPercent(TOTAL_PLAYABLE_PHASES)).toBe(100);
});

test("reading pages survive a quit, stay private to one child and clear on restart", () => {
  saveCheckpoint("reader", "book", 0, [], { index: 3, attempts: [] });
  expect(getCheckpoint("reader", "book")?.step?.index).toBe(3);
  expect(getCheckpoint("sibling", "book")).toBeNull();
  clearCheckpoint("reader", "book");
  expect(getCheckpoint("reader", "book")).toBeNull();
});

test("question attempts and stable phase IDs survive an ordering change", () => {
  const index = PHASE_ORDER.indexOf("comprehension");
  const step = {
    index: 2,
    attempts: [
      {
        child_id: "reader",
        story_id: "book",
        activity_type: "comprehension" as const,
        question_index: 2,
        attempt_number: 1,
        selected_option: "a",
        is_correct: false,
      },
    ],
  };
  saveCheckpoint("reader", "book", index, [], step);
  store.set(key, JSON.stringify({ ...JSON.parse(store.get(key)!), phaseIndex: 7 }));
  expect(getCheckpoint("reader", "book")).toMatchObject({ phaseIndex: index, step });
});

test("older saves still resume, invalid phases and malformed data do not", () => {
  const legacy = {
    childId: "reader",
    storyId: "book",
    phaseIndex: 4,
    phaseResults: [],
    savedAt: new Date().toISOString(),
  };
  store.set(key, JSON.stringify(legacy));
  expect(getCheckpoint("reader", "book")?.phaseIndex).toBe(4);
  for (const phaseIndex of [-1, 0, 2.5, TOTAL_PLAYABLE_PHASES]) {
    store.set(key, JSON.stringify({ ...legacy, phaseIndex }));
    expect(getCheckpoint("reader", "book")).toBeNull();
  }
  store.set(key, "{");
  expect(getCheckpoint("reader", "book")).toBeNull();
});

test("old saves expire and unavailable storage never blocks play", () => {
  saveCheckpoint("reader", "book", 1, []);
  store.set(key, JSON.stringify({ ...JSON.parse(store.get(key)!), savedAt: new Date(0).toISOString() }));
  expect(getCheckpoint("reader", "book")).toBeNull();
  expect(store.size).toBe(0);
  Object.defineProperty(globalThis, "localStorage", {
    get() {
      throw new Error("unavailable");
    },
  });
  expect(() => saveCheckpoint("reader", "book", 2, [])).not.toThrow();
  expect(getCheckpoint("reader", "book")).toBeNull();
});
