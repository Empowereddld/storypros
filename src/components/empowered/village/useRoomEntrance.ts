import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { warmImage } from "./roomArt";

// Reveal the prepared room only after its loading-logo flight finishes.
// Menu pictures and neighbouring books remain optional.
export function useRoomEntrance<T extends HTMLElement>(needsAvatar = true, background?: string) {
  const root = useRef<T>(null);
  const [art, setArt] = useState(false);
  const [avatar, setAvatar] = useState(!needsAvatar);
  const [flight, setFlight] = useState(false);
  const onFlightComplete = useCallback(() => setFlight(true), []);
  const onPaint = useCallback(() => setAvatar(true), []);
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    const images = Array.from(host.querySelectorAll<HTMLImageElement>("img[data-room-art]"));
    if (background) images.push(warmImage(background));
    const pending = new Set(images.filter((img) => !img.complete));
    if (!pending.size) {
      setArt(true);
      return;
    }
    const settled = (e: Event) => {
      pending.delete(e.currentTarget as HTMLImageElement);
      if (!pending.size) setArt(true);
    };
    for (const image of pending) {
      image.addEventListener("load", settled);
      image.addEventListener("error", settled);
    }
    // Keep the map covered until its paths are visible. Inside the portal and
    // shop the room has its own backdrop and usable controls even without art.
    const map = host.querySelector(".village-map");
    const limit = window.setTimeout(() => setArt(true), map ? 8000 : 750);
    return () => {
      window.clearTimeout(limit);
      for (const image of images) {
        image.removeEventListener("load", settled);
        image.removeEventListener("error", settled);
      }
    };
  }, [background]);
  useLayoutEffect(() => {
    if (avatar) return;
    // A hidden or zero-size canvas can miss its first paint (for example
    // when returning from a background tab). Don't trap a child behind it.
    const limit = window.setTimeout(onPaint, 4500);
    return () => window.clearTimeout(limit);
  }, [avatar, onPaint]);
  return { root, onPaint, onFlightComplete, ready: art && avatar && flight };
}
