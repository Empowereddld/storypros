import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { warmImage } from "./roomArt";

// The first usable frame is the finish line. Never wait for an animation.
// Menu pictures and neighbouring books remain optional.
export function useRoomEntrance<T extends HTMLElement>(needsAvatar = true, background?: string) {
  const root = useRef<T>(null);
  const [art, setArt] = useState(false);
  const [avatar, setAvatar] = useState(!needsAvatar);
  const onPaint = useCallback(() => setAvatar(true), []);
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    const images = Array.from(host.querySelectorAll<HTMLImageElement>("img[data-room-art]"));
    if (background) images.push(warmImage(background));
    if (images.every((image) => image.complete && image.naturalWidth > 0)) {
      setArt(true);
      return;
    }
    // Uncached art needs to decode before the scene becomes interactive.
    let active = true;
    function reveal() {
      if (!active) return;
      active = false;
      window.clearTimeout(limit);
      setArt(true);
    }
    const limit = window.setTimeout(reveal, host.querySelector(".village-map") ? 8000 : 2000);
    void Promise.allSettled(images.map((image) => image.decode?.())).then(reveal);
    return () => {
      active = false;
      window.clearTimeout(limit);
    };
  }, [background]);
  useLayoutEffect(() => {
    if (avatar) return;
    // A hidden or zero-size canvas can miss its first paint (for example
    // when returning from a background tab). Don't trap a child behind it.
    const limit = window.setTimeout(onPaint, 4500);
    return () => window.clearTimeout(limit);
  }, [avatar, onPaint]);
  return { root, onPaint, ready: art && avatar };
}
