import type { Outfit } from "@/services/outfit";
import { useLayoutEffect, useRef } from "react";
import { drawAvatar } from "../village/avatar";

export const WALK_MS = 1020;
const clamp = (t: number) => Math.max(0, Math.min(1, t));

export function PortalAvatar({ walking, outfit }: { walking: boolean; outfit: Outfit }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const start = performance.now();
    let w = 0,
      h = 0,
      frame = 0;
    const paint = (now: number) => {
      if (!w || !h) return;
      const t = walking ? clamp((now - start) / WALK_MS) : 0;
      const p = clamp(t / 0.87);
      const progress = p * p * (3 - 2 * p);
      const portrait = w / h <= 1.18;
      const phone = portrait && w <= 600;
      // Land just below the rug trim, leaving room for the page dots on phones.
      const feet = portrait ? (phone ? (h < 650 ? 0.861 : 0.886) : 0.931) : h > 500 ? 0.97 : 0.957;
      const height = portrait
        ? phone
          ? h < 650
            ? 0.167
            : 0.19
          : 0.212
        : h < 510
          ? 0.215
          : 0.246;
      const scale = Math.min(h * height, w * 0.48) / 194;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * (feet - progress * (feet - 0.515)));
      ctx.globalAlpha = 1 - clamp((t - 0.65) / 0.17);
      drawAvatar(
        ctx,
        outfit,
        scale * (1 - progress * 0.4),
        0,
        Math.sin(progress * 6 * Math.PI),
        0,
        t > 0.045,
      );
      ctx.restore();
      if (!walking) return;
      const glow = clamp((t - 0.47) / 0.36);
      if (glow > 0) {
        ctx.save();
        const r = Math.min(w, h) * (0.27 + 0.44 * glow);
        const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, r);
        g.addColorStop(0, "#fffde8");
        g.addColorStop(0.5, "#ffd085a1");
        g.addColorStop(1, "#c17aff00");
        ctx.globalAlpha = glow;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = clamp((t - 0.73) / 0.27);
        ctx.fillStyle = "#fffaeb";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      if (t < 1) frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      cancelAnimationFrame(frame);
      paint(performance.now());
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [walking, outfit]);
  return <canvas ref={ref} className="player" aria-hidden />;
}
