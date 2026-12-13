import { useCover } from "@/hooks/useCover";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { CheckCircle2, Hand, Heart, MapPin, TriangleAlert, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { highlightConnective } from "@/lib/highlightConnective";
import type { StoryElement, StoryPhaseProps } from "@/types/story";
import { resolveStoryImage } from "@/services/storyImages";
import { saveData } from "@/lib/motion";
import { StoryArt } from "../StoryArt";
import { TactileButton } from "../TactileButton";
import { StoryProsLogo } from "../StoryProsBrand";
import { ChevronRightIcon, PaperPlaneIcon } from "../StoryProsUi";
import { ProgressHeader } from "./ProgressHeader";
import { useListen } from "./ListenButton";
import { AudioButton } from "../AudioButton";
import { useDevSubSteps } from "./DevPhaseNav";
import { earnCoins } from "@/services/coins";
import { COIN_ECONOMY } from "@/services/coinEconomy";

const ELEMENT_LABELS: Record<StoryElement, string> = {
  character: "Character",
  place: "Place",
  problem: "Problem",
  emotion: "Feeling",
  action: "Action",
  result: "Result",
};

const ELEMENT_ICONS: Record<StoryElement, ComponentType<{ className?: string }>> = {
  character: User,
  place: MapPin,
  problem: TriangleAlert,
  emotion: Heart,
  action: Hand,
  result: CheckCircle2,
};

// Decode the next scene before committing the caption, cue and checkpoint.
// A stalled network must never hold page controls or a save hostage.
function prepare(url: string) {
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => undefined);
}

interface ReaderProps extends StoryPhaseProps {
  initialPage?: number;
  onPage?: (page: number) => void;
}

export function StorySlidesPhase({
  storyData,
  onComplete,
  onClose,
  ttsSpeed = "normal",
  initialPage = 0,
  onPage,
}: ReaderProps) {
  const slides = storyData.slides;
  const [page, setPage] = useState(initialPage < slides.length ? initialPage : 0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useDevSubSteps(
    slides.length,
    page,
    (i) => {
      abort();
      cancel();
      setPage(i);
    },
    "page",
  );
  const current = slides[page];
  const slideImg = resolveStoryImage(storyData.id, current.image);
  const scene = useCover(slideImg);
  const ElementIcon = ELEMENT_ICONS[current.story_element] ?? User;
  const elementLabel = ELEMENT_LABELS[current.story_element];
  const isLast = page === slides.length - 1;
  const progress = ((page + 1) / slides.length) * 100;
  const { supported, isPlaying, toggle, cancel, audible } = useListen(ttsSpeed);

  const intent = useRef(0);
  const pending = useRef<number | null>(null);
  const timeout = useRef<number | undefined>(undefined);
  const preload = useRef<{ src: string; ready: Promise<unknown> } | null>(null);
  const [waiting, setWaiting] = useState(false);
  function abort() {
    intent.current++;
    pending.current = null;
    clearTimeout(timeout.current);
  }
  useEffect(() => () => abort(), []);
  async function goto(next: number) {
    if (pending.current === next) return;
    abort();
    cancel();
    const id = intent.current;
    const url = resolveStoryImage(storyData.id, slides[next].image);
    if (url) {
      pending.current = next;
      setWaiting(true);
      const ready = preload.current?.src === url ? preload.current.ready : prepare(url);
      await Promise.race([
        ready,
        new Promise<void>((resolve) => {
          timeout.current = window.setTimeout(resolve, 1400);
        }),
      ]);
      if (id !== intent.current) return;
      clearTimeout(timeout.current);
    }
    cancel();
    pending.current = null;
    setWaiting(false);
    setPage(next);
    onPage?.(next);
    if (scroll.current) scroll.current.scrollTop = 0;
  }
  useEffect(() => {
    const next = resolveStoryImage(storyData.id, slides[page + 1]?.image);
    if (!next || saveData()) return;
    const timer = window.setTimeout(() => {
      preload.current = { src: next, ready: prepare(next) };
    }, 100);
    return () => clearTimeout(timer);
  }, [page, slides, storyData.id]);

  function handleBack() {
    if (pending.current !== null) {
      abort();
      setWaiting(false);
      return;
    }
    if (page > 0) void goto(page - 1);
  }

  function handleNext() {
    if (pending.current !== null) return;
    if (isLast) {
      cancel();
      earnCoins({
        storyId: storyData.id,
        activity: "read-listen",
        amount: COIN_ECONOMY["read-listen"].completion,
        label: "Story read!",
      });
      onComplete({
        phase: "slides",
        attempts: [],
        first_attempt_accuracy: 1,
        completed: true,
      });
    } else {
      goto(page + 1);
    }
  }

  return (
    <div
      className="reader-stage"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
        if (event.key === "ArrowLeft") handleBack();
        if (event.key === "ArrowRight" && !isLast) handleNext();
      }}
    >
      <div className="reader-top">
        <StoryProsLogo layout="row" size="md" className="hidden lg:flex" />
        <ProgressHeader
          progress={progress}
          segments={slides.length}
          label={`${page + 1}/${slides.length}`}
          onClose={() => {
            abort();
            cancel();
            onClose();
          }}
        />
      </div>
      <div className="reader-scroll" ref={scroll}>
        <article className="reader-book spread" data-element={current.story_element}>
          <div
            ref={scene}
            aria-busy={waiting}
            className="scene-picture"
            onTouchStart={(e) => {
              const t = e.touches[0];
              touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!start || e.touches.length) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) < Math.max(54, Math.abs(dy) * 1.5)) return;
              if (dx > 0) handleBack();
              else if (!isLast) handleNext();
            }}
          >
            {slideImg ? (
              <StoryArt
                key={slideImg}
                src={slideImg}
                className="page-art"
                draggable={false}
                fetchPriority="high"
                onLoad={(e) => {
                  e.currentTarget.dataset.ready = "true";
                }}
              />
            ) : (
              <PaperPlaneIcon className="h-16 w-16 text-primary" />
            )}
          </div>
          <div className="reader-panel">
            <div className="reader-cue flex items-center gap-2">
              <span className="element-tag">
                <ElementIcon className="h-5 w-5" />
                {elementLabel}
              </span>
              {supported && (
                <AudioButton
                  size="md"
                  tone="quiet"
                  playing={isPlaying("element")}
                  onClick={() => toggle(elementLabel, "element")}
                  text={elementLabel}
                />
              )}
            </div>
            <div data-speaking={audible === "sentence"} className="reader-voice">
              {supported && (
                <AudioButton
                  size="lg"
                  tone="primary"
                  playing={isPlaying("sentence")}
                  onClick={() => toggle(current.text, "sentence")}
                  ariaLabel="Listen to this page"
                />
              )}
              <p aria-live="polite" aria-atomic="true">
                <span key={page}>
                  {highlightConnective(current.text, storyData.target_connective)}
                </span>
              </p>
            </div>
            <div className="reader-pager flex items-center gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={page === 0 && !waiting}
                aria-label="Previous page"
                className={cn(
                  "press-pop grid size-14 shrink-0 place-items-center rounded-full bg-accent text-primary",
                  page === 0 && "opacity-40",
                )}
              >
                <ChevronRightIcon className="h-6 w-6 rotate-180" />
              </button>
              <TactileButton onClick={handleNext} className="flex-1">
                {isLast ? "Done" : "Next"}
                <ChevronRightIcon className="h-5 w-5 text-secondary" />
              </TactileButton>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
