import { useSyncExternalStore } from "react";
const query = "(prefers-reduced-motion: reduce)";
export const still = () =>
  typeof window === "undefined" || document.hidden || window.matchMedia(query).matches;
export function watchMotion(update: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  return () => {
    media.removeEventListener("change", update);
    document.removeEventListener("visibilitychange", update);
  };
}
export const useStill = () => useSyncExternalStore(watchMotion, still, () => true);
export function saveData() {
  return (
    typeof navigator !== "undefined" &&
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  );
}
/** A visual copy only. The destination owns events, focus and application state. */
export function travel(src: string, from: DOMRect, to: HTMLElement, duration: number) {
  if (still() || !to.animate || !to.isConnected) return;
  const end = to.getBoundingClientRect();
  if (!end.width || !from.width) return;
  const layer = new Image();
  layer.alt = "";
  layer.setAttribute("aria-hidden", "true");
  layer.src = src;
  Object.assign(layer.style, {
    position: "fixed",
    pointerEvents: "none",
    zIndex: "60",
    objectFit: "contain",
    borderRadius: "16px",
    left: end.left + "px",
    top: end.top + "px",
    width: end.width + "px",
    height: end.height + "px",
    transformOrigin: "top left",
  });
  document.body.append(layer);
  const animation = layer.animate(
    [
      {
        transform: `translate(${from.left - end.left}px,${from.top - end.top}px) scale(${from.width / end.width})`,
      },
      { transform: "none" },
    ],
    { duration, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
  const clear = () => {
    animation.cancel();
    layer.remove();
    unwatch();
    window.removeEventListener("resize", clear);
  };
  const unwatch = watchMotion(clear);
  window.addEventListener("resize", clear);
  animation.finished.then(clear, () => {});
  return clear;
}
