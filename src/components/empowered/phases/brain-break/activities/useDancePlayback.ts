import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { speedToRate } from "@/services/tts";
import hello from "@/assets/brain-breaks/dance/hello.mp3";
import demo from "@/assets/brain-breaks/dance/demo.mp3";
import choice from "@/assets/brain-breaks/dance/choice.mp3";
import round1 from "@/assets/brain-breaks/dance/round1.mp3";
import round2 from "@/assets/brain-breaks/dance/round2.mp3";
import round3 from "@/assets/brain-breaks/dance/round3.mp3";
import stretch from "@/assets/brain-breaks/dance/stretch.mp3";

const tracks = { hello, demo, choice, round1, round2, round3, stretch };
export type Scene = keyof typeof tracks;
type Sequence = { cues: number[]; end?: number; next?: Scene };

// Each track contains both the music and Daria's prompts. Times are in
// milliseconds into that recording, including the quiet time after "Freeze!".
const round = { cues: [9600], end: 13800 };
const sequences: Record<Scene, Sequence> = {
  hello: { cues: [] },
  demo: { cues: [3600, 8400], end: 12600, next: "choice" },
  choice: { cues: [] },
  round1: { ...round, next: "round2" },
  round2: { ...round, next: "round3" },
  round3: { ...round, next: "stretch" },
  stretch: { cues: [2350, 5000, 7800, 12600, 14600] },
};

// "playing" also fires after a seek. Only correct once per start/resume,
// and never rewind a stream whose server doesn't support byte ranges.
export function syncOnStart(player: HTMLMediaElement, position: () => number) {
  const sync = () => {
    const target = position();
    if (Math.abs(player.currentTime - target) < 0.15) return;
    const ranges = player.seekable;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= target && target < ranges.end(i)) {
        player.currentTime = target;
        return;
      }
    }
  };
  player.addEventListener("playing", sync, { once: true });
  return () => player.removeEventListener("playing", sync);
}

export function useDancePlayback(enabled: boolean, speed: "slow" | "normal" | "fast") {
  const [visit, setVisit] = useState<{ scene: Scene }>({ scene: "hello" });
  const { scene } = visit;
  const [cue, setCue] = useState(0);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const clock = useRef({ start: 0, offset: 0, rate: 0 });
  const stopped = paused || hidden;
  // These lines were recorded at the normal teaching pace. The three dance
  // rounds always play at the original beat, independent of reading speed.
  const rate = scene.startsWith("round") ? 1 : speedToRate(speed) / speedToRate("normal");

  const elapsed = useCallback(() => {
    const { start, offset, rate } = clock.current;
    return offset + (performance.now() - start) * rate;
  }, []);

  const go = useCallback((target: Scene) => {
    setVisit({ scene: target });
    setPaused(false);
    setCue(0);
  }, []);

  useEffect(() => {
    function visibility() {
      setHidden(document.hidden);
      if (document.hidden) {
        audio.current?.pause();
        if (scene === "demo" || scene.startsWith("round")) setPaused(true);
      }
    }
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [scene]);

  useLayoutEffect(() => {
    clock.current = { start: 0, offset: 0, rate: 0 };
    // "Stretch again" reuses the same recording even if its tail is still playing.
    if (audio.current?.currentTime) audio.current.currentTime = 0;
  }, [visit]);

  // The visual sequence also works with sound disabled or media unavailable.
  // Changing the sound setting never resets these timers.
  useLayoutEffect(() => {
    if (stopped) return;
    const { cues, next, end } = sequences[visit.scene];
    const offset = clock.current.offset;
    clock.current = { start: performance.now(), offset, rate };
    const timers: number[] = [];
    cues.forEach((at, i) => {
      if (at <= offset) setCue(i + 1);
      else timers.push(window.setTimeout(() => setCue(i + 1), (at - offset) / rate));
    });
    if (end && next) timers.push(window.setTimeout(() => go(next), (end - offset) / rate));
    return () => {
      clock.current = { start: 0, offset: elapsed(), rate: 0 };
      timers.forEach(window.clearTimeout);
    };
  }, [elapsed, go, rate, stopped, visit]);

  // Keep one audio element across changes so a tap on Watch or Start also
  // enables playback for the subsequent rounds on mobile browsers.
  const timed = sequences[scene].cues.length > 0;
  const autoplay = timed || enabled;
  useLayoutEffect(() => {
    // Keep the beat running silently so turning sound back on stays in sync.
    audio.current!.muted = timed && !enabled;
  }, [enabled, timed]);

  useLayoutEffect(() => {
    const player = audio.current!;
    const cleanup = timed ? syncOnStart(player, () => elapsed() / 1000) : undefined;
    if (autoplay && !stopped && !document.hidden && !player.ended) {
      player.defaultPlaybackRate = player.playbackRate = rate;
      void player.play().catch(() => {});
    }
    return () => {
      cleanup?.();
      player.pause();
    };
  }, [autoplay, elapsed, rate, stopped, timed, visit]);

  const soundProps = {
    ref: audio,
    src: tracks[scene],
    onPlaying: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
  };

  function listen() {
    const player = audio.current!;
    if (!player.paused) player.pause();
    else {
      player.currentTime = 0;
      player.playbackRate = rate;
      void player.play().catch(() => {});
    }
  }

  return { scene, cue, go, stopped, setPaused, elapsed, rate, soundProps, playing, listen };
}
