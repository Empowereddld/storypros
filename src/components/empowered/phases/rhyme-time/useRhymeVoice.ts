import { useCallback, useEffect, useRef, useState } from "react";
import { stopCoinReward } from "@/lib/coinSound";
import { speak, speedToRate, stop } from "@/services/tts";
import type { StoryPhaseProps } from "@/types/story";

const recordings = import.meta.glob<string>("/src/assets/rhyme-time/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const lines: Record<string, string> = {
  q0: "Which word rhymes with cut?",
  q1: "Which word rhymes with dad?",
  teach: "Rhyming words sound the same at the end.",
  compare: "Listen to the endings.",
  different: "The endings sound different. Try another word.",
  yes0: "Great listening! Cut and nut rhyme!",
  yes1: "You got it! Dad and sad rhyme!",
  finish: "You found both rhymes!",
};

type Playback = { key: string; gap?: number; fallback?: boolean };

export function useRhymeVoice(ttsSpeed: StoryPhaseProps["ttsSpeed"]) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const active = useRef<Playback | null>(null);

  const cancel = useCallback(() => {
    const run = active.current;
    if (!run) return;
    active.current = null;
    window.clearTimeout(run.gap);
    if (player.current) {
      player.current.onplaying = player.current.onended = player.current.onerror = null;
      player.current.pause();
    }
    if (run.fallback) stop();
    setPlaying(null);
    setCurrent(null);
  }, []);

  useEffect(() => {
    function onVisibility() {
      if (document.hidden) cancel();
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", cancel);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, [cancel]);

  const play = useCallback(
    (key: string, clips: string[]) => {
      const toggleOff = active.current?.key === key;
      cancel();
      if (toggleOff || !clips.length || document.hidden) return;
      stopCoinReward();
      stop();
      // One player keeps a whole pair on the same user gesture on touch devices.
      const audio = (player.current ??= new Audio());
      const rate = speedToRate(ttsSpeed ?? "normal");
      const run: Playback = { key };
      active.current = run;
      setPlaying(key);

      function playAt(index: number) {
        if (active.current !== run) return;
        const clip = clips[index];

        function advance() {
          if (active.current !== run) return;
          run.fallback = false;
          setCurrent(null);
          if (index + 1 === clips.length) return cancel();
          run.gap = window.setTimeout(() => playAt(index + 1), 210);
        }

        function fallback() {
          // An invalid source can raise both an error event and a rejected play().
          if (active.current !== run || audio.onerror !== fallback) return;
          audio.onplaying = audio.onended = audio.onerror = null;
          audio.pause();
          run.fallback = true;
          setCurrent(clip);
          void speak(lines[clip] ?? clip, { rate }).then(advance, advance);
        }

        audio.onplaying = () => setCurrent(clip);
        audio.onended = advance;
        audio.onerror = fallback;
        const url = recordings[`/src/assets/rhyme-time/${clip}.mp3`];
        if (!url) return fallback();
        audio.src = url;
        // The recorded words were already paced for listening at normal speed.
        audio.playbackRate = rate / speedToRate("normal");
        audio.play().catch(fallback);
      }

      playAt(0);
    },
    [cancel, ttsSpeed],
  );

  return { play, cancel, playing, current };
}
