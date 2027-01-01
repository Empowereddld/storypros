import type { StoryData } from "@/types/story";
import { getCheckpoint } from "./checkpoint";
import { getAllStories } from "./stories";
import { getProgress } from "./progress";
import { canAccessStory } from "./subscription";
import { TOTAL_PLAYABLE_PHASES } from "./storyPhases";
import { isWorkspaceAllStories } from "@/lib/workspacePreview";
export { TOTAL_PLAYABLE_PHASES };

export interface ContinueInfo {
  story: StoryData;
  status: "in-progress" | "not-started" | "replay";
  phaseIndex: number;
  totalPhases: number;
  slideIndex?: number;
  updatedAt?: string;
}

export function storyAction(status: ContinueInfo["status"]) {
  if (status === "in-progress") return "Continue Story";
  if (status === "replay") return "Read Again";
  return "Start Story";
}

/**
 * The portal and My Progress share one selection. Only eligible titles enter
 * the carousel. Keep three unfinished choices where possible, and insert each
 * newly available title beside the story that opened it. Rereads never open
 * another title. Keep older readers' existing checkpoints and finished books.
 */
export function getStoryChoices(childId: string) {
  const eligible = getAllStories().filter((story) => canAccessStory(childId, story.id));
  const finished = new Map<string, string>();
  for (const entry of getProgress().completions) {
    finished.set(entry.storyId, entry.completedAt);
  }

  // The preview workspace can open every title at once; families keep the short carousel.
  const everyStory = isWorkspaceAllStories();
  const order = everyStory ? eligible.slice() : eligible.slice(0, 3);
  let newest: string | undefined;
  for (const id of finished.keys()) {
    const index = order.findIndex((story) => story.id === id);
    if (index === -1) {
      // An older reader may have played out of order in the previous library.
      // Keep that title without using up one of the three unfinished choices.
      const previous = eligible.find((story) => story.id === id);
      if (previous) order.push(previous);
      continue;
    }
    const added = eligible.find((story) => !order.includes(story));
    if (!added) break;
    order.splice(index + 1, 0, added);
    newest = added.id;
  }

  if (everyStory && !newest) {
    // Nothing was just unlocked, so mark the next unread title as new.
    newest = eligible.find(
      (story) => !finished.has(story.id) && !getCheckpoint(childId, story.id),
    )?.id;
  }

  const choices: ContinueInfo[] = [];
  const remaining = eligible.filter((story) => !order.includes(story));
  for (const story of [...order, ...remaining]) {
    const checkpoint = getCheckpoint(childId, story.id);
    const completedAt = finished.get(story.id);
    if (!order.includes(story) && !completedAt && !checkpoint) continue;
    choices.push({
      story,
      status: checkpoint ? "in-progress" : completedAt ? "replay" : "not-started",
      phaseIndex: Math.min(checkpoint?.phaseIndex ?? 0, TOTAL_PLAYABLE_PHASES),
      totalPhases: TOTAL_PLAYABLE_PHASES,
      slideIndex: checkpoint?.slideIndex,
      updatedAt: checkpoint?.savedAt ?? completedAt,
    });
  }

  const current = choices.reduce<ContinueInfo | undefined>((best, choice) => {
    if (!best) return choice;
    if (choice.status === "in-progress" && best.status !== "in-progress") return choice;
    if (best.status === "in-progress" && choice.status !== "in-progress") return best;
    return (choice.updatedAt ?? "") > (best.updatedAt ?? "") ? choice : best;
  }, undefined);
  const fresh = choices.find((c) => c.story.id === newest && c.status === "not-started");
  return { choices, current, fresh };
}

export function getContinueStory(childId: string) {
  return getStoryChoices(childId).current;
}

/** "with-friends" → "With Friends" for the genre chip */
export function prettifyTheme(theme: string): string {
  return theme
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
