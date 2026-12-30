import { useCallback, useLayoutEffect, useRef, useState } from "react";

// The reader has no village settings controls, but still shares its preference.
function reducedMotion() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (document.querySelector(".story-village.reduced, .story-portal.calm, .village-shop.calm"))
    return true;
  try {
    return window.localStorage.getItem("storypros_village_reduce_motion") === "true";
  } catch {
    return false;
  }
}

// Let the browser keep the actual last frame, wherever the child has walked.
export function enterRoom(navigate: () => Promise<void>) {
  if (!document.startViewTransition || reducedMotion()) return navigate();
  const transition = document.startViewTransition(async () => {
    await navigate();
    const cover = document.querySelector("[data-room-loading]");
    if (!cover) return;
    // Keep the outgoing room for a short, cached load. For a longer wait
    // reveal the branded cover instead of freezing the whole browser.
    await new Promise<void>((resolve) => {
      const done = () => {
        observer.disconnect();
        window.clearTimeout(limit);
        resolve();
      };
      const observer = new MutationObserver(() => {
        if (!cover.isConnected || !cover.hasAttribute("data-room-loading")) done();
      });
      const limit = window.setTimeout(done, 420);
      observer.observe(cover, { attributeFilter: ["data-room-loading"] });
      if (cover.parentNode) observer.observe(cover.parentNode, { childList: true });
    });
  });
  // A rotation or a second navigation can legitimately skip the animation.
  void transition.ready.catch(() => {});
  return transition.updateCallbackDone;
}

function decoded(image: HTMLImageElement) {
  if (image.decode) return image.decode().catch(() => {});
  if (image.complete) return Promise.resolve();
  return new Promise<void>((resolve) => {
    image.addEventListener("load", () => resolve(), { once: true });
    image.addEventListener("error", () => resolve(), { once: true });
  });
}

// Keep the real scene mounted and measurable while the illustration decodes.
// Only the first paint is gated. Trying on clothes and changing story choices
// must never bring back the loader.
export function useRoomEntrance<T extends HTMLElement>(needsAvatar = true, background?: string) {
  const root = useRef<T>(null);
  const [art, setArt] = useState(false);
  const [avatar, setAvatar] = useState(!needsAvatar);
  const onPaint = useCallback(() => setAvatar(true), []);
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    let active = true;
    const images = Array.from(host.querySelectorAll("img")).filter(
      (image) => image.getClientRects().length && !image.closest(".away"),
    );
    if (background) {
      const image = new Image();
      image.src = background;
      images.push(image);
    }
    void Promise.all(images.map(decoded)).then(() => {
      if (active) setArt(true);
    });
    return () => {
      active = false;
    };
  }, [background]);
  const ready = art && avatar;
  useLayoutEffect(() => {
    if (ready) return;
    // An offline asset or unavailable canvas must never trap a child.
    const limit = window.setTimeout(() => {
      setArt(true);
      setAvatar(true);
    }, 8000);
    return () => window.clearTimeout(limit);
  }, [ready]);
  return { root, onPaint, ready };
}
