import { useEffect, useRef, useState } from "react";
import { Check, Square, Volume2, Wind } from "lucide-react";
import { resolveStoryImage } from "@/services/storyImages";
import { ObjectArt, type ObjectName } from "./ObjectArt";
import type { Art, Round } from "./lesson";
import type { useListen } from "../ListenButton";

type Voice = ReturnType<typeof useListen>;
const expressions = { angry: "0 0", tired: "100% 0", excited: "0 100%", crying: "100% 100%" };
const artUrl = (name: string) => resolveStoryImage("dan-and-the-paper-cut", name);

export function Picture({ art }: { art: Art }) {
  if (art === "feelings")
    return (
      <span className="sw-faces">
        <Picture art="angry" />
        <Picture art="vocab-calm.webp" />
        <Picture art="excited" />
      </span>
    );
  if (art in expressions)
    return (
      <span
        className="sw-portrait"
        style={{
          backgroundImage: `url("${artUrl("vocab-feelings.webp")}")`,
          backgroundPosition: expressions[art as keyof typeof expressions],
        }}
      />
    );
  if (art.endsWith(".webp")) return <img src={artUrl(art) ?? undefined} alt="" draggable={false} />;
  return <ObjectArt name={art as ObjectName} />;
}

export function WordTrail({
  rounds,
  active,
  done,
}: {
  rounds: Round[];
  active: number;
  done: number;
}) {
  return (
    <ol className="sw-trail" aria-label="Story Words">
      {rounds.map((word, i) => (
        <li
          key={word.word}
          aria-current={active === i ? "step" : undefined}
          data-complete={i < done || undefined}
        >
          <span className="sr-only">
            {word.name}
            {i < done ? ", complete" : ""}
          </span>
          <Picture art={word.art} />
          {i < done && <Check aria-hidden strokeWidth={4} />}
        </li>
      ))}
    </ol>
  );
}

export function Sound({ voice, text, label }: { voice: Voice; text: string; label?: string }) {
  const playing = voice.isPlaying(text);
  return (
    <button
      type="button"
      className="sw-listen"
      aria-label={label ?? "Hear " + text}
      aria-pressed={playing}
      onClick={() => void voice.toggle(text)}
    >
      {playing ? <Square aria-hidden fill="currentColor" /> : <Volume2 aria-hidden />}
    </button>
  );
}

export function SpeakingPicture({ art, text, voice }: { art: Art; text: string; voice: Voice }) {
  return (
    <button
      type="button"
      className="sw-picture"
      onClick={() => void voice.toggle(text)}
      aria-label={`Hear “${text}”`}
      aria-pressed={voice.isPlaying(text)}
    >
      <Picture art={art} />
      <span className="sw-playmark">
        {voice.isPlaying(text) ? (
          <Square aria-hidden fill="currentColor" />
        ) : (
          <Volume2 aria-hidden />
        )}
      </span>
    </button>
  );
}

// Separate hit areas let children explore the real parts without submitting a quiz answer.
export function BandageParts({ voice }: { voice: Voice }) {
  const [part, setPart] = useState(-1);
  const labels = ["Sticky side", "Soft pad", "Sticky side"];
  return (
    <div className="sw-parts">
      <p aria-live="polite">{labels[part] ?? "Tap a part"}</p>
      <div>
        <Picture art="vocab-bandage.webp" />
        {labels.map((label, i) => (
          <button
            key={i}
            type="button"
            aria-label={i === 1 ? label : (i === 0 ? "Left" : "Right") + " sticky side"}
            aria-pressed={part === i}
            onClick={() => {
              setPart(i);
              void voice.toggle(label, "part-" + i);
            }}
          >
            <span>
              <Volume2 aria-hidden />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const breath = [
  { art: "slide-03.webp", line: "Dan felt scared." },
  { art: "slide-04.webp", line: "Breathe in with Dan." },
  { art: "vocab-calm.webp", line: "Breathe out slowly." },
  { art: "vocab-calm.webp", line: "Now Dan feels calm." },
] as const;
export function CalmMoment({ voice, sound }: { voice: Voice; sound: boolean }) {
  const [frame, setFrame] = useState(0);
  const playing = frame === 1 || frame === 2;
  const current = breath[frame];
  // Updating the play/stop icon must not restart a timed breathing cue.
  const cue = useRef(voice.toggle);
  useEffect(() => {
    cue.current = voice.toggle;
  }, [voice.toggle]);
  useEffect(() => {
    if (frame > 0 && sound && !document.hidden) void cue.current(current.line);
    if (!playing) return;
    function pause() {
      if (document.hidden) setFrame(0);
    }
    document.addEventListener("visibilitychange", pause);
    const timer = setTimeout(() => setFrame(frame + 1), frame === 1 ? 3500 : 4500);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playing, frame, current.line, sound]);
  return (
    <div className="sw-breath" data-stage={frame}>
      <SpeakingPicture art={current.art} text={current.line} voice={voice} />
      <p role="status">{current.line}</p>
      <button
        type="button"
        className="sw-soft"
        onClick={() => {
          voice.cancel();
          setFrame(playing ? 0 : 1);
        }}
      >
        {playing ? <Square aria-hidden /> : <Wind aria-hidden />}
        {playing ? "Stop" : "Breathe with Dan"}
      </button>
    </div>
  );
}
