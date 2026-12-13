import { StoryArt } from "../StoryArt";
/* ─────────────────────────────────────────────
 * Retell Check (metacognitive check)
 * Shown right after "Tell it again". A buddy explains what makes a
 * complete story and asks the child to reflect. Audio only — no
 * script on screen — with a replay button and two visual sequences.
 * ───────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { TactileButton } from "../TactileButton";
import { ProgressHeader } from "./ProgressHeader";
import { ChevronRightIcon } from "../StoryProsUi";
import { resolveStoryImage } from "@/services/storyImages";
import { useListen } from "./ListenButton";
import type { StoryPhaseProps } from "@/types/story";

export const RETELL_CHECK_SCRIPT =
  "A complete story includes all the story parts. When we tell a story with all those parts in the right order, our listener can understand our story. But if we forget some of the parts, or we mix up the order, sometimes our listener will get confused. Did your story have all the parts?";

export function RetellCheckPhase({
  storyData,
  onComplete,
  onClose,
  ttsSpeed = "normal",
}: StoryPhaseProps) {
  const { isPlaying, isRequested, toggle, cancel } = useListen(ttsSpeed);
  const playing = isPlaying("check") || isPlaying("check-replay");
  const [replay, setReplay] = useState(0);
  // Show the same three moments in two orders to illustrate the spoken prompt.
  const slides = storyData.slides;
  const scenes = [0, Math.floor(slides.length / 2), slides.length - 1].map((index) =>
    resolveStoryImage(storyData.id, slides[index]?.image),
  );
  const startedRef = useRef(false);

  // Play once on arrival (browsers may block this; the replay button still works).
  useEffect(() => {
    const t = setTimeout(() => {
      if (startedRef.current) return;
      startedRef.current = true;
      void toggle(RETELL_CHECK_SCRIPT, "check");
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleReplay() {
    // Always restart from the beginning (alternate keys so toggle never just stops).
    startedRef.current = true;
    setReplay((n) => n + 1);
    const key = isRequested("check") ? "check-replay" : "check";
    void toggle(RETELL_CHECK_SCRIPT, key);
  }

  function handleDone() {
    cancel();
    onComplete({ phase: "retell-check", attempts: [], first_attempt_accuracy: 1, completed: true });
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background">
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-card via-accent/10 to-accent/35"
        aria-hidden
      />

      <div className="relative z-10">
        <ProgressHeader progress={50} label="Story check" onClose={onClose} />
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
        <section className="retell-page retell-check">
          <div className="visual-sequences" key={replay}>
            {[
              [0, 1, 2],
              [2, 0, 1],
            ].map((sequence, i) =>
              scenes.every(Boolean) && slides.length >= 3 ? (
                <div key={i} className="sequence-row" aria-hidden="true">
                  {sequence.map((index) => (
                    <figure key={index}>
                      <StoryArt src={scenes[index]!} alt="" />
                      <span>{index + 1}</span>
                    </figure>
                  ))}
                </div>
              ) : (
                <div key={i}>Picture {i + 1} coming soon</div>
              ),
            )}
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleReplay}
              aria-label={playing ? "Playing. Tap to start over" : "Hear it again"}
              className="relative flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft press-pop"
            >
              {playing && (
                <span
                  className="absolute inset-0 rounded-full bg-primary/30 animate-ping"
                  aria-hidden
                />
              )}
              <svg
                viewBox="0 0 24 24"
                className="relative h-9 w-9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M11 5 6 9H3v6h3l5 4V5z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
              </svg>
            </button>
            <p className="text-base font-extrabold text-primary">
              {playing ? "Listening..." : "Hear it again"}
            </p>
          </div>

          <TactileButton onClick={handleDone} fullWidth={false}>
            Keep Going <ChevronRightIcon className="h-5 w-5 text-secondary" />
          </TactileButton>
        </section>
      </div>
    </div>
  );
}
