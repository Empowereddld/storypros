import { useRef, type PointerEvent, type MouseEvent } from "react";

interface Gesture {
  id: number;
  x: number;
  y: number;
  width: number;
  active: boolean;
}

export function useStorySwipe(
  enabled: boolean,
  reduce: boolean,
  turn: (direction: number) => void,
) {
  const gesture = useRef<Gesture | null>(null);
  const ignoreClick = useRef(false);
  function down(e: PointerEvent<HTMLElement>) {
    ignoreClick.current = false;
    if (!enabled || !e.isPrimary || e.button !== 0) return;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width: Math.min(480, e.currentTarget.clientWidth * 0.76),
      active: false,
    };
  }
  function move(e: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.active && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      gesture.current = null;
      ignoreClick.current = true;
      return;
    }
    if (!g.active && Math.abs(dx) < 9) return;
    if (!g.active) {
      g.active = true;
      e.currentTarget.setPointerCapture(g.id);
      e.currentTarget.classList.add("dragging");
    }
    ignoreClick.current = true;
    if (!reduce)
      e.currentTarget.style.setProperty(
        "--drag",
        String(Math.max(-0.64, Math.min(0.64, dx / g.width))),
      );
  }
  function end(e: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    e.currentTarget.classList.remove("dragging");
    e.currentTarget.style.removeProperty("--drag");
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) ignoreClick.current = true;
    if (
      e.type === "pointerup" &&
      Math.abs(dx) > Math.min(50, g.width * 0.14) &&
      Math.abs(dx) > Math.abs(dy) * 1.15
    ) {
      turn(dx < 0 ? 1 : -1);
    }
  }
  return {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: (e: PointerEvent<HTMLElement>) => {
      if (e.target === e.currentTarget) end(e);
    },
    onClickCapture: (e: MouseEvent<HTMLElement>) => {
      if (e.detail && ignoreClick.current) {
        e.stopPropagation();
        e.preventDefault();
        ignoreClick.current = false;
      }
    },
  };
}
