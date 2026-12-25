import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Play, RotateCcw, X } from "lucide-react";
import { PATHWAY, STORY_ID, STORY_TITLE } from "@/data/landingContent";
import { resolveStoryImage } from "@/services/storyImages";
import poster from "@/assets/landing/paper-cut-cover.webp";
import styles from "./LandingPage.module.css";

/** Three scenes from the free story. This walkthrough runs without a child profile or saved progress. */
export function LandingStoryPreview() {
  const [step, setStep] = useState<number | null>(null);
  const [isOpen, setOpen] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const index = step ?? 0;
  const scene = PATHWAY[index];
  const last = index === PATHWAY.length - 1;

  function open() {
    setStep(index);
    setOpen(true);
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  }
  function close() {
    setStep(null);
    setOpen(false);
    requestAnimationFrame(() => cover.current?.focus({ preventScroll: true }));
  }
  function move(delta: number) {
    const target = Math.max(0, index + delta) % PATHWAY.length;
    setStep(target);
    if (target === 0) next.current?.focus({ preventScroll: true });
  }

  return (
    <section id="how-it-works" aria-labelledby="peek-heading" className={styles.peek}>
      <div className={styles.wrap}>
        <div className={styles.overview}>
          <p className={styles.eyebrow}>
            <BookOpen aria-hidden="true" /> How it works
          </p>
          <h2 id="peek-heading">
            Take a peek inside{" "}
            <span>
              <em>Story Pros</em>
            </span>
          </h2>
          <p>
            See how one story guides children through listening, vocabulary, understanding, and
            retelling.
          </p>
        </div>
        <div id="in-action" className={styles.cinema}>
          <div className={styles.frame}>
            {!isOpen ? (
              <button
                type="button"
                ref={cover}
                className={styles.cover}
                onClick={open}
                aria-label={"Explore three scenes from " + STORY_TITLE}
              >
                <img src={poster} width={1220} height={687} alt="" loading="lazy" />
                <span>
                  <Play aria-hidden="true" fill="currentColor" />
                </span>
              </button>
            ) : (
              <div
                className={styles.scenes}
                role="group"
                aria-label={STORY_TITLE}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight") move(1);
                  else if (event.key === "ArrowLeft") move(-1);
                  else if (event.key === "Escape") close();
                  else return;
                  event.preventDefault();
                }}
                onTouchStart={(event) => {
                  const first = event.touches[0];
                  touch.current =
                    event.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
                }}
                onTouchEnd={(event) => {
                  const start = touch.current;
                  if (!start) return;
                  touch.current = null;
                  const end = event.changedTouches[0];
                  const dx = end.clientX - start.x;
                  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.4)
                    move(dx < 0 ? 1 : -1);
                }}
              >
                <img src={resolveStoryImage(STORY_ID, scene.image) ?? poster} alt={scene.alt} />
                <button
                  className={styles.close}
                  type="button"
                  aria-label="Close story preview"
                  onClick={close}
                >
                  <X aria-hidden="true" />
                </button>
                <div className={styles.caption}>
                  <div aria-live="polite" aria-atomic="true">
                    <small>
                      {STORY_TITLE} · {index + 1} of {PATHWAY.length}
                    </small>
                    <p>{scene.question}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Previous scene"
                    disabled={index === 0}
                    onClick={() => move(-1)}
                  >
                    <ArrowLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    ref={next}
                    aria-label={last ? "Start again" : "Next scene"}
                    onClick={() => move(1)}
                  >
                    {last ? <RotateCcw aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <ol className={styles.steps}>
          {PATHWAY.map(({ title, body }, i) => (
            <li key={title}>
              <button
                type="button"
                aria-expanded={step === i}
                aria-controls={"pathway-" + i}
                onClick={() => {
                  if (step === i) {
                    setOpen(false);
                    setStep(null);
                  } else setStep(i);
                }}
              >
                <span>{i + 1}</span> {title} <ChevronDown aria-hidden="true" />
              </button>
              <p hidden={step !== i} id={"pathway-" + i}>
                {body}
              </p>
            </li>
          ))}
        </ol>
      </div>
      <svg
        className={styles.wave}
        data-fill="cream"
        viewBox="0 0 1200 45"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 19C290 70 501 8 756 6S1080 29 1200 22V45H0Z" fill="currentColor" />
      </svg>
    </section>
  );
}
