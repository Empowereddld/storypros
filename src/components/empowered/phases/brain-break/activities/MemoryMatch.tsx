import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Lightbulb, Play, RotateCcw, Sparkle, Star } from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import { speedToRate } from "@/services/tts";
import { ListenButton } from "../../ListenButton";
import { ActivityHeader } from "../ActivityHeader";
import { CHOICE_CARDS, COPY } from "../config";
import { resolveBreakArt } from "../breakArt";
import flipOne from "@/assets/brain-breaks/tic-tac-toe-x.mp3";
import flipTwo from "@/assets/brain-breaks/tic-tac-toe-o.mp3";
import sparkle from "@/assets/brain-breaks/tic-tac-toe-spark.mp3";
import hello from "@/assets/brain-breaks/memory/hello.mp3";
import help from "@/assets/brain-breaks/memory/help.mp3";
import first from "@/assets/brain-breaks/memory/first.mp3";
import apple from "@/assets/brain-breaks/memory/apple.mp3";
import next from "@/assets/brain-breaks/memory/next.mp3";
import other from "@/assets/brain-breaks/memory/other.mp3";
import pair from "@/assets/brain-breaks/memory/pair.mp3";
import turn from "@/assets/brain-breaks/memory/turn.mp3";
import one from "@/assets/brain-breaks/memory/one.mp3";
import two from "@/assets/brain-breaks/memory/two.mp3";
import diff from "@/assets/brain-breaks/memory/diff.mp3";
import got from "@/assets/brain-breaks/memory/got.mp3";
import nice from "@/assets/brain-breaks/memory/nice.mp3";
import yay from "@/assets/brain-breaks/memory/yay.mp3";
import "./memory-match.css";

const prompts = {
  hello: { text: "Let’s play Memory Cards! Watch me find a pair.", pose: "welcome", src: hello },
  help: { text: "Let’s look together.", pose: "welcome", src: help },
  first: { text: "I tap one card.", pose: "welcome", src: first },
  apple: { text: "An apple!", pose: "thinking", src: apple },
  next: { text: "I tap another card.", pose: "welcome", src: next },
  other: { text: "Another apple!", pose: "cheer", src: other },
  pair: { text: "They match! That’s a pair!", pose: "thumbs", src: pair },
  turn: { text: "Your turn! Find 3 pairs.", pose: "welcome", src: turn },
  one: { text: "Tap one card.", pose: "welcome", src: one },
  two: { text: "Tap another card.", pose: "thinking", src: two },
  diff: { text: "These are different.", pose: "shrug", src: diff },
  got: { text: "You found a pair!", pose: "cheer", src: got },
  nice: { text: "Nice match!", pose: "cheer", src: nice },
  yay: { text: "You found all 3 pairs!", pose: "thumbs", src: yay },
};
type Cue = keyof typeof prompts;

