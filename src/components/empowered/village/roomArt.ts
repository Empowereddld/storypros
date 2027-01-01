import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { getContinueStory, type ContinueInfo } from "@/services/continueStory";
import { resolveStoryImage } from "@/services/storyImages";
import hall from "../portal/hall.webp";
import hallPortrait from "../portal/hall-portrait.webp";
import shop from "../boutique/shop.webp";
import village from "./village.webp";
import villagePortrait from "./village-portrait.webp";
import { prepareHandoff } from "./roomHandoff";

// Match the CSS container below the portal header, including short landscape phones.
export function hallImage() {
  if (typeof window === "undefined") return hall;
  const { innerWidth: w, innerHeight: h } = window;
  const bar = w > h && h <= 570 ? 54 : Math.max(64, Math.min(86, h * 0.087));
  return w / (Math.max(h, 345) - bar) <= 59 / 50 ? hallPortrait : hall;
}

// Keep only a handful of decoded images, never profile or progress data.
// The actual room always reads the current child's choices again on mount.
const art = new Map<string, HTMLImageElement>();
export function warmImage(src: string, priority: "auto" | "low" = "auto") {
  const existing = art.get(src);
  if (existing) {
    if (priority === "auto") existing.fetchPriority = "auto";
    return existing;
  }

  const image = new Image();
  image.fetchPriority = priority;
  if (art.size >= 5) art.delete(art.keys().next().value!);
  art.set(src, image);
  image.onerror = () => {
    if (art.get(src) === image) art.delete(src);
  };
  image.src = src;
  void image.decode?.().catch(() => {});
  return image;
}

// Both the portal and the progress page can open a saved reading page.
// Only prepare public artwork and code. Leave the checkpoint and audio alone.
export function useWarmReader(choice?: ContinueInfo) {
  const router = useRouter();
  const id = choice?.story.id;
  const index = choice?.phaseIndex === 0 ? (choice.slideIndex ?? 0) : 0;
  const image = choice?.story.slides[index]?.image;
  useEffect(() => {
    if (!id) return;
    void router.preloadRoute({ to: "/story/$storyId", params: { storyId: id } }).catch(() => {});
    const src = resolveStoryImage(id, image);
    if (src) return prepareHandoff("/story/" + id, warmImage(src, "low"));
  }, [id, image, router]);
}

export function useWarmRooms(childId: string, enabled: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!childId) return;
    // Prepare the map during character creation. Defer the other rooms
    // until the child enters the village, especially on slower connections.
    let clearPortal: (() => void) | undefined;
    let clearShop: (() => void) | undefined;
    const story = enabled ? getContinueStory(childId)?.story : undefined;
    const cover = story && resolveStoryImage(story.id, story.slides[0]?.image);
    const warmLayout = () => {
      warmImage(window.matchMedia("(max-aspect-ratio:9/10)").matches ? villagePortrait : village);
      if (!enabled) return;
      const hall = warmImage(hallImage(), "low");
      clearPortal = prepareHandoff("/library", hall, ...(cover ? [warmImage(cover, "low")] : []));
    };
    warmLayout();
    if (enabled) {
      clearShop = prepareHandoff("/shop", warmImage(shop, "low"));
      void router.preloadRoute({ to: "/library" }).catch(() => {});
      void router.preloadRoute({ to: "/shop" }).catch(() => {});
    }
    window.addEventListener("resize", warmLayout);
    return () => {
      clearPortal?.();
      clearShop?.();
      window.removeEventListener("resize", warmLayout);
    };
  }, [childId, enabled, router]);
}
