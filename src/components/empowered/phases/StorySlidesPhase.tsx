import { useEffect, useRef, useState, type ComponentType } from "react";
import { CheckCircle2, Hand, Heart, MapPin, TriangleAlert, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { highlightConnective } from "@/lib/highlightConnective";
import type { StoryElement, StoryPhaseProps } from "@/types/story";
import { resolveStoryImage } from "@/services/storyImages";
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

/** Keep the previously loaded illustration visible until the new one is ready.
 * An out-of-order load cannot replace the current page. */
function PageArt({ src }: { src: string }) {
  const [lastLoaded, setLastLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  return (
    <>
      {lastLoaded && lastLoaded !== src && failed !== src && (
        <img src={lastLoaded} alt="" draggable={false} className="previous-art" />
      )}
      {failed === src ? (
        <PaperPlaneIcon className="h-16 w-16 text-primary" />
      ) : (
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          fetchPriority="high"
          className="page-art"
          onLoad={(event) => {
            event.currentTarget.dataset.ready = "true";
          }}
          onAnimationEnd={() => setLastLoaded(src)}
          onError={() => setFailed(src)}
        />
      )}
    </>
  );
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
  useDevSubSteps(slides.length, page, setPage, "page");
  const current = slides[page];
  const slideImg = resolveStoryImage(storyData.id, current.image);
  const ahead = slides[page + 1]?.image;
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;
    const url = ahead && resolveStoryImage(storyData.id, ahead);
    if (!url || saveData) return;
    const timer = window.setTimeout(() => {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = url;
    }, 320);
    return () => clearTimeout(timer);
  }, [ahead, storyData.id]);
  const ElementIcon = ELEMENT_ICONS[current.story_element] ?? User;
  const elementLabel = ELEMENT_LABELS[current.story_element];
  const isLast = page === slides.length - 1;
  const progress = ((page + 1) / slides.length) * 100;
  const { supported, isPlaying, toggle, cancel } = useListen(ttsSpeed);

  function goto(next: number) {
    cancel();
    setPage(next);
    onPage?.(next);
    if (scroll.current) scroll.current.scrollTop = 0;
  }

  function handleBack() {
    if (page > 0) goto(page - 1);
  }

  function handleNext() {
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
          onClose={onClose}
        />
      </div>
      <div className="reader-scroll" ref={scroll}>
        <article className="reader-book spread" data-element={current.story_element}>
          <div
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
              <PageArt src={slideImg} />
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
            <div className="reader-voice" data-speaking={isPlaying("sentence")}>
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
                disabled={page === 0}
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
