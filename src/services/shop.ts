import { db, isCloudId, logSyncError, emitDataUpdated } from "./cloud";
import { getCatalog, type CollectibleCategory } from "./collectibles";
import { byId, categories, findOutfitItem, outfitKey, startingOutfit, type Outfit } from "./outfit";
export {
  getCatalog,
  getCatalogByCategory,
  type Collectible,
  type CollectibleCategory,
} from "./collectibles";

// ── Persisted owned items (per child) ──
// localStorage = synchronous cache; owned_collectibles table = source of truth

const SHOP_KEY = "storypros_shop";

function loadOwnedItems(): Map<string, Set<string>> {
  try {
    const raw = localStorage.getItem(SHOP_KEY);
    if (raw) {
      const obj = JSON.parse(raw) as Record<string, string[]>;
      const map = new Map<string, Set<string>>();
      for (const [k, v] of Object.entries(obj)) {
        map.set(k, new Set(v));
      }
      return map;
    }
  } catch {
    /* ignore */
  }
  return new Map();
}

function saveOwnedItems(): void {
  try {
    const obj: Record<string, string[]> = {};
    for (const [k, v] of ownedItems.entries()) {
      obj[k] = [...v];
    }
    localStorage.setItem(SHOP_KEY, JSON.stringify(obj));
  } catch {
    /* ignore */
  }
}

const ownedItems = loadOwnedItems();

function getOwned(childId: string): Set<string> {
  if (!ownedItems.has(childId)) {
    // Everyone starts with the classic plane
    ownedItems.set(childId, new Set(["plane-classic"]));
    saveOwnedItems();
  }
  return ownedItems.get(childId)!;
}

// A stable snapshot lets the Village and Portal redraw after cloud hydration.
const outfits = new Map<string, Outfit>();
const revision = new Map<string, number>();
function rememberOutfit(childId: string, outfit: Outfit) {
  outfits.set(childId, outfit);
  try {
    localStorage.setItem("storypros_outfit_" + childId, JSON.stringify(outfit));
  } catch {
    /* Keep this session's selection. */
  }
}

export function getOutfit(childId: string): Outfit {
  const cached = outfits.get(childId);
  if (cached) return cached;
  const outfit = { ...startingOutfit };
  if (!childId || typeof window === "undefined") return startingOutfit;
  try {
    const saved = JSON.parse(localStorage.getItem("storypros_outfit_" + childId) || "{}");
    for (const slot of categories) {
      const item = byId[saved[slot]];
      if (item?.slot === slot && (item.price === 0 || isOwned(childId, outfitKey(item.id)))) {
        outfit[slot] = item.id;
      }
    }
  } catch {
    /* Start in the Village clothes until the cloud responds. */
  }
  outfits.set(childId, outfit);
  return outfit;
}

export async function hydrateOwnedFromCloud(childId: string): Promise<void> {
  if (!isCloudId(childId)) return;
  const version = (revision.get(childId) ?? 0) + 1;
  revision.set(childId, version);
  try {
    const [owned, worn] = await Promise.all([
      db.from("owned_collectibles").select("collectible_id").eq("child_id", childId),
      db.from("storypros_outfit").select("slot,item_id").eq("child_id", childId),
    ]);
    if (owned.error) throw owned.error;
    if (revision.get(childId) !== version) return;
    const ids = new Set<string>(
      (owned.data ?? []).map((r: { collectible_id: string }) => r.collectible_id),
    );
    ids.add("plane-classic");
    ownedItems.set(childId, ids);
    saveOwnedItems();
    if (!worn.error) {
      const outfit = { ...startingOutfit };
      for (const row of worn.data ?? []) {
        const item = findOutfitItem(row.item_id);
        if (item && item.slot === row.slot && (item.price === 0 || ids.has(row.item_id)))
          outfit[item.slot] = item.id;
      }
      rememberOutfit(childId, outfit);
    } else logSyncError("hydrate outfit")(worn.error);
    emitDataUpdated("collectibles");
  } catch (err) {
    logSyncError("hydrate collectibles")(err);
  }
}

/** Called only after successful checkout. An older read cannot undo a purchase. */
export function cacheShopChoice(childId: string, key: string) {
  revision.set(childId, (revision.get(childId) ?? 0) + 1);
  const item = findOutfitItem(key);
  if (!item || item.price > 0) {
    getOwned(childId).add(key);
    saveOwnedItems();
  }
  if (item) rememberOutfit(childId, { ...getOutfit(childId), [item.slot]: item.id });
  emitDataUpdated("collectibles");
}

/** Write-through a newly acquired collectible (purchase or badge) */
function syncOwnedToCloud(childId: string, collectibleId: string): void {
  if (!isCloudId(childId)) return;
  void db
    .from("owned_collectibles")
    .upsert(
      { child_id: childId, collectible_id: collectibleId },
      { onConflict: "child_id,collectible_id" },
    )
    .then(({ error }) => {
      if (error) logSyncError("insert collectible")(error);
    });
}

// ── Public API ──

export function getOwnedItems(childId: string): string[] {
  return [...getOwned(childId)];
}

export function isOwned(childId: string, collectibleId: string): boolean {
  return getOwned(childId).has(collectibleId);
}

export function awardBadge(childId: string, badgeId: string): boolean {
  const item = getCatalog().find((c) => c.id === badgeId && c.category === "badge");
  if (!item) return false;
  const owned = getOwned(childId);
  if (owned.has(badgeId)) return false;
  owned.add(badgeId);
  saveOwnedItems();
  syncOwnedToCloud(childId, badgeId);
  return true;
}

export const CATEGORY_META: Record<CollectibleCategory, { label: string; icon: string }> = {
  airplane_design: { label: "Planes", icon: "✈️" },
  badge: { label: "Badges", icon: "🏅" },
  wallpaper: { label: "Wallpapers", icon: "🖼️" },
  lore_card: { label: "Lore", icon: "📜" },
  airplane_trick: { label: "Tricks", icon: "🌀" },
};
