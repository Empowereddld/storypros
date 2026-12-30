import { useEffect, useRef } from "react";
import { startingOutfit } from "@/services/outfit";
import { drawAvatar } from "../avatar";
import type { CharacterLook } from "./profile";
import type { CharacterStage } from "./stage";
import { action, durations, stills, type Moment } from "./moves.js";

type Props = {
  look: CharacterLook;
  moment?: Moment;
  portrait?: boolean;
  reduce: boolean;
  yaw?: number;
  className?: string;
  onReady?: (supported: boolean) => void;
};

// Keep one model alive while the child experiments with the controls. The
// presentation canvas also works on devices where 3D is unavailable.
export function CharacterModel({
  look,
  moment = "idle",
  portrait = false,
  reduce,
  yaw = 0,
  className,
  onReady,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<() => void>(() => {});
  const props = useRef({ look, moment, portrait, reduce, yaw, onReady });
  useEffect(() => {
    props.current = { look, moment, portrait, reduce, yaw, onReady };
    redraw.current();
  }, [look, moment, portrait, reduce, yaw, onReady]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      closed = false,
      failed = false,
      start = 0,
      previous = -1;
    let rig: CharacterStage | undefined, model: CharacterLook | undefined;
    const source = document.createElement("canvas");
    function fallback() {
      failed = true;
      rig?.dispose();
      rig = undefined;
      props.current.onReady?.(false);
    }
    function paint(now: number) {
      if (closed) return;
      const { look, portrait, reduce, yaw, moment, onReady } = props.current;
      const w = canvas.width,
        h = canvas.height;
      if (!w || !h) return;
      const end = durations[moment];
      const elapsed = reduce ? stills[moment] : Math.min(end, (now - start) / 1000);
      if (!reduce && elapsed < end) {
        frame = requestAnimationFrame(paint);
        if (now - previous < 30 && previous >= 0) return;
      }
      previous = now;
      if (rig) {
        try {
          if (model !== look) {
            rig.replace(look);
            model = look;
          }
          const pose = action(moment, elapsed);
          rig.size(w, h);
          // Fit full-body characters even when the phone has very little width.
          const top = look.equipped?.Hats && look.equipped.Hats !== "none" ? 4.7 : 4.31;
          const fit = Math.max(top + 0.13, (2.68 * h) / w);
          const framing = portrait ? [1.72, top] : [top - fit, top];
          rig.render({ ...pose, framing, yaw: (pose.yaw ?? 0) + yaw });
          ctx!.clearRect(0, 0, w, h);
          ctx!.drawImage(source, 0, 0);
          onReady?.(true);
          return;
        } catch {
          fallback();
        }
      }
      if (!failed) return;
      ctx!.clearRect(0, 0, w, h);
      const scale = portrait ? Math.min(w / 117, h / 112) : Math.min(w / 150, h / 220);
      ctx!.save();
      ctx!.translate(w / 2, portrait ? h * 0.48 + scale * 152 : h * 0.94);
      drawAvatar(
        ctx!,
        look.equipped ?? startingOutfit,
        scale,
        0,
        0,
        Math.sin(yaw),
        Math.cos(yaw) < 0,
        look,
      );
      ctx!.restore();
    }
    // Named apart from the `redraw` ref: a local `redraw` would shadow it, and
    // new choices would then never reach the canvas.
    function repaint() {
      cancelAnimationFrame(frame);
      previous = -1;
      if (rig || failed) paint(performance.now());
    }
    redraw.current = () => {
      start = performance.now();
      repaint();
    };
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(
        2,
        window.devicePixelRatio || 1,
        900 / Math.max(1, canvas.clientHeight),
      );
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      repaint();
    });
    observer.observe(canvas);
    const lost = () => {
      if (!closed && !failed) {
        fallback();
        repaint();
      }
    };
    source.addEventListener("webglcontextlost", lost);
    import("./stage.js")
      .then(({ stage }) => {
        if (closed) return;
        rig = stage(source);
        redraw.current();
      })
      .catch(lost);
    return () => {
      closed = true;
      redraw.current = () => {};
      cancelAnimationFrame(frame);
      observer.disconnect();
      source.removeEventListener("webglcontextlost", lost);
      rig?.dispose();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "100%" }}
    />
  );
}
