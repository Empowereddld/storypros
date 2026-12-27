import { useEffect, useRef, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  Lightbulb,
  Mic,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import type { StoryData } from "@/types/story";
import { resolveStoryImage } from "@/services/storyImages";
import dan from "@/assets/child-avatar.png";
import daria from "@/assets/daria-pointing.webp";
import type { RetellAudio } from "../useRetellAudio";
import { elements } from "../storyElementTags";
import { checked, parts, label, type Mark } from "./lesson";
import type { Prompt } from "./usePrompt";

function Badge({ index }: { index: number }) {
  const { icon: Icon, color } = elements[parts[index].element];
  return (
    <span
      className="pc-badge"
      style={{ background: color, color: index === 3 || index === 4 ? "#452036" : "white" }}
    >
      <Icon aria-hidden />
    </span>
  );
}

function Scene({ story, index }: { story: StoryData; index: number }) {
  const src = resolveStoryImage(story.id, story.slides[index].image);
  return src ? (
    <img src={src} alt={parts[index].alt} draggable={false} />
  ) : (
    <span>{label(index)}</span>
  );
}

const stateLabels = {
  open: "not checked",
  later: "add later",
  added: "I added it",
  said: "I said it",
  skipped: "skipped",
};
export function Pictures({
  story,
  select,
  index,
  marks,
}: {
  story: StoryData;
  select: (i: number) => void;
  index?: number;
  marks?: Mark[];
}) {
  return (
    <div className="pc-pictures">
      {parts.map((p, i) => {
        const mark = marks?.[i];
        return (
          <button
            type="button"
            key={p.element}
            className="pc-picture"
            data-part={i}
            data-mark={mark}
            aria-label={mark ? label(i) + ", " + stateLabels[mark] : "Hint for " + label(i)}
            aria-current={i === index ? "step" : undefined}
            onClick={() => select(i)}
          >
            <Scene story={story} index={i} />
            <span className="pc-label">
              <Badge index={i} />
              {label(i)}
              {mark ? (
                <span className="pc-mark">
                  {checked(mark) ? <Check /> : mark === "later" ? <Plus /> : null}
                </span>
              ) : (
                <span>{i + 1}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Hint({
  index,
  story,
  back,
  prompt,
  adding = false,
  capturing = false,
  paused = false,
}: {
  index: number;
  story: StoryData;
  back: () => void;
  prompt: Prompt;
  adding?: boolean;
  capturing?: boolean;
  paused?: boolean;
}) {
  const p = parts[index];
  return (
    <>
      <div className="pc-row pc-top">
        {capturing && paused ? (
          <span role="status">Recording paused</span>
        ) : capturing ? (
          <span>Adding a detail</span>
        ) : (
          <button className="pc-link" onClick={back}>
            <ChevronLeft /> All pictures
          </button>
        )}
        <span role="status">
          {paused && !capturing ? "Recording paused" : `${index + 1} of ${parts.length}`}
        </span>
      </div>
      <div className="pc-spread">
        <div className="pc-scene">
          <Scene story={story} index={index} />
        </div>
        <div className="pc-words">
          <div className="pc-tag">
            <Badge index={index} />
            {label(index)}
          </div>
          <div className="pc-prompt">
            {prompt.hear()}
            <h2>{p.hint}</h2>
          </div>
          <div className="pc-starter">
            <div>
              <span>
                <Lightbulb />
                {adding && !paused ? "Say it out loud" : "Try starting with"}
              </span>
              <strong>{p.starter}</strong>
            </div>
            {prompt.hear(p.starter, "starter")}
          </div>
        </div>
      </div>
    </>
  );
}

export function Buddy({
  line,
  prompt,
  girl = false,
}: {
  line: string;
  prompt: Prompt;
  girl?: boolean;
}) {
  return (
    <div className="pc-buddy">
      <img src={girl ? daria : dan} alt="" className={girl ? "pc-daria" : ""} />
      <div className="pc-bubble">
        <div>
          {girl ? "Daria" : "Dan"}
          {prompt.hear()}
        </div>
        <h2>{line}</h2>
      </div>
    </div>
  );
}

export function Playback({
  audio,
  prompt,
  id,
}: {
  audio: RetellAudio;
  prompt: Prompt;
  id?: number;
}) {
  const playing = audio.status === "playing";
  return (
    <button
      className="pc-link pc-play"
      aria-label={!playing && id ? "Listen to this part" : undefined}
      onClick={() => {
        prompt.quiet();
        if (!playing) audio.play(id);
      }}
    >
      {playing ? (
        <>
          <Square fill="currentColor" /> Stop playback
        </>
      ) : (
        <>
          <Play fill="currentColor" />
          {id ? (
            <span>
              Listen<span className="pc-long"> to this part</span>
            </span>
          ) : (
            "Listen to my story"
          )}
        </>
      )}
    </button>
  );
}

export function MicBusy({
  audio,
  prompt,
  onStop,
}: {
  audio: RetellAudio;
  prompt: Prompt;
  onStop?: () => void;
}) {
  if (audio.status === "requesting")
    return (
      <div className="pc-row">
        <span role="status">Waiting for the mic…</span>
        <button className="pc-btn" onClick={audio.cancelRecording}>
          Cancel
        </button>
      </div>
    );
  if (audio.status === "stopping") return <p role="status">Finishing your recording…</p>;
  const paused = audio.status === "paused";
  return (
    <div className="pc-row pc-mic">
      <button
        className={paused ? "pc-btn pc-primary" : "pc-btn"}
        onClick={() => {
          prompt.quiet();
          if (paused) audio.resume();
          else audio.pause();
        }}
      >
        {paused ? (
          <>
            <Mic /> Keep recording
          </>
        ) : (
          <>
            <Pause /> Pause for a hint
          </>
        )}
      </button>
      <button
        className="pc-btn pc-stop"
        onClick={() => {
          prompt.quiet();
          audio.stop();
          onStop?.();
        }}
      >
        <Square fill="currentColor" />
        Stop recording
      </button>
    </div>
  );
}

export function Record({ audio, prompt, id }: { audio: RetellAudio; prompt: Prompt; id: number }) {
  if (!audio.supported) return null;
  const exists = audio.clips.includes(id);
  return (
    <button
      className={id || exists ? "pc-link" : "pc-btn"}
      onClick={() => {
        prompt.quiet();
        void audio.start(id);
      }}
    >
      <Mic />
      {exists ? (
        "Record again"
      ) : id ? (
        "Record this part"
      ) : (
        <span>
          Record<small>Optional</small>
        </span>
      )}
    </button>
  );
}

export function Delete({ onDelete }: { onDelete: () => void }) {
  return (
    <button className="pc-link" onClick={onDelete}>
      <Trash2 /> Delete
    </button>
  );
}

export function Body({ view, children }: { view: string; children: ReactNode }) {
  const body = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    el.scrollTop = 0;
    const heading = el.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [view]);
  return (
    <section className="pc-body" data-view={view} ref={body}>
      {children}
    </section>
  );
}
