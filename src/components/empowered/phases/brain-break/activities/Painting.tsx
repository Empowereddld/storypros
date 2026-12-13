import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { TactileButton } from "../../../TactileButton";
import dariaImg from "@/assets/daria-solo.png";
import { COPY } from "../config";
/* ── Break: painting with Daria ── */
const PAINT_W = 440;
const PAINT_H = 260;
const PAINT_BRUSH = 16;
const PAINT_COLORS = ["#521d99", "#fdc003", "#e5484d", "#3b82f6", "#22a55b", "#111111"];

export function Painting({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState(PAINT_COLORS[0]);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  // White paper, sized for the screen (crisper on retina/iPad).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = PAINT_W * dpr;
    c.height = PAINT_H * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PAINT_W, PAINT_H);
  }, []);

  const ctx2d = () => canvasRef.current?.getContext("2d") ?? null;

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * PAINT_W) / r.width,
      y: ((e.clientY - r.top) * PAINT_H) / r.height,
    };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = ctx2d();
    if (!ctx) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const p = at(e);
    last.current = p;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PAINT_BRUSH / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = ctx2d();
    if (!ctx) return;
    const p = at(e);
    const from = last.current ?? p;
    ctx.strokeStyle = color;
    ctx.lineWidth = PAINT_BRUSH;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const end = () => {
    drawing.current = false;
    last.current = null;
  };

  const clear = () => {
    const ctx = ctx2d();
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PAINT_W, PAINT_H);
  };

  return (
    <div className="text-center animate-slide-up">
      <h1 className="font-display text-[26px] font-extrabold text-primary sm:text-[32px]">
        {COPY.colouring.title}
      </h1>
      <p className="mt-1 text-sm font-bold text-ink-soft">{COPY.colouring.freeDrawInstruction}</p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
        <img
          src={dariaImg}
          alt={COPY.colouring.dariaPaintingAlt}
          className="h-[130px] w-auto object-contain animate-wiggle sm:h-[160px]"
          draggable={false}
        />
        <canvas
          ref={canvasRef}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
          aria-label={COPY.colouring.paperLabel}
          className="rounded-[20px] border-2 border-accent bg-card shadow-card"
          style={{ width: PAINT_W, height: PAINT_H, touchAction: "none" }}
        />
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {PAINT_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            aria-label={COPY.colouring.useColor(c)}
            aria-pressed={color === c}
            className={cn(
              "h-11 w-11 rounded-full border-2 transition-transform active:scale-90",
              color === c ? "border-primary ring-2 ring-primary/30" : "border-ink/10",
            )}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>

      <div className="mt-5 flex justify-center gap-3">
        <TactileButton fullWidth={false} variant="secondary" onClick={clear}>
          {COPY.colouring.clearPaper}
        </TactileButton>
        <TactileButton fullWidth={false} onClick={onDone}>
          {COPY.done}
        </TactileButton>
      </div>
    </div>
  );
}
