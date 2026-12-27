import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Image as Pictures,
  Paintbrush,
  Play,
  RotateCcw,
  Sparkle,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import artist from "@/assets/brain-breaks/break-daria-paint.webp";
import point from "@/assets/daria-pointing.webp";
import wave from "@/assets/daria-waving.webp";
import cheer from "@/assets/brain-breaks/dance-daria-4.webp";
import { CHOICE_CARDS, DURATIONS } from "../config";
import { PaintArt } from "./PaintArt";
import { paintPictures, type Fills, type PaintColour } from "./paintPictures";
import { ColouringPage, SavePainting, Swatches } from "./ColouringPage";
import { usePaintingVoice } from "./usePaintingVoice";
import "./painting.css";

type Scene = "hello" | "demo" | "choose" | "paint" | "check" | "end";
type Props = {
  onDone: () => void;
  onBack: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  playground?: boolean;
  automatic?: boolean;
  onAutomaticChange?: (on: boolean) => void;
};
type Sketchbook = Record<number, Fills[]>;
const duration = DURATIONS.creative * 1000;
const steps = ["pick", "tap", "turn"] as const;

function PaletteIcon() {
  return (
    <svg className="ic" aria-hidden viewBox="0 0 24 24" fill="#ffda52">
      <path
        d="M13 2a10 10 0 1 0 1.2 19.8q2.7-.8 1.3-3.4c-2.2-3 0-4 1.9-4C25 15 23.7 2.8 13 2Z"
        stroke="#ffda52"
      />
      <circle cx="7" cy="8.4" r="2.1" fill="#f8557f" />
      <circle cx="6" cy="14.4" r="2.1" fill="#ad5be3" />
      <circle cx="12.6" cy="6.4" r="2.1" fill="#30a7ec" />
      <circle cx="17.5" cy="9.3" r="2.1" fill="#35ba8c" />
    </svg>
  );
}

function Sparkles() {
  return (
    <div className="spark" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <Sparkle className="ic" key={i} fill="currentColor" strokeWidth={0} />
      ))}
    </div>
  );
}

function Gallery({
  start,
  onChange,
  drawings,
  onChoose,
  listen,
}: {
  start: number;
  onChange: (start: number) => void;
  drawings: Sketchbook;
  onChoose: (i: number) => void;
  listen: ReactNode;
}) {
  const page = start % 8;
  const style = Math.floor(start / 8);
  return (
    <div className="gallery">
      <div className="cue">
        <span className="portrait">
          <img src={wave} alt="" />
        </span>
        <h2>What would you like to paint?</h2>
        {listen}
      </div>
      <div className="modes" role="group" aria-label="Picture style">
        {["Big Shapes", "More Details"].map((name, i) => (
          <button
            className="styleBtn"
            key={name}
            aria-pressed={style === i}
            onClick={() => onChange(page + i * 8)}
          >
            <svg
              viewBox="0 0 24 24"
              className="ic"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden
            >
              <path
                d="M12 21C9 18 2 14 2 8.3c0-5.5 6.6-7 10-2.3c3.4-4.7 10-3.2 10 2.3C22 14 15 18 12 21Z"
                fill="#ffd764"
              />
              {i === 1 && <path d="M12 6v15M2.5 10Q9 9.2 12 14Q16 9.2 21.5 10" />}
            </svg>
            {name}
          </button>
        ))}
      </div>
      <div className="tiles" aria-live="polite">
        {paintPictures.slice(start, start + 4).map((p, i) => (
          <button className="tile" key={p.id} onClick={() => onChoose(start + i)}>
            <span>
              <PaintArt index={start + i} sample fills={drawings[start + i]?.at(-1)} />
            </span>
            <b>{p.name}</b>
          </button>
        ))}
      </div>
      <button
        className="btn outline nextPics"
        onClick={() => onChange(page ? start - 4 : start + 4)}
      >
        {page ? (
          <>
            <ChevronLeft className="ic" aria-hidden />
            First pictures
          </>
        ) : (
          <>
            <Pictures className="ic" aria-hidden />
            More pictures
            <ArrowRight className="ic" aria-hidden />
          </>
        )}
      </button>
    </div>
  );
}

