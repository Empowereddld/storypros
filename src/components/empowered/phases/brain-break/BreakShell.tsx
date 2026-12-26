import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Star } from "../../StoryProsBrand";
import { AudioButton } from "../../AudioButton";
import { ListenButton, useListen } from "../ListenButton";
import { TactileButton } from "../../TactileButton";
import { COPY } from "./config";
import { useBreakTimer } from "./useBreakTimer";

type Buddy = "dan" | "ming" | "daria";

interface BreakShellProps {
  title: string;
  titleAudioText: string;
  buddy: Buddy;
  buddyImage?: string;
  startImage?: string;
  guide?: { instruction: string; example?: React.ReactNode };
  layout?: "side" | "centre";
  seconds: number;
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  children: (state: {
    running: boolean;
    finished: boolean;
    secondsLeft: number;
    cheer: (line?: string) => void;
  }) => React.ReactNode;
}

const BUDDY_EMOJI: Record<Buddy, string> = { dan: "🧒🏽", ming: "🤸", daria: "💃🏽" };

export function BreakShell({
  title,
  titleAudioText,
  buddy,
  buddyImage,
  startImage,
  guide,
  layout = "side",
  seconds,
  onDone,
  ttsSpeed = "normal",
  children,
}: BreakShellProps) {
  const timer = useBreakTimer(seconds);
  const { toggle, isPlaying, cancel } = useListen(ttsSpeed);
  const [bubble, setBubble] = useState<string>(COPY.idleBubble);
  const [reacting, setReacting] = useState(false);
  const [bursts, setBursts] = useState(0);
  const cheerIndex = useRef(0);
  const lastLine = useRef("");
  const [timesUp, setTimesUp] = useState(false);

  const cheer = useCallback((line?: string) => {
    let next = line ?? "You're doing great!";
    if (!line) {
      const lines = COPY.genericCheers;
      if (lines[cheerIndex.current % lines.length] === lastLine.current) cheerIndex.current += 1;
      next = lines[cheerIndex.current++ % lines.length];
    }
    lastLine.current = next;
    setBubble(next);
    setReacting(true);
    setBursts((n) => n + 1);
    window.setTimeout(() => setReacting(false), 500);
  }, []);

  useEffect(() => {
    if (!timer.finished) return;
    if (guide) {
      onDone();
      return;
    }
    setTimesUp(true);
    const timeout = window.setTimeout(onDone, 1200);
    return () => window.clearTimeout(timeout);
  }, [timer.finished, onDone, guide]);

  return (
    <div
      className="break-shell h-full min-h-0 overflow-y-auto bg-secondary/25 p-3 sm:p-6"
      data-running={timer.running || undefined}
    >
      <section className="mx-auto flex min-h-full w-full max-w-5xl flex-col rounded-[28px] border-4 border-secondary/70 bg-secondary/25 p-3 shadow-soft animate-pop-in sm:p-5">
        <header className="flex items-center gap-3 rounded-[22px] bg-card px-4 py-3">
          <h1 className="min-w-0 flex-1 font-display text-xl font-extrabold leading-tight text-primary sm:text-2xl">
            {title}
          </h1>
          {guide && timer.running ? (
            <button type="button" className="gb-done" onClick={onDone}>
              {COPY.done}
            </button>
          ) : (
            <AudioButton
              ariaLabel={COPY.listen(titleAudioText)}
              onClick={() => void toggle(titleAudioText)}
              playing={guide && isPlaying(titleAudioText)}
              size="sm"
              className="min-h-14 min-w-14"
            />
          )}
          {guide && timer.running && (
            <div
              className="gb-time"
              role="progressbar"
              aria-label="Break time left"
              aria-valuemin={0}
              aria-valuemax={seconds}
              aria-valuenow={timer.secondsLeft}
            >
              <div style={{ width: `${(100 * timer.secondsLeft) / seconds}%` }} />
            </div>
          )}
          {!guide && timer.running && (
            <span className="rounded-full bg-secondary px-4 py-2 font-display text-xl font-extrabold text-primary">
              {timer.secondsLeft}s
            </span>
          )}
        </header>

        <div
          className={cn(
            "break-grid mt-3 grid min-h-0 flex-1 gap-3",
            layout === "side" ? "grid-cols-1 md:grid-cols-[minmax(150px,1fr)_3fr]" : "grid-cols-1",
          )}
        >
          {layout === "side" && (
            <aside className="flex min-h-[78px] items-center gap-3 rounded-[24px] bg-card p-3 md:flex-col md:justify-center">
              {buddyImage ? (
                <img
                  src={buddyImage}
                  alt={buddy}
                  className={cn(
                    "h-16 w-16 object-contain md:h-36 md:w-full",
                    reacting ? "motion-safe:animate-bounce-in" : "motion-safe:animate-float",
                  )}
                />
              ) : (
                <span
                  className={cn(
                    "text-5xl md:text-8xl",
                    reacting ? "motion-safe:animate-bounce-in" : "motion-safe:animate-float",
                  )}
                  aria-hidden
                >
                  {BUDDY_EMOJI[buddy]}
                </span>
              )}
              <div className="flex min-w-0 items-center gap-1 rounded-2xl bg-accent/35 px-3 py-2 text-sm font-bold text-ink md:w-full">
                <span className="flex-1">{bubble}</span>
                <ListenButton
                  playing={false}
                  ariaLabel={`Listen: ${bubble}`}
                  onClick={() => void toggle(bubble)}
                  size="sm"
                  className="min-h-14 min-w-14"
                />
              </div>
            </aside>
          )}

          <div
            className={cn(
              "break-play-area relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-[24px] bg-card p-4",
              layout === "centre" && "min-h-[340px]",
            )}
          >
            {!timer.running && !timer.finished ? (
              <>
                {startImage ? (
                  <img
                    src={startImage}
                    alt=""
                    className="mb-5 h-[min(34vh,240px)] w-auto max-w-full object-contain motion-safe:animate-float"
                  />
                ) : (
                  layout === "centre" && (
                    <span
                      className="mb-5 text-[120px] leading-none motion-safe:animate-float"
                      aria-hidden
                    >
                      {BUDDY_EMOJI[buddy]}
                    </span>
                  )
                )}
                {guide && (
                  <div className="gb-guide">
                    {guide.example}
                    <div>
                      <ListenButton
                        playing={isPlaying(guide.instruction)}
                        ariaLabel={COPY.listen(guide.instruction)}
                        onClick={() => void toggle(guide.instruction)}
                        size="md"
                      />
                      {guide.instruction}
                    </div>
                  </div>
                )}
                <TactileButton
                  fullWidth={false}
                  onClick={() => {
                    if (guide) cancel();
                    timer.start();
                  }}
                >
                  {COPY.start}
                </TactileButton>
              </>
            ) : timer.finished ? (
              <p className="font-display text-3xl font-extrabold text-primary">
                {timesUp ? COPY.timesUp : ""}
              </p>
            ) : (
              children({
                running: timer.running,
                finished: timer.finished,
                secondsLeft: timer.secondsLeft,
                cheer,
              })
            )}
            {bursts > 0 && (
              <div
                key={bursts}
                className="pointer-events-none absolute inset-0 flex items-center justify-center gap-3 motion-reduce:hidden"
                aria-hidden
              >
                {[0, 1, 2, 3].map((i) => (
                  <Star key={i} className="h-5 w-5 motion-safe:animate-sparkle text-secondary" />
                ))}
              </div>
            )}
          </div>
        </div>
        {timer.running && !guide && (
          <button
            type="button"
            onClick={onDone}
            className="mx-auto mt-2 min-h-14 px-5 text-sm font-bold text-muted-foreground underline underline-offset-4"
          >
            {COPY.done}
          </button>
        )}
      </section>
    </div>
  );
}
