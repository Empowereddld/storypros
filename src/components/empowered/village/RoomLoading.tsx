import { useLayoutEffect, useRef } from "react";
import logo from "@/assets/story-pros-logo.png";
import { BookPlaneMark } from "../StoryProsBrand";
import { createFlight } from "../welcome/logoFlight";
import { useMedia } from "./useMedia";
import "./RoomEntrance.css";

// The route fallback and the room can trade places in one paint. Continue the
// same flight across that handoff, then reset once the screen is uncovered.
let started: number | undefined;
let reset = 0;

function Flight({ reduce, onComplete }: { reduce?: boolean; onComplete?: () => void }) {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useMedia("(prefers-reduced-motion: reduce)") || reduce;
  useLayoutEffect(() => {
    const brand = image.current!;
    const surface = canvas.current!;
    cancelAnimationFrame(reset);
    // A blocked logo, failed canvas, or zero-size frame must never lock the room.
    // Keep the inline book mark visible if the image itself is unavailable.
    let completed = false;
    const timeout = window.setTimeout(showLogo, 3200);
    function finish() {
      if (completed) return;
      completed = true;
      window.clearTimeout(timeout);
      onComplete?.();
    }
    function showLogo() {
      if (completed) return;
      cancelAnimationFrame(raf);
      if (brand.naturalWidth) brand.hidden = false;
      surface.hidden = true;
      finish();
    }
    let raf = 0;
    let draw: ReturnType<typeof createFlight> | undefined;
    function frame(now: number) {
      const w = surface.parentElement!.clientWidth;
      const h = surface.parentElement!.clientHeight;
      if (!w || !h) return showLogo();
      // Keep room preparation the priority, including on high-density tablets.
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt(1_400_000 / (w * h)));
      const width = Math.round(w * scale);
      const height = Math.round(h * scale);
      if (!draw || surface.width !== width || surface.height !== height) {
        const ctx = surface.getContext("2d");
        if (!ctx) return showLogo();
        surface.width = width;
        surface.height = height;
        draw = createFlight(ctx, brand);
      }
      started ??= now;
      // Skip the empty lead-in. The book is already open on the first frame.
      const t = 0.45 + (now - started) / 1000;
      draw(t);
      surface.hidden = false;
      if (t < 2.34) raf = requestAnimationFrame(frame);
      else finish();
    }
    const play = () => {
      if (completed) return;
      if (still || !brand.naturalWidth) return showLogo();
      brand.hidden = true;
      raf = requestAnimationFrame(frame);
    };
    if (brand.complete) play();
    else brand.addEventListener("load", play);
    brand.addEventListener("error", showLogo);
    return () => {
      window.clearTimeout(timeout);
      brand.removeEventListener("load", play);
      brand.removeEventListener("error", showLogo);
      cancelAnimationFrame(raf);
      reset = requestAnimationFrame(() => {
        started = undefined;
      });
    };
  }, [still, onComplete]);

  return (
    <div data-room-loading="" className="room-loading" role="status">
      <BookPlaneMark />
      <img ref={image} alt="" src={logo} hidden />
      <canvas aria-hidden ref={canvas} hidden />
      <span className="sr-only">Loading Story Pros…</span>
    </div>
  );
}

export function RoomLoading({
  reduce,
  ready = false,
  onComplete,
}: {
  reduce?: boolean;
  ready?: boolean;
  onComplete?: () => void;
}) {
  if (ready) return null;
  // Router pending screens mount before the destination has read its settings.
  if (reduce === undefined && typeof window !== "undefined") {
    try {
      reduce = window.localStorage.getItem("storypros_village_reduce_motion") === "true";
    } catch {
      // CSS still respects the device's motion setting.
    }
  }
  return <Flight reduce={reduce} onComplete={onComplete} />;
}
