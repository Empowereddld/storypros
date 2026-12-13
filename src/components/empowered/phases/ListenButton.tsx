/* ─────────────────────────────────────────────
 * Listen controls
 * `useListen` is a phase-level hook that owns a single "what is
 * playing right now" key, so multiple listen buttons in one phase
 * share the global audio channel cleanly (tapping one stops another).
 * `ListenButton` is the presentational play/stop control.
 *
 * The text passed to `toggle` must match the exact narration string a
 * clip was generated from — `speak()` hashes it to find the ElevenLabs
 * clip, and falls back to Web Speech when there is no match.
 * Pass an array to play several lines in order, each with its own clip.
 * ───────────────────────────────────────────── */
import { useCallback, useEffect, useRef, useState } from "react";
import { isSupported, preloadVoices, speak, speedToRate, stop } from "@/services/tts";
import { AudioButton, type AudioButtonSize, type AudioButtonTone } from "../AudioButton";

type Speed = "slow" | "normal" | "fast";

export function useListen(ttsSpeed: Speed = "normal") {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [audible, setAudible] = useState<string | null>(null);
  // Bumped on every new play or cancel so an older multi-line run stops.
  const runRef = useRef(0);

  useEffect(() => {
    preloadVoices();
  }, []);

  // Stop playback when the phase using the hook unmounts.
  useEffect(() => {
    return () => {
      runRef.current += 1;
      stop();
    };
  }, []);

  const cancel = useCallback(() => {
    runRef.current += 1;
    stop();
    setActiveKey(null);
    setAudible(null);
  }, []);

  const toggle = useCallback(
    async (text: string | string[], key?: string) => {
      const parts = Array.isArray(text) ? text : [text];
      const clipKey = key ?? parts.join(" ");
      if (activeKey === clipKey) {
        cancel();
        return;
      }
      stop();
      const run = ++runRef.current;
      setActiveKey(clipKey);
      for (const part of parts) {
        if (runRef.current !== run) break;
        try {
          await speak(part, {
            rate: speedToRate(ttsSpeed),
            onPlaying: () => {
              if (runRef.current === run) setAudible(clipKey);
            },
            onInterrupt: () => {
              if (runRef.current === run) {
                runRef.current++;
                setActiveKey(null);
                setAudible(null);
              }
            },
          });
        } catch {
          // Ignore TTS errors; move on and still clear the playing state below.
        }
      }
      if (runRef.current === run) {
        setAudible(null);
        setActiveKey((current) => (current === clipKey ? null : current));
      }
    },
    [activeKey, cancel, ttsSpeed],
  );

  return {
    supported: isSupported(),
    audible,
    isRequested: (key: string) => activeKey === key,
    isPlaying: (key: string) => audible === key,
    toggle,
    cancel,
  };
}

interface ListenButtonProps {
  playing: boolean;
  onClick: () => void;
  className?: string;
  /** Visible circle size; the tap target stays >= 44px */
  size?: AudioButtonSize;
  tone?: AudioButtonTone;
  ariaLabel?: string;
  text?: string;
}

/**
 * Thin wrapper kept for existing call sites — the visual is the
 * shared AudioButton, so every "hear this" control looks the same.
 */
export function ListenButton({
  playing,
  onClick,
  className,
  size = "lg",
  tone = "primary",
  ariaLabel,
  text,
}: ListenButtonProps) {
  return (
    <AudioButton
      playing={playing}
      onClick={onClick}
      size={size}
      tone={tone}
      ariaLabel={ariaLabel}
      text={text}
      className={className}
    />
  );
}
