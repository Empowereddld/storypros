import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import logo from "@/assets/story-pros-logo.png";
import friends from "@/assets/dan-daria-airplane.webp";
import wavingDaria from "@/assets/daria-waving.webp";
import { hasSeenIntro } from "@/lib/introSeen";
import { FINISH, welcomeArtwork } from "./welcomeArtwork";
import styles from "./WelcomeScreen.module.css";

type Phase = "loading" | "playing" | "ready" | "fallback";

interface WelcomeScreenProps {
  onComplete: (retry: boolean) => void;
  needsProfile: boolean;
  opening: number;
  checkingAccount: boolean;
}

export function WelcomeScreen({
  onComplete,
  needsProfile,
  opening,
  checkingAccount,
}: WelcomeScreenProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [wait, setWait] = useState<"short" | "long" | "stalled">("short");
  const scene = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const playing = phase === "loading" || phase === "playing";
  const busy = opening > 0 || checkingAccount;

  useEffect(() => {
    if (!busy) return;
    setWait("short");
    const message = window.setTimeout(() => setWait("long"), 450);
    const retry = window.setTimeout(() => setWait("stalled"), 9000);
    return () => {
      window.clearTimeout(message);
      window.clearTimeout(retry);
    };
  }, [busy, opening]);

  useLayoutEffect(() => {
    const host = scene.current!;
    const surface = canvas.current!;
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
      // On Back the images are normally cached. Paint the settled scene before
      // the browser can show the beginning of the animation again.
      const images = [brand, dan, daria];
      if (!images.every((image) => image.complete && image.naturalWidth)) {
        await Promise.all(images.map((image) => image.decode()));
      }
      if (disposed || elapsed === FINISH) return;
      window.clearTimeout(timeout);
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
    motion.addEventListener("change", onMotionChange);
    void prepare().catch(() => {
      if (!disposed) finish();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      observer.disconnect();
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  const stalled = busy && wait === "stalled";
  const message = checkingAccount ? "Connecting to Story Pros…" : "Getting the form ready…";
  const waiting = busy && wait === "long";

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
          {/* Hold the open book at the same size and position as the first
              frame of the logo flight while the welcome art decodes. */}
          <svg viewBox="0 0 880 317" aria-hidden="true">
            <g fill="#6a29b1" transform="translate(440 86) scale(1.1) translate(-207 -244)">
              <path d="M0 260 16 226Q120 226 207 303 294 226 398 226L414 260Q305 261 222 313Q207 320 192 313Q109 261 0 260Z" />
              <path d="M26 209 36 180Q136 183 207 292Q278 183 378 180L388 209Q292 211 207 307Q122 211 26 209Z" />
            </g>
          </svg>
          <span className="sr-only">Loading Story Pros…</span>
        </div>
      )}
      <img src={logo} alt="" hidden />
      <img src={friends} alt="" hidden />
      <img src={wavingDaria} alt="" hidden />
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
          type="button"
          className={styles.start}
          data-profile={needsProfile}
          onClick={() => {
            if (stalled && checkingAccount) window.location.reload();
            else onComplete(stalled);
          }}
          disabled={playing || (busy && !stalled)}
          style={checkingAccount && wait === "short" ? { visibility: "hidden" } : undefined}
          aria-busy={busy && !stalled}
        >
          {stalled ? (
            "Try again"
          ) : waiting ? (
            message
          ) : (
            <>
              {needsProfile ? "Set up my child’s profile" : "Let’s Get Started!"}
              <ArrowRight aria-hidden="true" strokeWidth={2.8} />
            </>
          )}
        </button>
        <span className={stalled ? styles.stalled : "sr-only"} role="status">
          {stalled ? "Still connecting to Story Pros" : waiting && message}
        </span>
      </div>
    </main>
  );
}