// The walkthrough never reads or changes the child's board. Each step also
// works without audio, including when a browser prevents automatic playback.
const demo = [
  { cue: "help", delay: 2550, shown: 0 },
  { cue: "first", delay: 2230, shown: 0 },
  { cue: "apple", delay: 1810, shown: 1 },
  { cue: "next", delay: 2480, shown: 1 },
  { cue: "other", delay: 1990, shown: 2 },
  { cue: "pair", delay: 3190, shown: 2 },
  { cue: "turn", delay: 0, shown: 2 },
] as const;
const pictures = ["apple", "banana", "strawberry", "corn", "carrot", "broccoli"];
function shuffle(items: string[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function deal(previous: string[]) {
  const pool = previous.length ? shuffle([...pictures]) : pictures;
  const three = pool.slice(0, 3);
  const cards = shuffle([...three, ...three]);
  if (cards.every((card, i) => card === previous[i])) cards.push(cards.shift()!);
  return cards;
}

function Face({ name, up, matched }: { name: string; up: boolean; matched: boolean }) {
  return (
    <span className="mc-face" data-up={up} data-match={matched} aria-hidden>
      <span className="mc-back">?</span>
      <span className="mc-front">
        <img src={resolveBreakArt("memory-" + name) ?? undefined} alt="" draggable={false} />
        {matched && (
          <span className="mc-tick">
            <Check strokeWidth={3.6} />
          </span>
        )}
      </span>
    </span>
  );
}

function Practice({ cue, shown, helping }: { cue: Cue; shown: number; helping: boolean }) {
  const welcome = cue === "hello";
  const checked = welcome || cue === "pair" || cue === "turn";
  return (
    <div className="mc-practice">
      {!welcome && (
        <h3>
          {helping ? (
            <>
              <Lightbulb fill="#ffd044" aria-hidden /> Help me
            </>
          ) : (
            "Watch Dan"
          )}
        </h3>
      )}
      <div
        className="mc-example"
        role="img"
        aria-label={
          checked
            ? "Two apples make a pair"
            : shown === 0
              ? "Two cards face down"
              : shown === 1
                ? "One apple and one card face down"
                : "Two apples"
        }
      >
        {[0, 1].map((i) => (
          <div className="mc-card" key={i}>
            <Face name="apple" up={checked || shown > i} matched={checked} />
            {((i === 0 && cue === "first") || (i === 1 && cue === "next")) && (
              <svg aria-hidden className="mc-finger" viewBox="-20 -18 92 98">
                <circle cx="23" cy="8" r="21" stroke="#ffcf34" strokeWidth="5" fill="#ffed914d" />
                <path
                  d="M21 39V10a6 6 0 0 1 12 0v17a6 6 0 0 1 11 2q8-3 10 5 10-1 10 9v7q0 13-13 21H27L7 48Q0 38 8 35q4-2 13 4Z"
                  fill="#fff"
                  stroke="#351757"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M33 27v8m11-6v9m10-4v7"
                  stroke="#351757"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
      {welcome && (
        <strong>
          <Check strokeWidth={3.5} aria-hidden /> A pair
        </strong>
      )}
    </div>
  );
}

type Screen = "welcome" | "demo" | "play" | "help";
interface Props {
  onDone: () => void;
  onRestart?: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  automatic?: boolean;
}

export function MemoryMatch({ onDone, onRestart, ttsSpeed = "normal", automatic }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const [screen, setScreen] = useState<Screen>("welcome");
  const [lesson, setLesson] = useState({ step: 1 });
  const [deck, setDeck] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<"diff" | "got" | "nice" | null>(null);
  const [reminder, setReminder] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [playing, setPlaying] = useState(false);
  const voice = useRef<HTMLAudioElement>(null);
  const effect = useRef<HTMLAudioElement>(null);
  const rate = speedToRate(ttsSpeed) / speedToRate("normal");
  const welcome = screen === "welcome";
  const helping = screen === "help";
  const example = screen === "demo" || helping;
  const pairs = matched.length / 2;
  const won = pairs === 3;
  const frame = demo[lesson.step];
  const cue = welcome
    ? "hello"
    : example
      ? frame.cue
      : won
        ? "yay"
        : (feedback ?? (open.length ? "two" : "one"));
  const { text, pose, src } = prompts[cue];
  const title = CHOICE_CARDS.memory.label;
  // Leave the speaker available as the spoken reminders fade.
  const narrate = example || welcome || won || !pairs || reminder || cue === "got";

  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    if (!example || hidden || !frame.delay || (helping && frame.cue === "pair")) return;
    const timer = window.setTimeout(() => setLesson({ step: lesson.step + 1 }), frame.delay / rate);
    return () => window.clearTimeout(timer);
  }, [example, helping, lesson, frame, rate, hidden]);

  // Hold a mismatch long enough to compare the two pictures. Help and
  // backgrounding suspend the comparison without changing the deal.
  useEffect(() => {
    if (hidden || screen !== "play" || !feedback || won) return;
    const delay = feedback === "diff" ? 2400 : 2050;
    const timer = window.setTimeout(
      () => {
        setReminder(false);
        if (feedback === "diff") setOpen([]);
        setFeedback(null);
      },
      delay / Math.min(rate, 1),
    );
    return () => window.clearTimeout(timer);
  }, [screen, feedback, hidden, rate, won]);

  // Reuse the same media elements across taps and cancel on screen changes.
  useEffect(() => {
    const player = voice.current!;
    player.defaultPlaybackRate = player.playbackRate = rate;
    if (enabled && narrate && !hidden && !document.hidden) {
      player.currentTime = 0;
      void player.play().catch(() => {});
    }
    return () => player.pause();
  }, [enabled, narrate, hidden, rate, src, lesson]);

  // Keep a new flip sound intact if the previous match is still celebrating.
  useEffect(() => {
    const player = effect.current!;
    return () => player.pause();
  }, [screen, enabled, hidden]);

  useEffect(() => {
    if (!enabled || hidden || document.hidden) return;
    const effectClips: Partial<Record<Cue, string>> = {
      apple: flipOne,
      other: flipTwo,
      pair: sparkle,
      got: sparkle,
      nice: sparkle,
      yay: sparkle,
    };
    const soundEffect = effectClips[cue];
    if (!soundEffect) return;
    const timer = window.setTimeout(
      () => {
        const player = effect.current!;
        player.src = soundEffect;
        player.volume = soundEffect === sparkle ? 0.42 : 0.7;
        void player.play().catch(() => {});
      },
      example ? 0 : 230,
    );
    return () => window.clearTimeout(timer);
  }, [cue, example, enabled, hidden]);

  function listen() {
    const player = voice.current!;
    if (!player.paused) {
      player.pause();
      return;
    }
    player.currentTime = 0;
    player.playbackRate = rate;
    void player.play().catch(() => {});
  }

  function start() {
    setReminder(false);
    setDeck(deal(deck));
    setMatched([]);
    setOpen([]);
    setFeedback(null);
    setScreen("play");
  }

  function watch(help: boolean) {
    setLesson({ step: help ? 0 : 1 });
    setScreen(help ? "help" : "demo");
  }

  function flip(index: number) {
    if (open.length === 2 || open.includes(index) || matched.includes(index)) return;
    setReminder(false);
    if (enabled) {
      const player = effect.current!;
      player.src = open.length ? flipTwo : flipOne;
      player.volume = 0.7;
      void player.play().catch(() => {});
    }
    if (!open.length) {
      setOpen([index]);
      setFeedback(null);
    } else if (deck[open[0]] === deck[index]) {
      setMatched([...matched, open[0], index]);
      setOpen([]);
      setFeedback(pairs ? "nice" : "got");
    } else {
      setOpen([...open, index]);
      setFeedback("diff");
    }
  }

  return (
    <section
      className="dan-memory"
      aria-label={title}
      data-mode={won ? "win" : screen}
      data-reduce={reduce || undefined}
    >
      <audio
        ref={voice}
        src={src}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onEmptied={() => setPlaying(false)}
      />
      <audio ref={effect} />
      {automatic === undefined && (
        <ActivityHeader
          title={title}
          enabled={enabled}
          onToggle={() => setLocalSound(!enabled)}
          onDone={onDone}
          onRestart={onRestart}
        />
      )}
      <div className="mc-area">
        <div className="mc-layout">
          {automatic !== undefined && (
            <h2>
              Memory Cards <span>with Dan</span>
            </h2>
          )}
          <div className="mc-body">
            <div className="mc-guide">
              <div className="mc-portrait" data-pose={pose} aria-hidden>
                <div className="mc-halo" />
                <Sparkle />
                <Sparkle />
                <Sparkle />
                {won && (
                  <>
                    <Star />
                    <Star />
                    <Sparkle />
                    <Star />
                    <Sparkle />
                  </>
                )}
              </div>
              <div className="mc-speech">
                <span role="status" aria-atomic="true">
                  {text}
                </span>
                <ListenButton
                  size="md"
                  tone="quiet"
                  playing={playing}
                  ariaLabel={COPY.listen(text)}
                  onClick={listen}
                />
              </div>
            </div>
            {welcome || example ? (
              <Practice key={screen} cue={cue} shown={frame.shown} helping={helping} />
            ) : (
              <div className="mc-game">
                <div className="mc-tally">
                  <strong>{pairs} of 3 pairs</strong>
                  {[1, 2, 3].map((n) => (
                    <i key={n} data-filled={pairs >= n} />
                  ))}
                </div>
                <div className="mc-board" role="group" aria-label="Find three pairs">
                  {deck.map((name, i) => {
                    const checked = matched.includes(i);
                    const up = checked || open.includes(i);
                    return (
                      <button
                        type="button"
                        className="mc-card"
                        key={i}
                        onClick={() => flip(i)}
                        aria-label={
                          up
                            ? COPY.memory.card(i, name) + (checked ? ", matched" : "")
                            : COPY.memory.cardFaceDown(i)
                        }
                        aria-pressed={up}
                        aria-disabled={up || open.length === 2}
                      >
                        <Face name={name} up={up} matched={checked} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="mc-actions">
            {welcome ? (
              <button type="button" className="mc-primary" onClick={() => watch(false)}>
                <Play aria-hidden fill="currentColor" /> Watch Dan
              </button>
            ) : example ? (
              <button type="button" onClick={() => watch(helping)}>
                <RotateCcw aria-hidden /> Show me again
              </button>
            ) : won ? (
              <button type="button" onClick={start}>
                <RotateCcw aria-hidden /> Play again
              </button>
            ) : (
              <button type="button" className="mc-help" onClick={() => watch(true)}>
                <Lightbulb aria-hidden fill="#ffd044" /> Help me
              </button>
            )}
            {helping ? (
              <button
                type="button"
                className="mc-primary"
                onClick={() => {
                  if (feedback !== "diff") setFeedback(null);
                  setReminder(true);
                  setScreen("play");
                }}
              >
                Back to cards <ChevronRight aria-hidden />
              </button>
            ) : welcome || example ? (
              <button type="button" className={example ? "mc-primary" : ""} onClick={start}>
                Start <ChevronRight aria-hidden />
              </button>
            ) : (
              <button type="button" className={won ? "mc-primary" : ""} onClick={onDone}>
                I’m done <ChevronRight aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
