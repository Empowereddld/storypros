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
    if (!images.length) {
      setArt(true);
      return;
    }
    // A cached download can still need a frame to decode. Await only the
    // primary art, and let each failed image use its own fallback.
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
  return { root, onPaint, onFlightComplete, ready: art && avatar && flight };
}
