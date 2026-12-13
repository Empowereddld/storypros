import { useEffect, useState, type CSSProperties } from "react";
import { Check, MapPin } from "lucide-react";
import { useStill } from "@/lib/motion";
import type { Checkpoint } from "./AdventureMapScreen";
import { StoryArt } from "./StoryArt";

// Locations on the 900 x 660 park illustration. Routing and access come from the map.
const places: Record<string, [number, number]> = {
  "dan-and-the-paper-cut": [105, 506],
  "darias-carnival-ticket": [167, 286],
  "dan-joins-the-game": [324, 407],
  "daria-and-the-puzzle-piece": [415, 265],
  "dan-and-darias-treasure-hunt": [588, 365],
  "the-kite-in-the-tree": [355, 153],
  "the-sandcastle-and-the-wave": [644, 491],
  "dan-talks-about-recess": [238, 538],
  "daria-asks-for-the-next-step": [619, 238],
  "dans-lunchroom-moment": [760, 314],
  "daria-asks-again": [813, 149],
};
const previous = new Map<string, number>();
export function StoryPark({
  stops,
  selected,
  child,
  done,
  open,
  preview,
}: {
  stops: Checkpoint[];
  selected?: string;
  child: string;
  done: number;
  open: (id: string) => void;
  preview: (id: string) => void;
}) {
  const still = useStill();
  const [earned] = useState(() => done > (previous.get(child) ?? done));
  useEffect(() => {
    previous.set(child, done);
  }, [child, done]);
  const points = stops.map((s) => places[s.storyId] ?? [450, 330]);
  const path = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = points[i - 1];
    return `Q${(a + x) / 2 + (y - b) * 0.29} ${(b + y) / 2 - (x - a) * 0.29} ${x} ${y}`;
  });
  return (
    <div className="park-page">
      <div className="park">
        <svg viewBox="0 0 900 660" aria-hidden="true" className="park-path">
          <g fill="none" strokeLinecap="round">
            <path
              d={path.join(" ")}
              stroke="#ab7947"
              opacity=".22"
              strokeWidth="29"
              transform="translate(0 5)"
            />
            <path d={path.join(" ")} stroke="#fff5d1" strokeWidth="29" />
            <path d={path.join(" ")} stroke="#ac7967" strokeWidth="5" strokeDasharray="8 14" />
            {points.length > 1 && stops[0]?.state === "completed" && (
              <path
                className={earned && !still ? "earned-trail" : undefined}
                pathLength="1"
                d={path.slice(0, 2).join(" ")}
                stroke="#6229a0"
                strokeWidth="8"
              />
            )}
          </g>
        </svg>
        {stops.map((s, i) => (
          <button
            key={s.storyId}
            type="button"
            className="park-stop"
            aria-label={`Open ${s.title}`}
            aria-describedby={s.state !== "completed" ? `map-position-${s.storyId}` : undefined}
            data-status={s.state}
            data-preview={selected === s.storyId}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") preview(s.storyId);
            }}
            onFocus={() => preview(s.storyId)}
            onClick={() => open(s.storyId)}
            style={{ left: points[i][0] / 9 + "%", top: points[i][1] / 6.6 + "%" } as CSSProperties}
          >
            {s.state === "completed" ? (
              <Check aria-hidden />
            ) : (
              <span id={`map-position-${s.storyId}`} aria-hidden="true">
                {s.storyNum}
              </span>
            )}
            {s.state === "current" && (
              <svg className="park-plane" viewBox="0 0 68 60" aria-hidden="true">
                <path
                  d="M3 19L64 3 31 56 24 32Z"
                  fill="#ffcc32"
                  stroke="#fff"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <path d="M3 19L64 3 24 32Z" fill="#ffe475" />
                <path d="M24 32L64 3 33 37 31 56Z" fill="#c87521" />
                <path
                  d="M33 37L64 3 50 53Z"
                  fill="#ffb71d"
                  stroke="#fff"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        ))}
      </div>
      {stops
        .filter((s) => s.storyId === selected)
        .map((s) => (
          <button key={s.storyId} className="park-preview" onClick={() => open(s.storyId)}>
            {s.cover && <StoryArt src={s.cover} />}
            <MapPin aria-hidden />
            <span>{s.title}</span>
          </button>
        ))}
    </div>
  );
}
