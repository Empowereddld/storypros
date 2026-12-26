import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { BreakShell } from "../BreakShell";
import { COPY, DURATIONS } from "../config";
import { resolveBreakArt } from "../breakArt";

const FRUITS = [
  { name: "apple", emoji: "🍎" },
  { name: "banana", emoji: "🍌" },
  { name: "strawberry", emoji: "🍓" },
  { name: "carrot", emoji: "🥕" },
  { name: "broccoli", emoji: "🥦" },
  { name: "corn", emoji: "🌽" },
] as const;

/** How long a found pair stays face-up and glowing before it starts to leave. */
const MATCH_HOLD_MS = 1500;
/** How long the pair takes to shrink away once it starts leaving. */
const FADE_MS = 700;
/** Short beat before the "you found a pair!" message lands, so it arrives with the celebration. */
const CHEER_DELAY_MS = 400;

type Card = { id: number; name: (typeof FRUITS)[number]["name"]; emoji: string; matched: boolean };

function dealCards(guided: boolean): Card[] {
  const fruits = guided ? FRUITS.slice(0, 3) : FRUITS;
  const cards = fruits.flatMap((fruit) =>
    [0, 1].map((copy) => ({
      id: FRUITS.indexOf(fruit) * 2 + copy,
      name: fruit.name,
      emoji: fruit.emoji,
      matched: false,
    })),
  );
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const pairExample = (
  <div className="gb-pair-example" aria-hidden>
    <img src={resolveBreakArt("memory-apple") ?? undefined} alt="" />
    <img src={resolveBreakArt("memory-apple") ?? undefined} alt="" />
    <Check strokeWidth={3} />
  </div>
);

export function MemoryMatch({
  onDone,
  ttsSpeed = "normal",
  guided = false,
}: {
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  guided?: boolean;
}) {
  const [cards, setCards] = useState(() => dealCards(guided));
  const [open, setOpen] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [pairs, setPairs] = useState(0);
  const [matching, setMatching] = useState<number[]>([]);
  const [fading, setFading] = useState<number[]>([]);
  const remaining = useMemo(() => cards.filter((card) => !card.matched).length, [cards]);
  const cheerTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (open.length !== 2) return;
    setBusy(true);
    const [first, second] = open;
    if (cards[first].name === cards[second].name) {
      // 1. hold the pair up, glowing, so the child can see they got it right
      setMatching(open);
      setPairs((count) => count + 1);
      // 2. then let it shrink away slowly
      const fadeAt = window.setTimeout(() => {
        setFading(open);
        setMatching([]);
      }, MATCH_HOLD_MS);
      // 3. finally clear the slots
      const clearAt = window.setTimeout(() => {
        setCards((current) =>
          current.map((card, index) => (open.includes(index) ? { ...card, matched: true } : card)),
        );
        setOpen([]);
        setMatching([]);
        setFading([]);
        setBusy(false);
      }, MATCH_HOLD_MS + FADE_MS);
      return () => {
        window.clearTimeout(fadeAt);
        window.clearTimeout(clearAt);
      };
    }
    const timeout = window.setTimeout(() => {
      setOpen([]);
      setBusy(false);
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [open, cards]);

  useEffect(() => {
    // Only the original twelve-card game automatically deals another board.
    if (guided || pairs !== FRUITS.length) return;
    const timeout = window.setTimeout(
      () => {
        setCards(dealCards(false));
        setOpen([]);
        setMatching([]);
        setFading([]);
        setPairs(0);
        setBusy(false);
      },
      MATCH_HOLD_MS + FADE_MS + 600,
    );
    return () => window.clearTimeout(timeout);
  }, [guided, pairs]);

  const tap = (index: number, cheer: (line?: string) => void) => {
    if (busy || open.length >= 2 || cards[index].matched || open.includes(index)) return;
    const next = [...open, index];
    setOpen(next);
    if (next.length === 2 && cards[next[0]].name === cards[next[1]].name) {
      const lines = [COPY.memory.found, COPY.memory.remember, COPY.memory.match];
      const line = lines[pairs % lines.length];
      if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
      cheerTimer.current = window.setTimeout(() => {
        cheerTimer.current = null;
        cheer(line);
      }, CHEER_DELAY_MS);
    }
  };

  return (
    <BreakShell
      title={COPY.memory.title}
      titleAudioText={COPY.memory.title}
      buddy="dan"
      startImage={resolveBreakArt("break-dan-memory") ?? undefined}
      buddyImage={resolveBreakArt("break-dan-memory") ?? undefined}
      seconds={DURATIONS.game}
      onDone={onDone}
      ttsSpeed={ttsSpeed}
      guide={
        guided
          ? { instruction: "Tap two cards. Find the same picture.", example: pairExample }
          : undefined
      }
    >
      {({ cheer }) =>
        guided && remaining === 0 ? (
          <div className="gb-match-complete">
            <p role="status">You found all three pairs!</p>
            <button
              type="button"
              onClick={() => {
                setCards(dealCards(true));
                setPairs(0);
                cheer(COPY.idleBubble);
              }}
            >
              Play again
            </button>
          </div>
        ) : (
          <div className="w-full max-w-[650px]">
            <p
              key={pairs}
              className="mb-3 inline-block w-full text-center text-lg font-extrabold text-ink motion-safe:animate-coin-pop"
            >
              {guided ? `${pairs} of 3 pairs` : COPY.memory.pairs(pairs)}
            </p>
            <div className={guided ? "grid grid-cols-3 gap-3" : "grid grid-cols-4 gap-2 sm:gap-3"}>
              {cards.map((card, index) => {
                const faceUp = open.includes(index) || matching.includes(index);
                const celebrating = matching.includes(index);
                const leaving = fading.includes(index);
                const image = resolveBreakArt(`memory-${card.name}`);
                if (card.matched)
                  return <div key={card.id} className="aspect-square min-h-14" aria-hidden />;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => tap(index, cheer)}
                    aria-label={
                      faceUp ? COPY.memory.card(index, card.name) : COPY.memory.cardFaceDown(index)
                    }
                    aria-pressed={faceUp}
                    className={`relative aspect-square min-h-14 [perspective:700px] motion-safe:transition-all ${
                      celebrating
                        ? "z-10 ring-4 ring-secondary ring-offset-2 ring-offset-card motion-safe:animate-pulse-glow"
                        : ""
                    } ${leaving ? "scale-50 opacity-0 motion-safe:duration-[700ms]" : "motion-safe:duration-300"}`}
                  >
                    <span
                      className={`relative block h-full w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-300 motion-reduce:transition-none ${faceUp ? "[transform:rotateY(180deg)]" : ""}`}
                    >
                      <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-primary text-3xl text-primary-foreground shadow-card [backface-visibility:hidden]">
                        ?
                      </span>
                      <span
                        className={`absolute inset-0 flex items-center justify-center rounded-2xl shadow-card [backface-visibility:hidden] [transform:rotateY(180deg)] ${celebrating ? "bg-secondary/45" : "bg-accent/35"}`}
                      >
                        <span
                          className={`flex h-full w-full items-center justify-center ${celebrating ? "motion-safe:animate-tada" : ""}`}
                        >
                          {image ? (
                            <img src={image} alt="" className="h-[72%] w-[72%] object-contain" />
                          ) : (
                            <span className="text-3xl" aria-hidden>
                              {card.emoji}
                            </span>
                          )}
                        </span>
                      </span>
                    </span>
                    {celebrating && (
                      <span
                        className="pointer-events-none absolute -right-1 -top-1 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary shadow-card motion-safe:animate-star-pop"
                        aria-hidden
                      >
                        <Check className="h-5 w-5" strokeWidth={4} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <span className="sr-only">{COPY.memory.cardsRemain(remaining)}</span>
          </div>
        )
      }
    </BreakShell>
  );
}
