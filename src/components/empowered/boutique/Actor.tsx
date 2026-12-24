import { useLayoutEffect, useRef } from "react";
import {
  avatar,
  FINAL_ITEM,
  motionFrame,
  TRAIL_DEMO,
  type Outfit,
  type Slot,
} from "@/services/outfit";
import { person, showTop } from "./paint";
import { drawAccessory } from "./accessoryArt";
import { trail } from "./trails";

const sample: Record<string, number> = {
  Dance: 0.36,
  Shuffle: 0.37,
  Clap: 0.25,
  Peek: 0.5,
  Heart: 0.5,
  Hop: 0.5,
  Flex: 0.5,
};

type Props = {
  outfit: Outfit;
  calm?: boolean;
  move?: string;
  cropped?: Slot;
  stage?: boolean;
  onRest?: () => void;
};

// Static product pictures and the live fitting room share the same canvas art.
// A tap on an action plays it once. The small item pictures stay still.
export function Actor({ outfit, calm = false, move = "", cropped, stage, onRest }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const player = avatar(outfit);
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const w = el.width,
        h = el.height;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      // A frame timestamp may precede the click that scheduled it.
      const elapsed = Math.max(0, now - start);
      const action = motionFrame(move, elapsed, calm);
      const t = action.fraction;
      // Align the feet to the centre of the gold pedestal in shop.webp.
      const k = Math.min(w / (outfit.Extras === FINAL_ITEM ? 215 : 161), h / (stage ? 287 : 234));
      const feet = h * (stage ? 0.796 : 0.95);
      if (cropped === "Tops") {
        showTop(ctx, outfit.Tops);
      } else if (cropped === "Trails" && outfit.Trails !== "plain") {
        const span = Math.min(w * 0.73, h * 1.52);
        trail(ctx, outfit.Trails, (w + span) / 2, h / 2 + span * 0.14, -span, 0, span / 176, true);
      } else if (cropped === "Moves" || cropped === "Dances") {
        const id = outfit[cropped];
        person(ctx, player, w / 2, feet, k, id, sample[id] ?? 0.31, 0);
      } else if (
        cropped === "Shoes" ||
        cropped === "Hats" ||
        (cropped === "Extras" && outfit.Extras !== FINAL_ITEM)
      ) {
        drawAccessory(ctx, outfit[cropped]);
      } else if (move === TRAIL_DEMO && action.active) {
        const phase = t * Math.PI * 2;
        const extent = Math.min(w * 0.26, h * 0.51);
        const offset = calm ? extent * 0.82 : -extent * Math.sin(phase);
        const x = w / 2 + offset;
        const back = calm ? -extent * 1.7 : (t < 0.25 ? 0 : t < 0.75 ? -extent : extent) - offset;
        const turn = Math.cos(phase);
        ctx.globalAlpha = calm ? 1 : Math.min(1, Math.abs(turn) * 4, (1 - t) * 10);
        trail(ctx, outfit.Trails, x, feet - k * 12, back, 0, Math.min(k * 1.3, extent / 102));
        ctx.globalAlpha = 1;
        person(
          ctx,
          player,
          x,
          feet,
          k,
          "",
          0,
          calm ? 0 : now / 1000,
          calm ? 0 : Math.sin(phase * 8) * Math.abs(turn),
          calm ? 0 : -turn,
        );
      } else {
        person(ctx, player, w / 2, feet, k, action.active ? move : "", t, calm ? 0 : now / 1000);
      }
      if (action.active) frame = requestAnimationFrame(draw);
      else if (move) onRest?.();
    };
    const resize = () => {
      const ratio = Math.min(2.5, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * ratio);
      el.height = Math.round(el.clientHeight * ratio);
      cancelAnimationFrame(frame);
      draw(performance.now());
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [outfit, calm, move, cropped, stage, onRest]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={"shop-actor" + (cropped === "Tops" ? " garment" : "")}
    />
  );
}
