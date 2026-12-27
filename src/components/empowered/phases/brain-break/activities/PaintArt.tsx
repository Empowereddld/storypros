import type { KeyboardEvent } from "react";
import { paintPictures, palette, outline, type Fills } from "./paintPictures";

interface PaintArtProps {
  index: number;
  fills?: Fills;
  sample?: boolean;
  onFill?: (part: string) => void;
}

function describe(key: string) {
  return key.replace(/([A-Z]|\d+)/g, " $1").toLowerCase();
}

export function PaintArt({ index, fills = {}, sample = false, onFill }: PaintArtProps) {
  const picture = paintPictures[index];
  // Keep partially painted pictures visible when returning to the gallery.
  const showExample = sample && !Object.keys(fills).length;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 340"
      stroke={outline}
      strokeWidth={picture.strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      role={onFill ? "group" : undefined}
      aria-label={onFill ? picture.name : undefined}
      aria-hidden={!onFill}
    >
      {picture.layers.map((layer, i) => {
        if (layer.kind === "line") {
          const { d, transform, strokeWidth, strokeDasharray } = layer;
          return (
            <path
              key={i}
              d={d}
              transform={transform}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              fill="none"
              pointerEvents="none"
            />
          );
        }
        if (layer.kind === "dot") {
          const { cx, cy, r, fill, transform } = layer;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill={fill}
              transform={transform}
              stroke="none"
              pointerEvents="none"
            />
          );
        }
        const { key, hue, geometry, transform } = layer;
        const colour = showExample ? hue : fills[key];
        const controls = onFill
          ? {
              tabIndex: 0,
              role: "button" as const,
              "aria-label": `${describe(key)}, ${colour || "unpainted"}`,
              onClick: () => onFill(key),
              onKeyDown: (event: KeyboardEvent<SVGElement>) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  if (!event.repeat) onFill(key);
                }
              },
            }
          : {};
        const attrs = { "data-part": key, transform, fill: palette[colour] || "#fff", ...controls };
        return "d" in geometry ? (
          <path key={key} {...geometry} {...attrs} />
        ) : (
          <ellipse key={key} {...geometry} {...attrs} />
        );
      })}
    </svg>
  );
}
