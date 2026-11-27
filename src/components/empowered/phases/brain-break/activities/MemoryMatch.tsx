import { useEffect, useMemo, useState } from "react";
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

type Card = { id: number; name: (typeof FRUITS)[number]["name"]; emoji: string; matched: boolean };

function dealCards(): Card[] {
  const cards = FRUITS.flatMap((fruit) => [0, 1].map((copy) => ({
    id: FRUITS.indexOf(fruit) * 2 + copy,
    name: fruit.name,
    emoji: fruit.emoji,
    matched: false,
  })));
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function MemoryMatch({ onDone, ttsSpeed = "normal" }: { onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  const [cards, setCards] = useState(dealCards);
  const [open, setOpen] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [pairs, setPairs] = useState(0);
  const [matching, setMatching] = useState<number[]>([]);
  const remaining = useMemo(() => cards.filter((card) => !card.matched).length, [cards]);

  useEffect(() => {
    if (open.length !== 2) return;
    setBusy(true);
    const [first, second] = open;
    if (cards[first].name === cards[second].name) {
      setMatching(open);
      setPairs((count) => count + 1);
      const timeout = window.setTimeout(() => {
        setCards((current) => current.map((card, index) => open.includes(index) ? { ...card, matched: true } : card));
        setOpen([]);
        setMatching([]);
        setBusy(false);
      }, 420);
      return () => window.clearTimeout(timeout);
    }
    const timeout = window.setTimeout(() => {
      setOpen([]);
      setBusy(false);
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [open, cards]);

  useEffect(() => {
    if (pairs !== 6) return;
    const timeout = window.setTimeout(() => {
      setCards(dealCards());
      setOpen([]);
      setMatching([]);
      setPairs(0);
      setBusy(false);
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [pairs]);

  const tap = (index: number, cheer: (line?: string) => void) => {
    if (busy || open.length >= 2 || cards[index].matched || open.includes(index)) return;
    const next = [...open, index];
    setOpen(next);
    if (next.length === 2 && cards[next[0]].name === cards[next[1]].name) {
      const lines = [COPY.memory.found, COPY.memory.remember, COPY.memory.match];
      cheer(lines[pairs % lines.length]);
    }
  };

  return (
    <BreakShell title={COPY.memory.title} titleAudioText={COPY.memory.title} buddy="dan" buddyImage={resolveBreakArt("break-dan-memory") ?? undefined} seconds={DURATIONS.game} onDone={onDone} ttsSpeed={ttsSpeed}>
      {({ cheer }) => (
        <div className="w-full max-w-[650px]">
          <p className="mb-3 text-center text-lg font-extrabold text-ink">{COPY.memory.pairs(pairs)}</p>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {cards.map((card, index) => {
              const faceUp = open.includes(index) || matching.includes(index);
              const image = resolveBreakArt(`memory-${card.name}`);
              if (card.matched) return <div key={card.id} className="aspect-square min-h-14" aria-hidden />;
              return (
                <button key={card.id} type="button" onClick={() => tap(index, cheer)} aria-label={faceUp ? COPY.memory.card(index, card.name) : COPY.memory.cardFaceDown(index)} aria-pressed={faceUp} className={`group aspect-square min-h-14 [perspective:700px] motion-safe:transition-all motion-safe:duration-300 ${matching.includes(index) ? "scale-75 opacity-0" : ""}`}>
                  <span className={`relative block h-full w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-300 ${faceUp ? "[transform:rotateY(180deg)]" : ""} motion-reduce:transition-none`}>
                    <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-primary text-3xl text-primary-foreground shadow-card [backface-visibility:hidden]">?</span>
                    <span className={`absolute inset-0 flex items-center justify-center rounded-2xl bg-accent/35 shadow-card [backface-visibility:hidden] [transform:rotateY(180deg)] ${matching.includes(index) ? "animate-pop-in" : ""}`}>
                      {image ? <img src={image} alt="" className="h-[72%] w-[72%] object-contain" /> : <span className="text-3xl" aria-hidden>{card.emoji}</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <span className="sr-only">{COPY.memory.cardsRemain(remaining)}</span>
        </div>
      )}
    </BreakShell>
  );
}
