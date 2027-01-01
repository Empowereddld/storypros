import { useState, type CSSProperties } from "react";
import { BookOpen } from "lucide-react";
import { resolveStoryCover, storyCoverPosition } from "@/services/storyImages";
import { storyAction, type ContinueInfo } from "@/services/continueStory";
import { Frame, Book, Plaque } from "./PortalArt";
import { StoryAction } from "../StoryAction";

interface DoorProps {
  choice: ContinueInfo;
  offset: number;
  only: boolean;
  fresh: boolean;
  onChoose: () => void;
}
export function StoryDoor({ choice, offset, only, fresh, onChoose }: DoorProps) {
  const { story, status } = choice;
  const cover = resolveStoryCover(story);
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
              style={{ objectPosition: storyCoverPosition(story.id) }}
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
