import { useEffect, useRef } from "react";
import type { StoryPhaseProps } from "@/types/story";
import { useVillageSettings } from "../../village/useVillageSettings";
import { AudioButton } from "../../AudioButton";
import { useListen } from "../ListenButton";
import type { RetellAudio } from "../useRetellAudio";

export type Session = StoryPhaseProps & { audio: RetellAudio; leaving?: boolean };
export const capture = (audio: RetellAudio) =>
  audio.status !== "idle" && audio.status !== "playing";

// Only fixed story text goes to the app narrator. A manual action must also
// cancel a pending automatic prompt before it can overlap the child's voice.
export function usePrompt({ ttsSpeed, audio, leaving }: Session, text: string, step: string) {
  const { sound } = useVillageSettings();
  const { toggle, isPlaying, cancel } = useListen(ttsSpeed);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef({ toggle, status: audio.status });
  const paused = audio.status === "paused";
  const busy = capture(audio) && !paused;
  useEffect(() => {
    latest.current = { toggle, status: audio.status };
  }, [toggle, audio.status]);
  useEffect(() => {
    if (text && sound && !leaving && (paused || latest.current.status === "idle")) {
      timer.current = window.setTimeout(() => {
        if (
          !document.hidden &&
          (latest.current.status === "idle" || latest.current.status === "paused")
        )
          void latest.current.toggle(text, step);
      }, 250);
    }
    const hide = () => {
      if (document.hidden) {
        window.clearTimeout(timer.current);
        cancel();
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.clearTimeout(timer.current);
      cancel();
    };
    // Pausing explicitly asks for help. Resuming must only cancel spoken hints.
  }, [step, text, sound, cancel, paused, leaving]);

  function quiet() {
    window.clearTimeout(timer.current);
    cancel();
    audio.stopPlayback();
  }
  function hear(line = text, key = step) {
    if (busy) return null;
    return (
      <AudioButton
        size="md"
        tone={key === step ? "primary" : "quiet"}
        playing={isPlaying(key)}
        ariaLabel={key === step ? "Hear this again" : "Hear the sentence starter"}
        onClick={() => {
          window.clearTimeout(timer.current);
          audio.stopPlayback();
          void toggle(line, key);
        }}
      />
    );
  }
  return { hear, quiet };
}
export type Prompt = ReturnType<typeof usePrompt>;
