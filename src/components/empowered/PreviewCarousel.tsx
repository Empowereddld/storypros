import reading from "@/assets/dan-daria-reading.webp";
import thinking from "@/assets/dan-daria-thinking.webp";
import surprised from "@/assets/dan-daria-surprised.webp";
import airplane from "@/assets/dan-daria-airplane.webp";
import friends from "@/assets/dan-daria-highfive.webp";
import { previews } from "@/edition/previewAssets";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PreviewSlide {
  label: string;
  caption: string;
  /** Final Story Pros screenshot. Placeholder surface shows until set. */
  image?: string;
}

const SLIDES: PreviewSlide[] = [
  {
    label: "Read & Listen",
    caption: "Read or listen to a short story, one page at a time.",
    image: previews.read,
  },
  {
    label: "Story Words",
    caption: "Learn important words in context, not just definitions.",
    image: previews.words,
  },
  {
    label: "Check Understanding",
    caption: "Answer supported questions and build understanding.",
    image: previews.ask,
  },
  {
    label: "Put It in Order & Retell",
    caption: "Organize the story, then retell it in your own words.",
    image: previews.order,
  },

  {
    label: "Connect It to You",
    caption: "Connect the story to something from your own life.",
    image: previews.connect,
  },
];

export function PreviewCarousel() {
  const [index, setIndex] = useState(0);
  const origin = useRef<React.Touch | null>(null);

  const go = (next: number) => setIndex((next + SLIDES.length) % SLIDES.length);
  const slide = SLIDES[index];
  const fallback = [reading, surprised, thinking, airplane, friends][index];

  return (
    <div
      className="story-preview mt-8 flex flex-col items-center"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
        <ArrowButton
          direction="prev"
          onClick={() => go(index - 1)}
          className="hidden sm:inline-flex"
        />

        <div
          className="w-full max-w-[720px]"
          onTouchStart={(e) => {
            origin.current = e.touches.length === 1 ? e.touches[0] : null;
          }}
          onTouchEnd={(e) => {
            if (!origin.current || e.touches.length) return;
            const delta = e.changedTouches[0].clientX - origin.current.clientX;
            const dy = e.changedTouches[0].clientY - origin.current.clientY;
            if (Math.abs(delta) > Math.max(40, Math.abs(dy) * 1.3))
              go(index + (delta < 0 ? 1 : -1));
            origin.current = null;
          }}
        >
          <div className="relative rounded-[22px] border-[8px] border-ink/85 bg-cream shadow-[0_22px_50px_-16px_rgba(28,28,21,0.35)]">
            <div className="overflow-hidden rounded-[14px] bg-card">
              {/* Landscape frame — matches the real screenshots once added */}
              <div className="relative aspect-[4/3] w-full">
                {slide.image ? (
                  <img
                    key={slide.label}
                    loading="lazy"
                    width={1024}
                    height={768}
                    src={slide.image}
                    onError={({ currentTarget }) => {
                      if (currentTarget.getAttribute("src") !== fallback)
                        currentTarget.src = fallback;
                    }}
                    alt={slide.label}
                    className="preview-page absolute inset-0 h-full w-full object-contain"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-accent/35 px-8">
                    <p className="text-center text-sm font-extrabold uppercase tracking-[0.14em] text-primary/70">
                      {slide.label}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <ArrowButton
          direction="next"
          onClick={() => go(index + 1)}
          className="hidden sm:inline-flex"
        />
      </div>

      {/* Caption */}
      <p
        aria-live="polite"
        aria-atomic="true"
        className="mt-6 min-h-[52px] max-w-md text-center text-base font-medium leading-relaxed text-ink-soft"
      >
        <span className="mb-1 block text-sm font-extrabold text-primary">{slide.label}</span>
        {slide.caption}
      </p>

      {/* Controls: dots always, arrows on mobile too */}
      <div className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-2">
        <ArrowButton direction="prev" onClick={() => go(index - 1)} className="sm:hidden" />
        <div className="flex items-center">
          {SLIDES.map((s, i) => (
            <button
              key={s.label}
              onClick={() => setIndex(i)}
              aria-label={`Show ${s.label}`}
              aria-current={i === index}
              className="grid h-11 w-8 place-items-center min-[375px]:w-9 sm:w-11"
            >
              <span
                className={cn(
                  "h-2.5 rounded-full transition-all",
                  i === index ? "w-7 bg-primary" : "w-2.5 bg-primary/25 hover:bg-primary/40",
                )}
              />
            </button>
          ))}
        </div>
        <ArrowButton direction="next" onClick={() => go(index + 1)} className="sm:hidden" />
      </div>
    </div>
  );
}

function ArrowButton({
  direction,
  onClick,
  className,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  className?: string;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "prev" ? "Previous screen" : "Next screen"}
      className={cn(
        "press-pop inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-primary/30 bg-card text-primary transition-colors hover:bg-primary/5",
        className,
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
