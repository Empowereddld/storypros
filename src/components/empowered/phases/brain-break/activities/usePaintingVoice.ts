import { useCallback, useEffect, useRef, useState } from "react";
import { speedToRate } from "@/services/tts";
import hello from "@/assets/brain-breaks/paint/hi.mp3";
import pick from "@/assets/brain-breaks/paint/pick.mp3";
import tap from "@/assets/brain-breaks/paint/tap.mp3";
import turn from "@/assets/brain-breaks/paint/turn.mp3";
import choose from "@/assets/brain-breaks/paint/choose.mp3";
import paint from "@/assets/brain-breaks/paint/guide.mp3";
import check from "@/assets/brain-breaks/paint/check.mp3";
import end from "@/assets/brain-breaks/paint/finish.mp3";
import purple from "@/assets/brain-breaks/paint/purple.mp3";
import yellow from "@/assets/brain-breaks/paint/yellow.mp3";
import pink from "@/assets/brain-breaks/paint/pink.mp3";
import blue from "@/assets/brain-breaks/paint/blue.mp3";
import green from "@/assets/brain-breaks/paint/green.mp3";
import orange from "@/assets/brain-breaks/paint/orange.mp3";
import red from "@/assets/brain-breaks/paint/red.mp3";
import teal from "@/assets/brain-breaks/paint/teal.mp3";

const clips = {
  hello,
  pick,
  tap,
  turn,
  choose,
  paint,
  check,
  end,
  purple,
  yellow,
  pink,
  blue,
  green,
  orange,
  red,
  teal,
};
type Cue = keyof typeof clips;

// One player for the demonstration, Daria's directions and the colour names.
export function usePaintingVoice(cue: Cue, automatic: boolean, speed: "slow" | "normal" | "fast") {
  const player = useRef<HTMLAudioElement>(null);
  const [speaking, setSpeaking] = useState<Cue | null>(null);
  const [visible, setVisible] = useState(true);
  const rate = speedToRate(speed) / speedToRate("normal");

  const stop = useCallback(() => {
    player.current?.pause();
    setSpeaking(null);
  }, []);

  const play = useCallback(
    (key: Cue) => {
      const audio = player.current;
      if (!audio || document.hidden) return;
      audio.pause();
      audio.src = clips[key];
      audio.playbackRate = rate;
      setSpeaking(key);
      void audio.play().catch(() => {
        if (audio.paused) setSpeaking(null);
      });
    },
    [rate],
  );

  useEffect(() => {
    const audio = player.current;
    const sync = () => {
      if (document.hidden) stop();
      setVisible(!document.hidden);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      audio?.pause();
    };
  }, [stop]);

  useEffect(() => {
    if (visible && automatic) play(cue);
    else stop();
    return stop;
  }, [cue, visible, automatic, play, stop]);

  return {
    player,
    rate,
    visible,
    stop,
    play,
    playing: speaking === cue,
    replay: () => (speaking === cue ? stop() : play(cue)),
  };
}
