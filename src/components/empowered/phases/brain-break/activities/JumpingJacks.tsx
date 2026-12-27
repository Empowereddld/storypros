import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import { speedToRate } from "@/services/tts";
import { ListenButton, useListen } from "../../ListenButton";
import { ActivityHeader } from "../ActivityHeader";
import { COPY, DURATIONS, MOVES } from "../config";
import { MingBreath, MingSteps, MingWelcome } from "./MingGuidance";
import open from "@/assets/brain-breaks/move-jumping-jacks-2.webp";
import closed from "@/assets/brain-breaks/move-jumping-jacks-1.webp";
import still from "@/assets/brain-breaks/ming-still.webp";
import armsUp from "@/assets/brain-breaks/ming-open.webp";
import loop from "@/assets/brain-breaks/videos/ming-jacks.mp4";

const lines = {
  hello: "Let’s do jumping jacks together! Watch me first.",
  apart: "Feet apart. Arms up.",
  together: "Feet together. Arms down.",
  choice: "You can jump, move just your arms, or watch.",
  space: "Find a little space.",
  go: "Ready? Let’s go!",
  move: "Move at your own speed!",
  pause: "Take your time!",
  slow: "Let’s slow down. Take a deep breath with me.",
  inhale: "Breathe in.",
  exhale: "Breathe out.",
  easy: "Nice and easy.",
};
type Line = keyof typeof lines;
type Scene = "hello" | "demo" | "space" | "move" | "pause" | "breath";
const duration = DURATIONS.movement * 1000;
const poses = [
  { image: open, first: "Feet apart.", second: "Arms up." },
  { image: closed, first: "Feet together.", second: "Arms down." },
];

function Studio({ moving, reduce }: { moving: boolean; reduce: boolean }) {
  const [failed, setFailed] = useState(false);
  const [up, setUp] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!moving || reduce) return;
    if (failed) {
      const timer = window.setInterval(() => setUp((value) => !value), 1200);
      return () => window.clearInterval(timer);
    }
    const player = video.current;
    if (!player) return;
    let active = true;
    player.play().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      player.pause();
    };
  }, [moving, failed, reduce]);

  return (
    <div className="mj-studio">
      {moving && !reduce && !failed ? (
        <video
          ref={video}
          src={loop}
          poster={still}
          muted
          loop
          playsInline
          aria-label="Ming demonstrates jumping jacks"
          onError={() => setFailed(true)}
        />
      ) : (
        <img src={moving && (up || reduce) ? armsUp : still} alt="Ming shows the movement" />
      )}
    </div>
  );
}

interface Props {
  onDone: () => void;
  onRestart?: () => void;
  automatic?: boolean;
  ttsSpeed?: "slow" | "normal" | "fast";
}

