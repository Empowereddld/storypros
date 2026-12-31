import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { BookOpen, Play } from "lucide-react";
import { STORY_TITLE } from "@/data/landingContent";
import poster from "@/assets/landing/paper-cut-cover.webp";
import film from "@/assets/landing/dan-and-the-paper-cut.mp4";
import styles from "./LandingPage.module.css";

type PreviewProps = { ref: Ref<() => boolean> };

function StoryFilm({ ref }: PreviewProps) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  useImperativeHandle(ref, () => play);

  function play() {
    const video = player.current;
    if (!video) return false;
    setStarted(true);
    // Start inside the tap handler for iOS. Keep native controls if playback is blocked.
    void video.play().catch(() => {
      if (video.error) setFailed(true);
    });
    video.scrollIntoView({ block: "center" });
    video.focus({ preventScroll: true });
    return true;
  }

  if (failed) {
    return (
      <div className={styles.filmError} role="status">
        <p>The video couldn’t play here.</p>
        <a href={film}>Open the video</a>
      </div>
    );
  }

  return (
    <>
      {/* The production includes open captions throughout. */}
      <video
        ref={player}
        className={styles.film}
        src={film}
        poster={poster}
        aria-label={STORY_TITLE}
        preload="none"
        playsInline
        controls={started}
        tabIndex={started ? 0 : -1}
        onError={() => setFailed(true)}
      />
      {!started && (
        <button
          type="button"
          className={styles.cover}
          onClick={play}
          aria-label={"Play " + STORY_TITLE + " (50 seconds)"}
        >
          <span>
            <Play aria-hidden="true" fill="currentColor" />
          </span>
          <small aria-hidden="true">0:50</small>
        </button>
      )}
    </>
  );
}

export function LandingStoryPreview({ ref }: PreviewProps) {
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
            <StoryFilm ref={ref} />
          </div>
        </div>
      </div>
      <svg
        className={styles.wave}
        data-fill="canvas"
        viewBox="0 0 1200 45"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 19C290 70 501 8 756 6S1080 29 1200 22V45H0Z" fill="currentColor" />
      </svg>
    </section>
  );
}
