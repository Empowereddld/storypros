import { shopCheckout } from "@/lib/shop.functions";
import { isCloudId } from "./cloud";
import { getCatalog } from "./collectibles";
import { findOutfitItem, FINAL_ITEM } from "./outfit";
import {
  getActiveProgressChild,
  getCompletedStoryIds,
  getPaperPlanes,
  syncShopBalance,
} from "./progress";
import { cacheShopChoice, isOwned } from "./shop";
import { getStoriesByLevel } from "./stories";

const library = getStoriesByLevel(1);
export function earnedWings() {
  const finished = new Set(getCompletedStoryIds());
  return library.length > 0 && library.every((book) => finished.has(book.id));
}

const pending = new Set<string>();
export async function checkout(childId: string, key: string, confirmedPrice: number) {
  if (!childId || childId !== getActiveProgressChild() || pending.has(childId)) return false;
  pending.add(childId);
  try {
    if (isCloudId(childId)) {
      const result = await shopCheckout({ data: { childId, key, confirmedPrice } });
      syncShopBalance(childId, result.balance);
      if (!result.success) return false;
    } else {
      // The local editor workspace has no authenticated cloud wallet.
      const outfit = findOutfitItem(key);
      const item =
        outfit ??
        getCatalog().find(
          (i) => i.id === key && (i.category === "airplane_design" || i.category === "wallpaper"),
        );
      if (!item) return false;
      const cost =
        isOwned(childId, key) || (outfit?.id === FINAL_ITEM && earnedWings()) ? 0 : item.price;
      if (cost > getPaperPlanes() || (cost > 0 && confirmedPrice !== cost)) return false;
      syncShopBalance(childId, getPaperPlanes() - cost);
    }
    cacheShopChoice(childId, key);
    return true;
  } finally {
    pending.delete(childId);
  }
}
