import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import { speedToRate } from "@/services/tts";
import { ListenButton, useListen } from "../../ListenButton";
import { ActivityHeader } from "../ActivityHeader";
import { COPY } from "../config";
import { MingBreath, MingSteps, MingWelcome } from "./MingGuidance";
import { FrogPond } from "./FrogPond";
import bend from "@/assets/brain-breaks/move-frog-hop-1.webp";
import leap from "@/assets/brain-breaks/move-frog-hop-2.webp";
import seated from "@/assets/brain-breaks/frog/seated.webp";
import frog from "@/assets/brain-breaks/frog/frog.svg";
import "./frog-hops.css";

const lines = {
  hello: "Let’s hop like frogs! Watch me first.",
  bend: "Bend your knees.",
  up: "Hop up!",
  land: "Land softly.",
  choice: "You can hop, sit and tap your feet, or just watch.",
  how: "How do you want to play?",
  hop: "Hop with me",
  tap: "Sit and tap",
  see: "Just watch",
  space: "Find a little space.",
  sit: "Sit on a sturdy chair.",
  foot: "Tap your feet.",
  watchmove: "Watch me hop.",
  go: "Ready? Let’s go!",
  pace: "Move at your own speed!",
  paused: "Take your time!",
  reset: "Let’s take a rest.",
  together: "Let’s move together!",
  slow: "Let’s slow down. Take a deep breath with me.",
  inhale: "Breathe in.",
  exhale: "Breathe out.",
  relax: "Nice and easy.",
};
type Line = keyof typeof lines;
type Scene = "hello" | "demo" | "choose" | "space" | "move" | "pause" | "breath";
type Mode = "hop" | "tap" | "see";
const choices = { hop: leap, tap: seated, see: frog } as const;
const poses = [
  { image: bend, first: lines.bend },
  { image: leap, first: lines.up, second: lines.land },
];
// Three short rounds with two quiet rests. Preparation never uses play time.
const duration = 30400;
const title = "Frog Hops with Ming";

type Props = {
  onDone: () => void;
  playground?: boolean;
  automatic?: boolean;
  ttsSpeed?: "slow" | "normal" | "fast";
};

