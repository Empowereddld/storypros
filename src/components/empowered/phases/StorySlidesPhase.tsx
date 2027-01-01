import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
} from "react";
import { CheckCircle2, Hand, Heart, LoaderCircle, MapPin, TriangleAlert, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { highlightConnective } from "@/lib/highlightConnective";
import type { StoryElement, StoryPhaseProps } from "@/types/story";
import { resolveStoryImage } from "@/services/storyImages";
import { TactileButton } from "../TactileButton";
import { Star } from "../StoryProsBrand";
import { ChevronRightIcon } from "../StoryProsUi";
import { ReadAlong } from "../reading/ReadAlong";
import { SlidePicture } from "../reading/StoryArt";
import { guides, PAPER_CUT } from "../reading/paperCut";
import { warmImage } from "../village/roomArt";
import { ProgressHeader } from "./ProgressHeader";
import { useListen } from "./ListenButton";
import { AudioButton } from "../AudioButton";
import { useDevSubSteps } from "./DevPhaseNav";
import { earnCoins } from "@/services/coins";
import { saveCheckpoint, clearCheckpoint } from "@/services/checkpoint";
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

const ELEMENT_COLORS: Record<
  StoryElement,
  { bg: string; text: string; iconBg: string; ring: string }
> = {
  character: {
    bg: "bg-element-character",
    text: "text-element-character-foreground",
    iconBg: "bg-element-character-foreground/20",
    ring: "ring-element-character-foreground/30",
  },
  place: {
    bg: "bg-element-place",
    text: "text-element-place-foreground",
    iconBg: "bg-element-place-foreground/20",
    ring: "ring-element-place-foreground/30",
  },
  problem: {
    bg: "bg-element-problem",
    text: "text-element-problem-foreground",
    iconBg: "bg-element-problem-foreground/20",
    ring: "ring-element-problem-foreground/30",
  },
  emotion: {
    bg: "bg-element-emotion",
    text: "text-element-emotion-foreground",
    iconBg: "bg-element-emotion-foreground/20",
    ring: "ring-element-emotion-foreground/30",
  },
  action: {
    bg: "bg-element-action",
    text: "text-element-action-foreground",
    iconBg: "bg-element-action-foreground/20",
    ring: "ring-element-action-foreground/30",
  },
  result: {
    bg: "bg-element-result",
    text: "text-element-result-foreground",
    iconBg: "bg-element-result-foreground/20",
    ring: "ring-element-result-foreground/30",
  },
};

export function StorySlidesPhase({
  storyData,
  onComplete,
  onClose,
  ttsSpeed = "normal",
  childId,
  phaseData,
}: StoryPhaseProps<{ slideIndex?: number }>) {
  const [page, setPage] = useState(
    Math.min(phaseData?.slideIndex ?? 0, storyData.slides.length - 1),
  );
  const slides = storyData.slides;
  const pending = useRef<(() => void) | null>(null);
  const lastTurn = useRef(-Infinity);
  const [waiting, setWaiting] = useState<"back" | "next" | null>(null);
  useDevSubSteps(
    slides.length,
    page,
    (index) => {
      pending.current?.();
      setWaiting(null);
      setPage(index);
    },
    "page",
  );
  const current = slides[page];
  const slideImg = resolveStoryImage(storyData.id, current.image);
  const ElementIcon = ELEMENT_ICONS[current.story_element] ?? User;
  const elementLabel = ELEMENT_LABELS[current.story_element];
  const elementColors = ELEMENT_COLORS[current.story_element];
  const isLast = page === slides.length - 1;
  const progress = ((page + 1) / slides.length) * 100;
  const narration = useListen(ttsSpeed);
  const { supported, isPlaying, toggle, cancel } = narration;

  // Only prepare the following illustration. Never advance progress or start audio here.
  const nextImage = resolveStoryImage(storyData.id, slides[page + 1]?.image);
  useEffect(() => {
    if (nextImage) warmImage(nextImage);
  }, [nextImage]);
  useLayoutEffect(() => () => pending.current?.(), [childId, storyData.id, page]);

  function turnPage(next: number) {
    function reveal() {
      cancel();
      setPage(next);
      if (childId) {
        if (next > 0) saveCheckpoint(childId, storyData.id, 0, [], next);
        else clearCheckpoint(childId, storyData.id);
      }
    }

    const src = resolveStoryImage(storyData.id, slides[next].image);
    if (!src) return reveal();
    const image = warmImage(src);
    if (image.complete) return reveal();

    // Keep the current picture, clues and words together on a slow connection.
    // After a short wait the new page remains readable even without artwork.
    cancel();
    const hint = window.setTimeout(() => setWaiting(next > page ? "next" : "back"), 450);
    const limit = window.setTimeout(finish, 1800);
    function discard() {
      pending.current = null;
      window.clearTimeout(hint);
      window.clearTimeout(limit);
      image.removeEventListener("load", finish);
      image.removeEventListener("error", finish);
    }
    function finish() {
      if (pending.current !== discard) return;
      discard();
      setWaiting(null);
      reveal();
    }
    pending.current = discard;
    if (image.decode) void image.decode().then(finish, finish);
    else {
      image.addEventListener("load", finish);
      image.addEventListener("error", finish);
    }
  }

  function quit() {
    pending.current?.();
    cancel();
    onClose();
  }

  function canTurn(event: MouseEvent<HTMLButtonElement>) {
    const now = performance.now();
    if (pending.current || (event.detail > 1 && now - lastTurn.current < 380)) return false;
    lastTurn.current = now;
    return true;
  }

  function handleBack(event: MouseEvent<HTMLButtonElement>) {
    if (page > 0 && canTurn(event)) turnPage(page - 1);
  }

  function handleNext(event: MouseEvent<HTMLButtonElement>) {
    if (!canTurn(event)) return;
    if (isLast) {
      cancel();
      const earned = earnCoins({
        storyId: storyData.id,
        activity: "read-listen",
        amount: COIN_ECONOMY["read-listen"].completion,
        label: "Story read!",
      });
      onComplete(
        {
          phase: "slides",
          attempts: [],
          first_attempt_accuracy: 1,
          completed: true,
        },
        earned,
      );
    } else {
      turnPage(page + 1);
    }
  }

  if (storyData.id === PAPER_CUT && guides[page] && slideImg) {
    return (
      <ReadAlong
        story={storyData}
        childId={childId ?? "demo"}
        page={page}
        image={slideImg}
        narration={narration}
        onBack={handleBack}
        onNext={handleNext}
        onClose={quit}
        waiting={waiting}
      />
    );
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-b from-white via-accent/10 to-accent/35" />
        <Star className="absolute left-6 top-40 h-4 w-4 text-secondary/70 animate-sparkle" />
        <Star className="absolute right-6 bottom-40 h-5 w-5 text-primary/25 animate-sparkle" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[600px]">
        <ProgressHeader progress={progress} label={`${page + 1}/${slides.length}`} onClose={quit} />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[600px] flex-1 overflow-y-auto no-scrollbar px-5 pb-6 pt-6">
        <div className="flex w-full flex-col">
          {/* Story element badge — color-coded pill so the grammar label stands out */}
          <div className="mb-4 flex items-center gap-2.5">
            {supported && (
              <AudioButton
                size="sm"
                tone="quiet"
                playing={isPlaying("element")}
                onClick={() => toggle(elementLabel, "element")}
                text={elementLabel}
              />
            )}
            <span
              className={cn(
                "inline-flex items-center gap-2.5 rounded-full pl-1.5 pr-2.5 py-2 shadow-card ring-2 ring-inset",
                elementColors.bg,
                elementColors.text,
                elementColors.ring,
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full",
                  elementColors.iconBg,
                )}
              >
                <ElementIcon className="h-5 w-5" />
              </span>
              <span className="text-sm font-extrabold uppercase tracking-wide">{elementLabel}</span>
            </span>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-[28px] bg-accent shadow-soft">
            <SlidePicture
              key={slideImg}
              image={slideImg}
              alt=""
              className="h-full w-full object-cover object-[center_35%]"
            />
          </div>

          <div className="mt-5 flex min-h-[104px] items-start gap-4 rounded-[26px] bg-card p-4 shadow-soft sm:p-5">
            {supported && (
              <AudioButton
                size="lg"
                tone="primary"
                playing={isPlaying("sentence")}
                onClick={() => toggle(current.text, "sentence")}
                ariaLabel="Listen to this page"
              />
            )}
            <p className="flex-1 pt-1 text-[22px] font-extrabold leading-[1.35] text-primary sm:text-[24px]">
              {highlightConnective(current.text, storyData.target_connective)}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={page === 0}
              aria-busy={waiting === "back"}
              aria-label="Previous page"
              className={cn(
                "press-pop flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-primary/25 bg-card text-primary shadow-card transition-all",
                page === 0 && "pointer-events-none opacity-40",
              )}
            >
              {waiting === "back" ? (
                <LoaderCircle className="motion-safe:animate-spin" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden
                >
                  <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            <TactileButton onClick={handleNext} aria-busy={waiting === "next"} className="flex-1">
              {isLast ? "Done" : "Next"}
              {waiting === "next" ? (
                <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" />
              ) : (
                <ChevronRightIcon className="h-5 w-5 text-secondary" />
              )}
            </TactileButton>
          </div>
        </div>
      </div>
    </div>
  );
}
