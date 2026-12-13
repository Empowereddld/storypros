import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { Stage } from "./Stage";
import { Picture, Stars } from "./Reader";
import { getStoriesByLevel } from "../services/stories";
import type { Save, Place } from "./model";

const stops: [Place, string, string][] = [
  ["village", "Wave", "Meet your character"],
  ["avatar", "Dance", "Choose a look"],
  ["shop", "Cheer", "Try on a jacket and crown"],
  ["stories", "", "Read with Dan"],
  ["moves", "Jumping jacks", "Take a movement break"],
  ["park", "Plane", "Unlock a looping plane"],
  ["park", "Kite", "Fly a kite"],
  ["pets", "Trick", "Adopt a companion"],
  ["room", "Read", "Make a room your own"],
  ["garden", "Water", "Grow a garden together"],
  ["club", "Dance", "Dance with the group"],
];
export function Tour({
  s,
  calm,
  visit,
}: {
  s: Save;
  calm: boolean;
  visit: (p: Place, action: string) => void;
}) {
  const [index, show] = useState(0),
    [running, run] = useState(!calm),
    [replay, restart] = useState(0);
  const [place, id, caption] = stops[index];
  const last = index === stops.length - 1;
  useEffect(() => {
    if (!running) return;
    const alarm = setTimeout(() => {
      if (last) run(false);
      else show(index + 1);
    }, 3600);
    return () => clearTimeout(alarm);
  }, [index, running, replay, last]);
  const look: Save = {
    ...s,
    style: index === 1 ? 5 : s.style,
    hair: index === 1 ? 2 : s.hair,
    pet: index >= 7 ? 5 : s.pet,
    garden: 4,
    stars: { 0: 3, 5: 3 },
    decor: { ...s.decor, Trophy: { x: 262, y: 444 }, Lamp: { x: 865, y: 420 } },
    equipped: {
      ...s.equipped,
      Tops: index > 1 ? "plum" : "white",
      Hats: index === 2 ? "crown" : "none",
      Shoes: index > 1 ? "ice" : "black",
    },
  };
  return (
    <div className="sv-reel">
      <div className="sv-meta">
        <h3>{caption}</h3>
        <strong>
          {index + 1} / {stops.length}
        </strong>
      </div>
      <div className="sv-movie" inert key={index + "-" + replay}>
        {place === "stories" ? (
          <div className="sv-reel-page">
            <Picture book={0} />
            <b>{getStoriesByLevel(1)[0].slides[0].text}</b>
          </div>
        ) : (
          <Stage
            place={place}
            s={look}
            cue={{ id, seq: index }}
            go={() => {}}
            play={() => {}}
            group
            calm={calm}
          />
        )}
        {index === 5 && (
          <div className="sv-tour-earned">
            <Stars n={3} />
            +50 coins
          </div>
        )}
      </div>
      <div className="sv-frames">
        {stops.map(([, , label], i) => (
          <button
            aria-label={label}
            key={label}
            aria-pressed={index === i}
            onClick={() => {
              show(i);
              restart((n) => n + 1);
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="sv-controls">
        <button
          onClick={() => {
            if (last && !running) {
              show(0);
              run(true);
            } else run(!running);
          }}
        >
          {running ? <Pause /> : last ? <RotateCcw /> : <Play />}
          {running ? "Hold scene" : last ? "Start over" : "Play tour"}
        </button>
        <button className="primary" onClick={() => visit(place, id)}>
          Try this scene
        </button>
      </div>
      <p>Sample outfits, rewards and neighbours only. Watching leaves your demo save unchanged.</p>
    </div>
  );
}
