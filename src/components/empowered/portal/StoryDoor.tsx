import { useState, type CSSProperties } from "react";
import { BookOpen } from "lucide-react";
import { resolveStoryImage } from "@/services/storyImages";
import { storyAction, type ContinueInfo } from "@/services/continueStory";
import { Frame, Book, Plaque } from "./PortalArt";
import { StoryAction } from "../StoryAction";

// Keep the main characters visible inside the narrow arched window.
const focalPoint: Record<string, number> = {
  "dan-and-the-paper-cut": 48,
  "darias-carnival-ticket": 19,
  "dan-joins-the-game": 20,
  "daria-and-the-puzzle-piece": 51,
  "the-kite-in-the-tree": 41,
  "the-sandcastle-and-the-wave": 47,
  "dan-talks-about-recess": 44,
  "daria-asks-for-the-next-step": 41,
  "dans-lunchroom-moment": 55,
  "daria-asks-again": 38,
};
interface DoorProps {
  choice: ContinueInfo;
  offset: number;
  only: boolean;
  fresh: boolean;
  onChoose: () => void;
}
export function StoryDoor({ choice, offset, only, fresh, onChoose }: DoorProps) {
  const { story, status } = choice;
  const cover = resolveStoryImage(story.id, story.slides[0]?.image);
  const [unavailable, setUnavailable] = useState<string>();
  const main = offset === 0;
  const side = Math.abs(offset) === 1;
  const title = story.title.replaceAll("'", "’");
  const classes = [
    "door",
    "turnDoor",
    main ? "mainDoor" : side ? "flank" : "away",
    only && "single",
    title.length > 22 && "longTitle",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={classes}
      style={{ "--pos": offset, "--abs": Math.abs(offset) } as CSSProperties}
      tabIndex={main ? 0 : -1}
      aria-hidden={!main}
      aria-label={title + " · " + storyAction(status)}
      onClick={onChoose}
      disabled={!main && !side}
    >
      <span className="entrance">
        <span className="view">
          {cover && cover !== unavailable ? (
            <img
              data-room-art={main ? "" : undefined}
              fetchPriority={main ? "high" : "low"}
              draggable="false"
              src={cover}
              onError={() => setUnavailable(cover)}
              alt=""
              style={{ objectPosition: (focalPoint[story.id] ?? 50) + "% center" }}
            />
          ) : (
            <BookOpen />
          )}
        </span>
        <Frame active={main} />
        <Book />
        {main && (
          <span className="stardust">
            {Array.from({ length: 12 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: (i % 2 === 0 ? -2 - (i % 4) * 4 : 101 + (i % 5) * 2) + "%",
                  top: 10 + i * 5.5 + "%",
                  animationDelay: (i % 4) * 0.15 + "s",
                }}
              />
            ))}
          </span>
        )}
      </span>
      <span className="name">
        <Plaque active={main} />
        <strong>{title}</strong>
      </span>
      {main && (
        <span className="go goldbtn">
          <StoryAction status={status} />
        </span>
      )}
      {side && fresh && <span className="fresh">New</span>}
    </button>
  );
}
