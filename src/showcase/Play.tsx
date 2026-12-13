import { useState, type PointerEvent } from "react";
import { CircleCheck, RotateCcw } from "lucide-react";
import type { Point } from "./model";

// The park has no timers or penalties. A tap, key or drag works at any pace.
export function Play({
  id,
  again,
  hit,
  aim,
}: {
  id: string;
  again: () => void;
  hit: () => void;
  aim: (v: Point) => void;
}) {
  const [pops, pop] = useState<number[]>([]);
  const [goals, goal] = useState(0);
  const [point, move] = useState<Point | null>(null);
  const spots = [
    [17, 31],
    [35, 19],
    [55, 34],
    [80, 24],
    [68, 63],
    [88, 73],
  ];
  function fly(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const v = {
      x: Math.max(75, Math.min(884, ((e.clientX - r.left) / r.width) * 960)),
      y: Math.max(63, Math.min(325, ((e.clientY - r.top) / r.height) * 540)),
    };
    move(v);
    aim(v);
  }
  if (id === "Bubbles")
    return (
      <>
        {spots.map(([x, y], i) => (
          <button
            key={i}
            className={"sv-bubble " + (pops.includes(i) ? "popped" : "")}
            aria-label={"Pop bubble " + (i + 1)}
            disabled={pops.includes(i)}
            onClick={() => {
              pop((a) => [...a, i]);
              hit();
            }}
            style={{ left: x + "%", top: y + "%", animationDelay: -0.7 * i + "s" }}
          >
            {pops.includes(i) && <CircleCheck />}
          </button>
        ))}
        {pops.length === 6 && (
          <button className="sv-play-again" onClick={again}>
            <RotateCcw />
            All six! Play again
          </button>
        )}
      </>
    );
  if (id === "Kick")
    return (
      <button
        className="sv-goal"
        onClick={() => {
          goal((v) => v + 1);
          hit();
        }}
      >
        <span>{goals === 0 ? "Tap to shoot" : goals === 1 ? "1 goal" : goals + " goals"}</span>
      </button>
    );
  if (id === "Kite")
    return (
      <div
        className="sv-kite-pad"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fly(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) fly(e);
        }}
      >
        <button
          className="sv-kite-cue"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            const next = { x: point?.x === 775 ? 231 : 775, y: point?.x === 775 ? 145 : 105 };
            move(next);
            aim(next);
          }}
        >
          Drag the kite
        </button>
      </div>
    );
  return null;
}