export function JumpingJacks({ onDone, onRestart, automatic, ttsSpeed = "normal" }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const [scene, setScene] = useState<Scene>("hello");
  const [beat, setBeat] = useState(0);
  const [replay, setReplay] = useState(0);
  const [remaining, setRemaining] = useState(duration);
  const left = useRef(duration);
  const manual = useRef(false);
  const area = useRef<HTMLDivElement>(null);
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const rate = speedToRate(ttsSpeed);

  function go(next: Scene) {
    manual.current = false;
    setBeat(0);
    setScene(next);
  }

  function repeat(withVoice = false) {
    manual.current = withVoice;
    setBeat(0);
    setReplay((n) => n + 1);
  }

  const say = useEffectEvent((line: Line) => {
    if (!document.hidden && (enabled || manual.current)) void voice.toggle(lines[line]);
  });

  useEffect(() => {
    if (!enabled) {
      manual.current = false;
      cancel();
    }
  }, [enabled, cancel]);

  useEffect(() => {
    area.current?.focus({ preventScroll: true });
    area.current?.scrollTo(0, 0);
  }, [scene]);

  // All scheduled cues belong to one visit. Replaying or leaving a scene
  // cancels its outstanding speech and timers, including the automatic start.
  useEffect(() => {
    const timers: number[] = [];
    function at(ms: number, fn: () => void) {
      timers.push(window.setTimeout(fn, ms));
    }
    function cue(ms: number, beat: number, line?: Line) {
      at(ms || 60, () => {
        setBeat(beat);
        if (line) say(line);
      });
    }

    switch (scene) {
      case "hello":
      case "pause":
        cue(0, 0, scene);
        break;
      case "demo":
        cue(0, 0, "apart");
        cue(1600 / rate, 1);
        cue(3060 / rate, 2, "together");
        cue(4660 / rate, 3);
        cue(6420 / rate, 4, "choice");
        break;
      case "space":
        cue(0, 0, "space");
        cue(4100 / rate, 1, "go");
        cue(5400 / rate, 2);
        at(6870 / rate, () => go("move"));
        break;
      case "breath": {
        // Allow slower speech to finish. The breath itself stays slow at every speed.
        const start = Math.max(4830, 4830 / rate);
        cue(0, 0, "slow");
        cue(start, 1, "inhale");
        cue(start + 3400, 2, "exhale");
        cue(start + 7670, 3, "easy");
        break;
      }
      case "move": {
        const initial = left.current;
        const until = performance.now() + initial;
        for (const mark of [5500, 37600]) {
          const delay = initial - duration + mark;
          if (delay > 0) at(delay, () => say("move"));
        }
        const tick = window.setInterval(
          () => setRemaining(Math.max(0, until - performance.now())),
          100,
        );
        at(initial, () => go("breath"));
        return () => {
          left.current = Math.max(0, until - performance.now());
          window.clearInterval(tick);
          timers.forEach(window.clearTimeout);
          cancel();
        };
      }
    }
    return () => {
      timers.forEach(window.clearTimeout);
      cancel();
    };
    // The Effect Event reads the latest sound preference without resetting the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, replay, cancel, rate]);

  useEffect(() => {
    function hide() {
      if (!document.hidden) return;
      cancel();
      if (scene === "move") go("pause");
      if (scene === "space") go("demo");
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [scene, cancel]);

  const preparing = scene === "space";
  const paused = scene === "pause";
  const prompt = preparing
    ? [lines.space, "Ready?", "Let’s go!"][beat]
    : paused
      ? "Take your time."
      : remaining <= 6000
        ? "Almost there!"
        : lines.move;
  const line =
    scene === "demo"
      ? beat < 2
        ? "apart"
        : beat < 4
          ? "together"
          : "choice"
      : preparing && beat > 0
        ? "go"
        : scene === "breath"
          ? "slow"
          : scene;

  function speaker() {
    const playing = voice.isPlaying(lines[line]);
    return (
      <ListenButton
        ariaLabel={COPY.listen(scene === "demo" ? lines.apart + " " + lines.together : lines[line])}
        playing={playing}
        tone={scene === "demo" ? "primary" : "quiet"}
        onClick={() => {
          if (!playing && (scene === "demo" || preparing)) repeat(true);
          else void voice.toggle(lines[line]);
        }}
      />
    );
  }

  return (
    <section
      className="ming-movement ming-jacks"
      data-scene={scene}
      data-reduce={reduce || undefined}
      aria-label={MOVES[0].label}
    >
      {automatic === undefined && (
        <ActivityHeader
          title={MOVES[0].label}
          enabled={enabled}
          onToggle={() => setLocalSound(!enabled)}
          onDone={onDone}
          onRestart={onRestart}
        />
      )}
      <div className="mj-area" ref={area} tabIndex={-1}>
        {scene === "hello" ? (
          <MingWelcome
            greeting="Let’s do jumping jacks together!"
            speaker={speaker()}
            watch={() => go("demo")}
          />
        ) : scene === "demo" ? (
          <div className="mj-study">
            <div className="mj-title">
              <h2>{MOVES[0].label}</h2>
              {speaker()}
            </div>
            <MingSteps poses={poses} beat={beat} />
            <p>{lines.choice}</p>
            <div className="mj-actions">
              <button type="button" className="mj-btn mj-again" onClick={() => repeat()}>
                <RotateCcw /> Show me again
              </button>
              <button type="button" className="mj-btn mj-go" onClick={() => go("space")}>
                Start <ArrowRight />
              </button>
            </div>
          </div>
        ) : scene === "breath" ? (
          <MingBreath beat={beat} repeat={() => repeat()} finish={onDone} />
        ) : (
          <div className="mj-field">
            <div className="mj-title">
              <h2 aria-live="polite">{prompt}</h2>
              {speaker()}
            </div>
            <Studio moving={scene === "move"} reduce={reduce} />
            {!preparing && (
              <div
                className="mj-meter"
                role="progressbar"
                aria-label="Movement time left"
                aria-valuemin={0}
                aria-valuemax={DURATIONS.movement}
                aria-valuenow={Math.ceil(remaining / 1000)}
                aria-valuetext={Math.ceil(remaining / 1000) + " seconds left"}
              >
                <div style={{ transform: "scaleX(" + remaining / duration + ")" }} />
              </div>
            )}
            <div className="mj-actions">
              {preparing ? (
                <button type="button" className="mj-btn mj-go" onClick={() => go("move")}>
                  I’m ready <ArrowRight />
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
                        <Play fill="currentColor" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause fill="currentColor" /> Pause
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={paused ? "mj-btn" : "mj-btn mj-go"}
                    onClick={() => go("breath")}
                  >
                    <Check /> I’m done
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
