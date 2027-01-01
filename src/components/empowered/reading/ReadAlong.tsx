import { useState, type MouseEventHandler } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  LoaderCircle,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { saveStoryClues, useStoryClues } from "@/services/storyClues";
import type { NarrationPosition } from "@/services/tts";
import type { StoryData } from "@/types/story";
import type { useListen } from "../phases/ListenButton";
import { guides, phrasesFor } from "./paperCut";
import { StoryArt } from "./StoryArt";
import styles from "./ReadAlong.module.css";

type Props = {
  story: StoryData;
  page: number;
  childId: string;
  image: string;
  narration: ReturnType<typeof useListen>;
  onBack: MouseEventHandler<HTMLButtonElement>;
  onNext: MouseEventHandler<HTMLButtonElement>;
  onClose: () => void;
  waiting: "back" | "next" | null;
};

export function ReadAlong({
  story,
  childId,
  page,
  image,
  narration,
  onBack,
  onNext,
  onClose,
  waiting,
}: Props) {
  const enabled = useStoryClues(childId);
  const guide = guides[page];
  const text = story.slides[page].text;
  const phrases = phrasesFor(text, guide);
  const [highlight, setHighlight] = useState(-1);
  const key = "page-" + page;
  const playing = narration.isPlaying(key);
  const last = page + 1 === story.slides.length;

  function follow(position: NarrationPosition) {
    let active = 0;
    for (let i = 1; i < phrases.length; i++) {
      const reached =
        "seconds" in position
          ? position.seconds >= guide.phrases[i][1]
          : position.charIndex >= phrases.slice(0, i).join(" ").length + 1;
      if (reached) active = i;
    }
    setHighlight(active);
  }

  return (
    <div className={styles.reader} data-read-along="">
      <div className={styles.page}>
        <header className={styles.header}>
          <button className={styles.exit} aria-label="Quit story" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
          <span className={styles.count} aria-live="polite" aria-atomic="true">
            <BookOpen aria-hidden="true" />
            {page + 1} of {story.slides.length}
          </span>
          <h1>{story.title}</h1>
          <button
            className={styles.clues}
            aria-pressed={enabled}
            onClick={() => saveStoryClues(childId, !enabled)}
          >
            <Lightbulb aria-hidden="true" />
            Clues
          </button>
        </header>
        <svg aria-hidden="true" viewBox="0 0 174 169" fill="none" className={styles.plane}>
          <path
            d="M-12 152C48 156 110 109 85 80C61 51 26 105 82 105Q109 105 126 55"
            stroke="#bca7eb"
            strokeOpacity=".73"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="5 8"
          />
          <g transform="translate(104 10) rotate(-8 27 25)">
            <path d="M0 13L60 0L33 46L21 26L0 13" fill="#ffcb30" />
            <path d="M21 26L60 0L14 21L17 34Z" fill="#f59a0a" />
            <path d="M17 34L21 26L25 31Z" fill="#be7014" />
            <path d="M0 13L60 0L14 21Z" fill="#ffe279" />
          </g>
        </svg>
        <main className={styles.content}>
          <StoryArt image={image} guide={guide} enabled={enabled} />
          <p className={styles.text}>
            {phrases.map((part, i) => (
              <span key={i} className={playing && highlight === i ? styles.lit : undefined}>
                {part}{" "}
              </span>
            ))}
          </p>
        </main>
        <footer className={styles.actions}>
          <button
            className={styles.back}
            aria-label="Previous page"
            disabled={page === 0}
            aria-busy={waiting === "back"}
            onClick={onBack}
          >
            {waiting === "back" ? (
              <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
            ) : (
              <ChevronLeft aria-hidden="true" />
            )}
            <span>Back</span>
          </button>
          <button
            className={styles.listen}
            onClick={() => {
              setHighlight(-1);
              void narration.toggle(text, key, follow);
            }}
          >
            {playing ? (
              <Square fill="currentColor" aria-hidden="true" />
            ) : (
              <Volume2 aria-hidden="true" />
            )}
            {playing ? "Stop" : "Listen"}
          </button>
          <button className={styles.next} onClick={onNext} aria-busy={waiting === "next"}>
            {last ? "Done" : "Next"}
            {waiting === "next" ? (
              <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}
