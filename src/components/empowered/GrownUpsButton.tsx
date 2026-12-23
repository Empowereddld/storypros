/* ─────────────────────────────────────────────
 * Grown-ups button
 *
 * Adult-only controls live behind a press-and-hold.
 * No reading and no maths for the adult, but a child
 * tapping around won't land in Settings by accident.
 * ───────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LockIcon } from "./StoryProsBrand";

const HOLD_MS = 2000;

export function GrownUpsButton({
  onEnter,
  className,
  village = false,
}: {
  onEnter: () => void;
  className?: string;
  village?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);
  const start = useRef(0);
  const done = useRef(false);

  function stop() {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setHolding(false);
    setProgress(0);
  }

  useEffect(() => stop, []);

  function tick() {
    const elapsed = Date.now() - start.current;
    const pct = Math.min(1, elapsed / HOLD_MS);
    setProgress(pct);
    if (pct >= 1) {
      if (!done.current) {
        done.current = true;
        stop();
        onEnter();
      }
      return;
    }
    raf.current = requestAnimationFrame(tick);
  }

  function begin() {
    if (raf.current !== null) return;
    done.current = false;
    start.current = Date.now();
    setHolding(true);
    raf.current = requestAnimationFrame(tick);
  }

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0) begin();
      }}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (!event.repeat) begin();
        }
      }}
      onKeyUp={stop}
      onBlur={stop}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Grown-ups: press and hold to open settings"
      className={cn(
        "relative inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full border border-accent/70 bg-card/80 px-4 py-2.5 text-xs font-extrabold text-ink-soft shadow-card transition-colors",
        holding && "text-primary",
        village && "grown",
        holding && village && "holding",
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-accent/70 transition-[width] duration-75"
        style={{ width: `${progress * 100}%` }}
      />
      {village ? (
        <>
          <FamilyIcon />
          <span className="relative">
            Grown-ups<small>{holding ? "Keep holding…" : "Hold for 2 seconds"}</small>
          </span>
        </>
      ) : (
        <>
          <LockIcon className="relative h-4 w-4" />
          <span className="relative">{holding ? "Keep holding…" : "Grown-ups"}</span>
        </>
      )}
    </button>
  );
}

function FamilyIcon() {
  return (
    <svg
      className="family-icon relative"
      viewBox="0 0 28 25"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9.9" cy="6.7" r="4.5" />
      <path d="M1.9 21.9v-1.4a8 7 0 0 1 13.5-5.1" />
      <g stroke="#945009">
        <circle cx="20.9" cy="11.8" r="3.25" fill="#ffd35f" />
        <path fill="#ffd35f" d="M15.3 22.2a5.6 5.15 0 0 1 11.2 0" />
      </g>
    </svg>
  );
}
