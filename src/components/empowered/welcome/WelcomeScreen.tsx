import { useEffect, useRef, useState } from "react";
import { BookPlaneMark } from "../StoryProsBrand";
import { ArrowRight, ChevronRight } from "lucide-react";
import logo from "@/assets/story-pros-logo.png";
import friends from "@/assets/dan-daria-airplane.webp";
import wavingDaria from "@/assets/daria-waving.webp";
import { hasSeenIntro } from "@/lib/introSeen";
import { FINISH, welcomeArtwork } from "./welcomeArtwork";
import styles from "./WelcomeScreen.module.css";

type Phase = "loading" | "playing" | "ready" | "fallback";

interface WelcomeScreenProps {
  onComplete: () => void;
  needsProfile: boolean;
}

export function WelcomeScreen({ onComplete, needsProfile }: WelcomeScreenProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const scene = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const playing = phase === "loading" || phase === "playing";

  useEffect(() => {
    const host = scene.current!;
    const surface = canvas.current!;
    const skipButton = skip.current!;
    const context = surface.getContext("2d", { alpha: false });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const [brand, dan, daria] = host.querySelectorAll("img");
    let draw: ReturnType<typeof welcomeArtwork> | undefined;
    // Begin on the open book so there is artwork on the very first frame.
    const lead = 0.38;
    let elapsed = lead;
    let raf = 0;
    let disposed = false;

    function finish() {
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      elapsed = FINISH;
      draw?.(elapsed);
      setPhase(draw ? "ready" : "fallback");
      if (document.activeElement === skipButton) {
        requestAnimationFrame(() => start.current?.focus({ preventScroll: true }));
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && elapsed < FINISH) finish();
    }
    function onMotionChange() {
      if (motion.matches) finish();
    }
    function fit() {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height || !context) return;
      // Cap the backing store on high-density tablets.
      const scale = Math.min(
        window.devicePixelRatio || 1,
        3,
        Math.sqrt(3400000 / (width * height)),
      );
      surface.width = Math.round(width * scale);
      surface.height = Math.round(height * scale);
      context.imageSmoothingQuality = "high";
      draw = welcomeArtwork(context, brand, dan, daria, host);
      draw(elapsed);
    }

    // Slow downloads or missing artwork must never prevent profile setup.
    const timeout = window.setTimeout(finish, 2500);
    const observer = new ResizeObserver(fit);
    const prepare = async () => {
      if (!context) return finish();
      await Promise.all([brand.decode(), dan.decode(), daria.decode()]);
      if (disposed || elapsed === FINISH) return;
      window.clearTimeout(timeout);
      // A skip or timeout during loading must not restart the animation.
      if (motion.matches || hasSeenIntro()) elapsed = FINISH;
      fit();
      observer.observe(host);
      if (elapsed === FINISH) {
        setPhase("ready");
        return;
      }

      setPhase("playing");
      const begin = performance.now();
      function tick(now: number) {
        elapsed = Math.min(lead + (FINISH - lead) * ((now - begin) / (FINISH * 1000)), FINISH);
        if (elapsed >= FINISH) return finish();
        draw?.(elapsed);
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    };
    skipButton.addEventListener("click", finish);
    window.addEventListener("keydown", onKeyDown);
    motion.addEventListener("change", onMotionChange);
    void prepare().catch(() => {
      if (!disposed) finish();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      observer.disconnect();
      skipButton.removeEventListener("click", finish);
      window.removeEventListener("keydown", onKeyDown);
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <main ref={scene} className={styles.scene} data-phase={phase}>
      <canvas
        ref={canvas}
        role="img"
        aria-hidden={phase !== "ready"}
        aria-label="Dan holds up a yellow paper airplane and Daria smiles and waves hello."
      />
      {phase === "loading" && (
        <div role="status" className={styles.preparing}>
          <BookPlaneMark />
          <span className="sr-only">Loading Story Pros…</span>
        </div>
      )}
      <img src={logo} alt="" hidden />
      <img src={friends} alt="" hidden />
      <img src={wavingDaria} alt="" hidden />
      <button
        ref={skip}
        hidden={!playing}
        type="button"
        aria-label="Skip to the welcome screen"
        className={styles.skip}
      >
        <span>
          Skip <ChevronRight aria-hidden="true" />
        </span>
      </button>
      <div className={styles.copy}>
        <h1>
          Welcome to{" "}
          <span>
            Story Pros!
            <svg viewBox="0 0 250 26" fill="none" aria-hidden="true">
              <path pathLength="1" d="M 6 17 Q 106 -4 242 12" />
            </svg>
          </span>
        </h1>
        <p>
          Tell stories with <strong>Dan and Daria</strong>.
        </p>
        <button
          ref={start}
          type="button"
          className={styles.start}
          data-profile={needsProfile}
          onClick={onComplete}
          disabled={playing}
        >
          {needsProfile ? "Set up my child’s profile" : "Let’s Get Started!"}
          <ArrowRight aria-hidden="true" strokeWidth={2.8} />
        </button>
      </div>
    </main>
  );
}
