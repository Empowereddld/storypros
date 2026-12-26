import { useEffect, useRef } from "react";
import { useVillageSettings } from "../../village/useVillageSettings";
import { ListenButton, type useListen } from "../ListenButton";

// Start each prompt once. A tap on a picture or a speaker takes precedence
// over any queued narration, including the instruction after the sentence.
export function useTurnVoice(
  voice: ReturnType<typeof useListen>,
  step: string,
  lines: string[],
  delay = 250,
) {
  const { sound } = useVillageSettings();
  const { cancel, toggle, isPlaying, supported } = voice;
  const timer = useRef<number>(undefined);
  // useListen updates toggle while speaking. Keep the latest callback
  // without restarting this step's timer when playback changes.
  const current = useRef({ toggle, lines });
  useEffect(() => {
    current.current = { toggle, lines };
  }, [toggle, lines]);
  useEffect(() => {
    function stop() {
      window.clearTimeout(timer.current);
      cancel();
    }
    function hide() {
      if (document.hidden) stop();
    }
    if (sound && step && !document.hidden) {
      timer.current = window.setTimeout(() => {
        if (!document.hidden) void current.current.toggle(current.current.lines, step);
      }, delay);
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [step, sound, delay, cancel]);

  function quiet() {
    window.clearTimeout(timer.current);
    cancel();
  }
  function speaker(label: string, line = lines[0], key = step) {
    if (!supported) return null;
    const main = key === step;
    return (
      <ListenButton
        ariaLabel={label}
        playing={isPlaying(key)}
        size={main ? "lg" : "md"}
        tone={main ? "primary" : "quiet"}
        onClick={() => {
          window.clearTimeout(timer.current);
          void toggle(line, key);
        }}
      />
    );
  }
  return { quiet, speaker };
}
