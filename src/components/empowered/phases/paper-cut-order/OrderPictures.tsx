import {
  Check,
  CircleCheck,
  Heart,
  Hand,
  MapPin,
  Pause,
  Play,
  ChevronLeft,
  Square,
  TriangleAlert,
  UserRound,
  Volume2,
} from "lucide-react";
import type { StoryElement, StorySlide } from "@/types/story";
import type { Prompt, useOrderAudio } from "./useOrderAudio";
import { cn } from "@/lib/utils";

type Voice = ReturnType<typeof useOrderAudio>;
export type Picture = StorySlide & { src: string | undefined };
export type Choice = 4 | 5;

const elements = {
  character: { name: "Character", icon: UserRound, color: "#1765af" },
  place: { name: "Place", icon: MapPin, color: "#207447" },
  problem: { name: "Problem", icon: TriangleAlert, color: "#b33c27" },
  emotion: { name: "Feeling", icon: Heart, color: "#f1a4d7" },
  action: { name: "Action", icon: Hand, color: "#ffc834" },
  result: { name: "Result", icon: CircleCheck, color: "#007666" },
};
const choices = {
  4: { caption: "Dan felt scared and took a deep breath.", prompt: "breath" },
  5: { caption: "Dan asked for a bandage.", prompt: "aid" },
} as const;

function Label({ element }: { element: StoryElement }) {
  const { name, icon: Icon, color } = elements[element];
  return (
    <span
      className="ps-label"
      style={{
        backgroundColor: color,
        color: element === "emotion" || element === "action" ? "#301d4c" : "white",
      }}
    >
      <Icon aria-hidden />
      {name}
    </span>
  );
}

export function VoiceButton({
  audio,
  prompt,
  label,
  className,
}: {
  audio: Voice;
  prompt: Prompt;
  label: string;
  className?: string;
}) {
  const speaking = audio.active === prompt && !audio.paused;
  return (
    <button
      type="button"
      className={cn("ps-round", className)}
      data-speaking={speaking || undefined}
      onClick={() => audio.prompt(prompt)}
      aria-label={speaking ? "Stop speaking" : label}
    >
      {speaking ? <Square aria-hidden size={16} /> : <Volume2 aria-hidden />}
    </button>
  );
}

export function StoryStrip({
  board,
  audio,
  win,
  replaying,
}: {
  board: (Picture | null)[];
  audio: Voice;
  win: boolean;
  replaying: boolean;
}) {
  return (
    <ol className="ps-strip" aria-label="Six pictures in story order">
      {board.map((picture, i) => {
        const position = i + 1;
        if (!picture) {
          return (
            <li key={position}>
              <span
                className={cn("ps-boardcell ps-missing", position === 4 && "ps-current")}
                role="img"
                aria-label={`Picture ${position}. Missing.`}
              >
                <span className="ps-n">{position}</span>
              </span>
            </li>
          );
        }
        const filled = !win && !replaying && (position === 4 || position === 5);
        const current = replaying
          ? picture.position === audio.page.position
          : audio.highlight === picture.story_element;
        const element = win ? elements[picture.story_element].name + ". " : "";
        function listen(slide: Picture) {
          if (replaying) {
            audio.play(
              "story",
              board.slice(i).filter((entry) => entry !== null),
            );
          } else {
            audio.play(`picture-${position}`, win ? [slide.story_element, slide] : [slide]);
          }
        }
        return (
          <li key={position}>
            <button
              type="button"
              className={cn(
                "ps-boardcell",
                filled && "ps-filled",
                current && "ps-now",
                win && "ps-labelled",
              )}
              data-index={picture.story_element}
              aria-current={current && replaying ? "step" : undefined}
              aria-label={`Picture ${position}. ${element}${picture.text} ${replaying ? "Play from here." : "Listen."}`}
              onClick={() => listen(picture)}
            >
              <span className="ps-boardpic">
                <img alt="" src={picture.src} />
              </span>
              {!filled && !win && !replaying && (
                <span className="ps-tick">
                  <Check aria-hidden strokeWidth={3} />
                </span>
              )}
              {win && <Label element={picture.story_element} />}
              <span className="ps-n">{position}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Choices({
  pictures,
  audio,
  first,
  review,
  showModel,
  onChoose,
}: {
  pictures: Picture[];
  audio: Voice;
  first: Choice | null;
  review: boolean;
  showModel: boolean;
  onChoose: (choice: Choice) => void;
}) {
  const order: Choice[] = first === 4 && (review || showModel) ? [4, 5] : [5, 4];
  return (
    <div className="ps-choices">
      {order.map((position) => {
        const picture = pictures[position - 1];
        const { caption, prompt } = choices[position];
        const chosen = position === first;
        const rank = chosen ? "First" : "Then";
        return (
          <div
            key={position}
            className="ps-option"
            data-key={picture.story_element}
            data-first={(!review && chosen) || undefined}
            data-emphasis={(showModel && audio.highlight === picture.story_element) || undefined}
          >
            <button
              type="button"
              className="ps-pick"
              aria-pressed={review ? undefined : chosen}
              disabled={review}
              onClick={() => onChoose(position)}
            >
              <span className="ps-photo">
                <img src={picture.src} alt="" />
                {(chosen || review || showModel) && <span className="ps-rank">{rank}</span>}
              </span>
              <span className="ps-caption">{caption}</span>
            </button>
            <VoiceButton
              audio={audio}
              prompt={prompt}
              label={`Hear ${caption}`}
              className="ps-clip"
            />
          </div>
        );
      })}
    </div>
  );
}

export function StoryReplay({
  pictures,
  audio,
  onBack,
}: {
  pictures: Picture[];
  audio: Voice;
  onBack: () => void;
}) {
  const picture = pictures[audio.page.position - 1];
  const playing = audio.active === "story" && !audio.paused;
  return (
    <div className="ps-story ps-panel">
      <div className="ps-scene">
        <img src={picture.src} alt="" />
        <Label element={picture.story_element} />
      </div>
      <p className="ps-line" aria-live="polite" aria-atomic="true">
        {picture.text}
      </p>
      <div className="ps-actions">
        <button type="button" className="ps-secondary" onClick={onBack}>
          <ChevronLeft aria-hidden /> Back
        </button>
        <button type="button" className="ps-primary" onClick={audio.toggleReplay}>
          {playing ? (
            <Pause aria-hidden fill="currentColor" />
          ) : (
            <Play aria-hidden fill="currentColor" />
          )}
          {playing ? "Pause" : audio.ended ? "Hear again" : audio.paused ? "Resume" : "Play"}
        </button>
      </div>
    </div>
  );
}
