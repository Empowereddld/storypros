import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { getContinueStory } from "@/services/continueStory";
import { resolveStoryImage } from "@/services/storyImages";
import hall from "../portal/hall.webp";
import hallPortrait from "../portal/hall-portrait.webp";
import shop from "../boutique/shop.webp";
import village from "./village.webp";
import villagePortrait from "./village-portrait.webp";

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
export function warmImage(src: string) {
  const existing = art.get(src);
  if (existing) return existing;

  const image = new Image();
  if (art.size >= 5) art.delete(art.keys().next().value!);
  art.set(src, image);
  image.onerror = () => {
    if (art.get(src) === image) art.delete(src);
  };
  image.src = src;
  void image.decode?.().catch(() => {});
  return image;
}

export function useWarmRooms(childId: string, enabled: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!childId) return;
    // Prepare the map during character creation. Defer the other rooms
    // until the child enters the village, especially on slower connections.
    warmImage(window.matchMedia("(max-aspect-ratio:9/10)").matches ? villagePortrait : village);
    if (!enabled) return;
    const warm = () => {
      warmImage(hallImage());
      const story = getContinueStory(childId)?.story;
      const cover = story && resolveStoryImage(story.id, story.slides[0]?.image);
      if (cover) warmImage(cover);
      warmImage(shop);
    };
    warm();
    void router.preloadRoute({ to: "/library" }).catch(() => {});
    void router.preloadRoute({ to: "/shop" }).catch(() => {});
    const rotated = () => warmImage(hallImage());
    window.addEventListener("resize", rotated);
    return () => window.removeEventListener("resize", rotated);
  }, [childId, enabled, router]);
}
