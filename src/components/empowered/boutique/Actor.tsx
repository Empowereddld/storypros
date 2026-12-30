import { useLayoutEffect, useRef } from "react";
import {
  avatar,
  FINAL_ITEM,
  motionFrame,
  TRAIL_DEMO,
  type Outfit,
  type Slot,
} from "@/services/outfit";
import { mapCharacter } from "../village/character/mapCharacter";
import type { CharacterLook } from "../village/character/profile";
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
  look?: CharacterLook;
  playback?: number;
  calm?: boolean;
  move?: string;
  cropped?: Slot;
  stage?: boolean;
  onRest?: () => void;
  onPaint?: () => void;
};

// Static product pictures and the live fitting room share the same canvas art.
// A tap on an action plays it once. The small item pictures stay still.
export function Actor({
  outfit,
  look,
  playback,
  calm = false,
  move = "",
  cropped,
  stage,
  onRest,
  onPaint,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const model = useRef<ReturnType<typeof mapCharacter> | null>(null);
  const refresh = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    if (stage && look) {
      const dressed = { ...look, equipped: outfit };
      if (model.current) model.current.replace(dressed);
      else model.current = mapCharacter(dressed, false, () => refresh.current());
    } else {
      model.current?.dispose();
      model.current = null;
    }
  }, [outfit, stage, look]);
  useLayoutEffect(
    () => () => {
      model.current?.dispose();
      model.current = null;
    },
    [],
  );
  useLayoutEffect(() => {
    const el = ref.current!;
    const ctx = el.getContext("2d");
    if (!ctx) {
      onPaint?.();
      return;
    }
    const player = avatar(outfit, look);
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
      const renderCharacter = (x: number, phase = 0, yaw = 0) => {
        if (!model.current) return false;
        ctx.save();
        ctx.translate(x, feet);
        const painted = model.current.paint(
          ctx,
          h,
          {
            x: 0,
            y: 0,
            height: (k * 194) / h,
            yaw,
            phase,
            wave: 0,
            walk: !calm && move === TRAIL_DEMO && action.active ? 1 : 0,
          },
          calm ? 0 : elapsed / 1000,
          t,
          move,
        );
        ctx.restore();
        return painted;
      };
      if (cropped === "Tops") {
        showTop(ctx, outfit.Tops, look?.outfit);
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
        if (!renderCharacter(x, phase * 8, calm ? 0 : -turn * 1.36))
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
      } else if (!renderCharacter(w / 2)) {
        person(ctx, player, w / 2, feet, k, action.active ? move : "", t, calm ? 0 : now / 1000);
      }
      if (!model.current?.isLoading()) onPaint?.();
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
    refresh.current = resize;
    resize();
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(2.5, window.devicePixelRatio || 1);
      if (
        el.width !== Math.round(el.clientWidth * ratio) ||
        el.height !== Math.round(el.clientHeight * ratio)
      )
        resize();
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      refresh.current = () => {};
    };
  }, [outfit, look, playback, calm, move, cropped, stage, onRest, onPaint]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={"shop-actor" + (cropped === "Tops" ? " garment" : "")}
    />
  );
}