export function FrogHops({ onDone, playground, automatic, ttsSpeed = "normal" }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const [scene, setScene] = useState<Scene>("hello");
  const [mode, setMode] = useState<Mode>("hop");
  const [elapsed, setElapsed] = useState(0);
  const [beat, setBeat] = useState(0);
  const [replay, setReplay] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const manual = useRef(false);
  const held = useRef(0);
  const voice = useListen(ttsSpeed);
  const { cancel: stop } = voice;
  const rate = speedToRate(ttsSpeed);
  const activity = mode === "tap" ? "foot" : mode === "hop" ? "pace" : "watchmove";
  const preparing = scene === "space";
  const paused = scene === "pause";
  const prompt = paused
    ? "paused"
    : preparing
      ? mode === "tap"
        ? beat === 0
          ? "sit"
          : "foot"
        : mode === "hop"
          ? "space"
          : "watchmove"
      : elapsed < duration && elapsed % 11200 >= 8000
        ? "reset"
        : activity;

  function go(to: Scene) {
    stop();
    manual.current = false;
    setBeat(0);
    setElapsed(to === "pause" || (to === "move" && paused) ? held.current : 0);
    if (to === "space") held.current = 0;
    setScene(to);
  }

  // Keep the child's sound choice when restarting from the Playground.
  function restart() {
    held.current = 0;
    setMode("hop");
    go("hello");
    setReplay((n) => n + 1);
  }

  function repeat(withVoice = false) {
    stop();
    manual.current = withVoice;
    setElapsed(0);
    setBeat(0);
    setReplay((n) => n + 1);
  }

  const cue = useEffectEvent((line: Line) => {
    if (!document.hidden && (enabled || manual.current)) void voice.toggle(lines[line]);
  });
  const finishRound = useEffectEvent(() => go("breath"));
  const onHidden = useEffectEvent(() => {
    if (!document.hidden) return;
    stop();
    if (scene === "move") go("pause");
  });

  useEffect(() => {
    document.addEventListener("visibilitychange", onHidden);
    return () => document.removeEventListener("visibilitychange", onHidden);
    // onHidden is an Effect Event and always sees the current scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!enabled) {
      manual.current = false;
      stop();
    }
  }, [enabled, stop]);
  useEffect(() => {
    area.current?.focus({ preventScroll: true });
    area.current?.scrollTo(0, 0);
  }, [scene]);

  useEffect(() => {
    const timers: number[] = [];
    function say(at: number, line: Line, nextBeat = 0) {
      timers.push(
        window.setTimeout(
          () => {
            setBeat(nextBeat);
            cue(line);
          },
          Math.max(at, 50),
        ),
      );
    }
    let tick: number | undefined;
    if (scene === "hello") say(0, "hello");
    if (scene === "demo") {
      say(0, "bend");
      say(2290 / rate, "up", 1);
      say(4100 / rate, "land", 2);
      say(6540 / rate, "choice", 3);
    }
    if (scene === "choose") say(0, "how");
    if (scene === "space") {
      say(0, mode === "tap" ? "sit" : mode === "hop" ? "space" : "watchmove");
      if (mode === "tap") say(3000 / rate, "foot", 1);
      const start = performance.now();
      tick = window.setInterval(() => {
        const ms = performance.now() - start;
        setElapsed(ms);
        if (mode !== "tap" && ms >= 3400) window.clearInterval(tick);
      }, 50);
    }
    if (scene === "pause") say(0, "paused");
    if (scene === "move") {
      const initial = held.current;
      const start = performance.now() - initial;
      if (!initial) say(0, mode === "see" ? "watchmove" : "go");
      for (const at of [8000, 19200]) {
        if (at > initial) say(at - initial, "reset");
      }
      if (initial < 11200) say(11200 - initial, activity);
      if (initial < 22400) say(22400 - initial, mode === "see" ? "watchmove" : "together");
      tick = window.setInterval(() => {
        held.current = performance.now() - start;
        setElapsed(held.current);
      }, 50);
      timers.push(window.setTimeout(finishRound, duration - initial));
    }
    if (scene === "breath") {
      const start = Math.max(4830, 4830 / rate);
      say(0, "slow");
      say(start, "inhale", 1);
      say(start + 3400, "exhale", 2);
      say(start + 7670, "relax", 3);
    }
    return () => {
      timers.forEach(window.clearTimeout);
      window.clearInterval(tick);
    };
    // Effect Events keep mute changes and voice progress from restarting the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, mode, activity, rate, replay]);

  function speaker(line: Line, tone: "quiet" | "primary" = "quiet") {
    const guided = scene === "demo" || preparing;
    return (
      <ListenButton
        tone={tone}
        ariaLabel={scene === "demo" ? "Replay the demonstration" : COPY.listen(lines[line])}
        playing={guided ? Object.values(lines).some(voice.isPlaying) : voice.isPlaying(lines[line])}
        onClick={() => {
          if (guided) {
            repeat(true);
            return;
          }
          void voice.toggle(lines[line]);
        }}
      />
    );
  }

  return (
    <section
      className="ming-movement ming-frogs"
      data-scene={scene}
      data-reduce={reduce || undefined}
      aria-label={title}
    >
      {automatic === undefined && (
        <ActivityHeader
          title={title}
          enabled={enabled}
          onToggle={() => setLocalSound(!enabled)}
          onDone={onDone}
          onRestart={playground ? restart : undefined}
        />
      )}
      <div className="mj-area" ref={area} tabIndex={-1}>
        {scene === "hello" ? (
          <MingWelcome
            greeting="Let’s hop like frogs!"
            friend={frog}
            speaker={speaker("hello")}
            watch={() => go("demo")}
          />
        ) : scene === "demo" ? (
          <div className="mj-study">
            <div className="mj-title">
              <h2>{title}</h2>
              {speaker("bend", "primary")}
            </div>
            <MingSteps poses={poses} beat={beat} />
            <p>{lines.choice}</p>
            <div className="mj-actions">
              <button type="button" className="mj-btn mj-again" onClick={() => repeat()}>
                <RotateCcw /> Show me again
              </button>
              <button type="button" className="mj-btn mj-go" onClick={() => go("choose")}>
                Next <ArrowRight />
              </button>
            </div>
          </div>
        ) : scene === "choose" ? (
          <div className="frog-choose">
            <div className="mj-title">
              <h2>{lines.how}</h2>
              {speaker("how", "primary")}
            </div>
            <div className="frog-options">
              {(Object.keys(choices) as Mode[]).map((key) => (
                <div key={key} className="frog-option" data-mode={key}>
                  <button
                    type="button"
                    onClick={() => {
                      setMode(key);
                      go("space");
                    }}
                  >
                    <span>
                      <img src={choices[key]} alt="" />
                    </span>
                    <b>{lines[key]}</b>
                  </button>
                  {speaker(key)}
                </div>
              ))}
            </div>
          </div>
        ) : scene === "breath" ? (
          <MingBreath beat={beat} repeat={() => repeat()} finish={onDone} />
        ) : (
          <div className="mj-field">
            <div className="mj-title">
              <h2 aria-live="polite">{lines[prompt]}</h2>
              {speaker(prompt)}
            </div>
            <FrogPond
              scene={scene}
              mode={mode}
              elapsed={elapsed}
              reduce={reduce}
              enabled={enabled}
            />
            {!preparing && (
              <div
                className="mj-meter"
                role="progressbar"
                aria-label="Movement time left"
                aria-valuemin={0}
                aria-valuemax={Math.ceil(duration / 1000)}
                aria-valuenow={Math.max(0, Math.ceil((duration - elapsed) / 1000))}
              >
                <div style={{ transform: "scaleX(" + Math.max(0, 1 - elapsed / duration) + ")" }} />
              </div>
            )}
            <div className="mj-actions">
              {preparing ? (
                <button type="button" className="mj-btn mj-go" onClick={() => go("move")}>
                  <Play fill="currentColor" />
                  Start
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={paused ? "mj-btn mj-go" : "mj-btn mj-stop"}
                    onClick={() => go(paused ? "move" : "pause")}
                  >
                    {paused ? (
                      <>
                        <Play fill="currentColor" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause fill="currentColor" />
                        Pause
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={paused ? "mj-btn" : "mj-btn mj-go"}
                    onClick={() => go("breath")}
                  >
                    <Check />
                    I’m done
                  </button>
                </>
              )}
            </div>
            {(paused || preparing) && (
              <button type="button" className="mj-btn mj-link" onClick={() => go("choose")}>
                <RotateCcw />
                Choose again
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
