import { getStoryIds } from "./stories";
import { getCatalogByCategory, getOwnedItems, type Collectible } from "./shop";
import { getStreak, getMasteryProgress, getCompletedStoryIds } from "./progress";

const BADGE_ORDER = [
  "badge-first-story",
  "badge-3-stories",
  "badge-5-streak",
  "badge-perfect",
  "badge-level-2",
  "badge-all-elements",
  "badge-all-stories",
] as const;

/** Shared visual state for Home and Rewards. Does not grant purchases. */
export function getBadgeProgress(childId: string) {
  const streak = getStreak();
  const mastery = getMasteryProgress();
  const completedCount = getCompletedStoryIds().length;
  const catalog = getCatalogByCategory("badge");
  const owned = new Set(getOwnedItems(childId));
  const levelOneCount = getStoryIds(1).length || 11;

  const progressFor = (id: string) => {
    switch (id) {
      case "badge-first-story":
        return { current: Math.min(completedCount, 1), target: 1 };
      case "badge-3-stories":
        return { current: Math.min(completedCount, 3), target: 3 };
      case "badge-5-streak":
        return { current: Math.min(streak, 5), target: 5 };
      case "badge-level-2":
        return { current: mastery.storiesMastered, target: mastery.storiesRequired };
      case "badge-all-stories":
        return { current: Math.min(completedCount, levelOneCount), target: levelOneCount };
      default:
        return null;
    }
  };

  return BADGE_ORDER.map((id) => catalog.find((c) => c.id === id))
    .filter((c): c is Collectible => Boolean(c))
    .map((item) => {
      const progress = progressFor(item.id);
      const unlocked =
        owned.has(item.id) || (progress ? progress.current >= progress.target : false);
      return { ...item, progress, unlocked };
    });
}