// Measure the actual swatch and butterfly, so the hand points to the same
// target after a rotation or layout change.
function Demonstration({
  frame,
  listen,
  onReplay,
  onStart,
}: {
  frame: number;
  listen: ReactNode;
  onReplay: () => void;
  onStart: () => void;
}) {
  const beat = Math.floor(frame / 2);
  const hand = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const pointer = hand.current;
    const root = pointer?.closest(".daria-paint");
    const dot = root?.querySelector(".dot");
    const svg = root?.querySelector<SVGSVGElement>(".paper > svg");
    if (!root || !pointer || !svg || !dot || beat === 2) return;
    const place = () => {
      const r = root.getBoundingClientRect(),
        b = dot.getBoundingClientRect(),
        matrix = svg.getScreenCTM();
      const target =
        beat === 1 && matrix
          ? new DOMPoint(160, 132).matrixTransform(matrix)
          : new DOMPoint(b.x + b.width / 2, b.y + b.height / 2);
      pointer.style.left = target.x - r.x + "px";
      pointer.style.top = target.y - r.y + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    observer.observe(svg);
    observer.observe(dot);
    return () => observer.disconnect();
  }, [beat]);
  return (
    <div className="lesson" data-beat={beat}>
      <div className="coach">
        <img src={beat === 2 ? wave : point} alt="" className="pointerGirl" />
        <div className="guide">
          <div className="cue">
            <span className="portrait">
              <img src={point} alt="" />
            </span>
            <h2 aria-live="polite">
              {["Pick a colour.", "Tap the picture.", "Now it’s your turn!"][beat]}
            </h2>
            {listen}
          </div>
          <div className="twoSteps" aria-hidden>
            <span>1</span>
            <i />
            <span>2</span>
          </div>
        </div>
      </div>
      <div className="demoBoard">
        <div className="paper">
          <PaintArt index={0} fills={frame >= 3 ? { leftWing: "purple" } : {}} />
        </div>
        <Swatches selected={frame >= 1 ? "purple" : undefined} />
      </div>
      <div className="stack demoButtons">
        <button className="btn main" onClick={onStart}>
          Let’s paint! <ArrowRight className="ic" aria-hidden />
        </button>
        <button className="btn text" onClick={onReplay}>
          <RotateCcw className="ic" aria-hidden />
          Show me again
        </button>
      </div>
      <div ref={hand} id="hand" aria-hidden>
        <div className="target" />
        <svg viewBox="0 0 70 82">
          <path
            d="M14 43V11C14 1 26 0 27 11L28 30C29 23 38 23 41 29C44 24 52 27 53 33C59 29 66 34 65 41L64 52Q63 64 56 70L56 76L26 75L26 69Q22 65 15 61L3 47C0 39 8 35 14 43Z"
            stroke="#472476"
            fill="#fff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

export function Painting({
  onDone,
  onBack,
  automatic,
  onAutomaticChange,
  ttsSpeed = "normal",
  playground = false,
}: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const [scene, setScene] = useState<Scene>("hello");
  const [frame, setFrame] = useState(0);
  const [demoRun, setDemoRun] = useState(0);
  const [start, setStart] = useState(0);
  const [index, setIndex] = useState(0);
  const [colour, setColour] = useState<PaintColour>("purple");
  const [drawings, setDrawings] = useState<Sketchbook>({});
  const history = drawings[index] ?? [];
  const fills = history.at(-1) ?? {};
  const remaining = useRef(duration);
  const stage = useRef<HTMLDivElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const voice = usePaintingVoice(
    scene === "demo" ? steps[Math.floor(frame / 2)] : scene,
    enabled,
    ttsSpeed,
  );
  const { visible, rate } = voice;

  useEffect(() => {
    stage.current?.scrollTo(0, 0);
    stage.current?.focus({ preventScroll: true });
  }, [scene]);

  useEffect(() => {
    if (scene !== "demo" || !visible || frame >= 4) return;
    const timer = setTimeout(() => setFrame(frame + 1), [1040, 1740, 1290, 1060][frame] / rate);
    return () => clearTimeout(timer);
  }, [scene, frame, rate, visible, demoRun]);

  // Only visible painting time counts. The gallery pauses the interval and
  // the child can opt into another full interval each time we check in.
  useEffect(() => {
    if (scene === "hello") remaining.current = duration;
    if (scene !== "paint" || !visible) return;
    const entered = performance.now();
    const timer = setTimeout(() => setScene("check"), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - entered));
    };
  }, [scene, visible]);

  function resume() {
    remaining.current = duration;
    setScene("paint");
  }

  function restart() {
    setStart(0);
    setIndex(0);
    setColour("purple");
    setDrawings({});
    setScene("hello");
  }
  function showGallery() {
    setStart(index - (index % 4));
    setScene("choose");
  }
  function back() {
    switch (scene) {
      case "hello":
        onBack();
        break;
      case "check":
      case "end":
        resume();
        break;
      case "paint":
        showGallery();
        break;
      default:
        setScene("hello");
    }
  }
  const listen = (
    <button
      className={"speak" + (voice.playing ? " on" : "")}
      aria-label={voice.playing ? "Stop voice" : "Listen to Daria"}
      onClick={voice.replay}
    >
      {voice.playing ? (
        <Square className="ic" fill="currentColor" aria-hidden />
      ) : (
        <Volume2 className="ic" aria-hidden />
      )}
    </button>
  );
  const backName =
    scene === "hello"
      ? playground
        ? "All games"
        : "Back to break choices"
      : scene === "paint"
        ? "Back to pictures"
        : scene === "check" || scene === "end"
          ? "Back to painting"
          : "Back to Daria";
  return (
    <section
      className="daria-paint"
      data-scene={scene}
      data-reduce-motion={reduce || undefined}
      aria-label={CHOICE_CARDS.paint.label}
    >
      <audio ref={voice.player} preload="none" onEnded={voice.stop} onError={voice.stop} />
      <header className="paint-bar">
        <button aria-label={backName} onClick={back}>
          <ChevronLeft className="ic" aria-hidden />
        </button>
        <h1>
          <PaletteIcon />
          {CHOICE_CARDS.paint.label}
        </h1>
        <div className="paint-options">
          {playground && scene !== "hello" && (
            <button className="restart" aria-label="Restart" onClick={restart}>
              <RotateCcw className="ic" aria-hidden />
            </button>
          )}
          <button
            className="volumeSwitch"
            aria-label="Automatic voice prompts"
            aria-pressed={enabled}
            onClick={() => (onAutomaticChange ?? setLocalSound)(!enabled)}
          >
            {enabled ? (
              <Volume2 className="ic" aria-hidden />
            ) : (
              <VolumeX className="ic" aria-hidden />
            )}
          </button>
        </div>
      </header>
      <div className="paint-stage" ref={stage} tabIndex={-1}>
        {scene === "hello" && (
          <div className="panel welcome">
            <div className="hero">
              <img src={artist} alt="Daria painting a flower at her easel" />
              <Sparkles />
            </div>
            <div className="greet">
              <div className="bubble">
                <h2>
                  Let’s paint
                  <br />
                  together!
                </h2>
                {listen}
              </div>
              <div className="stack">
                <button
                  className="btn main"
                  onClick={() => {
                    setFrame(0);
                    setScene("demo");
                  }}
                >
                  <Play className="ic" fill="currentColor" aria-hidden />
                  Watch Daria
                </button>
                <button className="btn text" onClick={() => setScene("choose")}>
                  Let’s paint! <ArrowRight className="ic" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        )}
        {scene === "demo" && (
          <Demonstration
            frame={frame}
            listen={listen}
            onStart={() => setScene("choose")}
            onReplay={() => {
              setDemoRun((run) => run + 1);
              if (frame < 2 && enabled) voice.play("pick");
              setFrame(0);
            }}
          />
        )}
        {scene === "choose" && (
          <Gallery
            start={start}
            onChange={setStart}
            drawings={drawings}
            onChoose={(i) => {
              setIndex(i);
              setScene("paint");
            }}
            listen={listen}
          />
        )}
        {scene === "paint" && (
          <ColouringPage
            index={index}
            fills={fills}
            selected={colour}
            listen={listen}
            onPick={(c) => {
              setColour(c);
              if (enabled) voice.play(c);
            }}
            onFill={(part) =>
              setDrawings((book) => {
                const previous = book[index] ?? [];
                return { ...book, [index]: [...previous, { ...previous.at(-1), [part]: colour }] };
              })
            }
            onUndo={() => setDrawings((book) => ({ ...book, [index]: book[index].slice(0, -1) }))}
            onGallery={showGallery}
            onFinish={() => setScene("end")}
          />
        )}
        {scene === "check" && (
          <div className="checkin panel">
            <div className="reviewPic">
              <img src={wave} alt="" className="checkDaria" />
              <div className="paper">
                <PaintArt index={index} fills={fills} />
              </div>
            </div>
            <div className="question">
              <div className="checkTitle">
                <span>Let’s check in.</span>
                {listen}
              </div>
              <h2>Want to keep painting?</h2>
              <div className="stack">
                <button className="btn main" onClick={resume}>
                  <Paintbrush className="ic" aria-hidden />
                  Keep painting
                </button>
                <button className="btn outline" onClick={() => setScene("end")}>
                  I’m done
                </button>
              </div>
            </div>
          </div>
        )}
        {scene === "end" && (
          <div className="final">
            <div className="cheers">
              <h2>Look what you made!</h2>
              <p>Every picture is different, and this one is yours!</p>
              {listen}
            </div>
            <div className="showcase">
              <div className="easel">
                <span className="feet" />
                <div className="paper" ref={artwork}>
                  <PaintArt index={index} fills={fills} />
                </div>
                <span className="ledge" />
              </div>
              <img src={cheer} alt="Daria celebrating your painting" className="proud" />
              <Sparkles />
            </div>
            <div className="lastTools">
              <button className="btn text" onClick={resume}>
                <Paintbrush className="ic" aria-hidden />
                Keep painting
              </button>
              <SavePainting index={index} artwork={artwork} />
              <button className="btn main" onClick={onDone}>
                I’m finished <ArrowRight className="ic" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
