import { useEffect, useState } from "react";
import dariaFallback from "@/assets/daria-solo.png";
import { BreakShell } from "../BreakShell";
import { CHOICE_CARDS, COPY, DURATIONS, DANCE_SONG_URL } from "../config";
import { resolveBreakArt } from "../breakArt";
import dariaDanceVideo from "@/assets/brain-breaks/videos/daria_dancing.mp4.asset.json";

export function DanceParty({
  onDone,
  ttsSpeed = "normal",
}: {
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
}) {
  return (
    <BreakShell
      title={CHOICE_CARDS.dance.label}
      titleAudioText={CHOICE_CARDS.dance.label}
      buddy="daria"
      startImage={resolveBreakArt("break-daria-dance") ?? undefined}
      layout="centre"
      seconds={DURATIONS.creative}
      onDone={onDone}
      ttsSpeed={ttsSpeed}
    >
      {({ secondsLeft, cheer }) => <DariaDance secondsLeft={secondsLeft} cheer={cheer} />}
    </BreakShell>
  );
}

function DariaDance({
  secondsLeft,
  cheer,
}: {
  secondsLeft: number;
  cheer: (line?: string) => void;
}) {
  const [pose, setPose] = useState(1);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const poses = [1, 2, 3, 4].map((index) => resolveBreakArt(`dance-daria-${index}`));
  const hasPoses = poses.some(Boolean);

  useEffect(() => {
    if (DANCE_SONG_URL) {
      const audio = new Audio(DANCE_SONG_URL);
      audio.volume = 0.7;
      void audio.play().catch(() => undefined);
      return () => {
        const fade = window.setInterval(() => {
          audio.volume = Math.max(0, audio.volume - 0.1);
          if (audio.volume <= 0.01) {
            window.clearInterval(fade);
            audio.pause();
          }
        }, 60);
      };
    }
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!failed || reducedMotion || !hasPoses) return;
    const interval = window.setInterval(
      () => setPose((current) => (current === 4 ? 1 : current + 1)),
      500,
    );
    return () => window.clearInterval(interval);
  }, [reducedMotion, hasPoses, failed]);

  useEffect(() => {
    if (secondsLeft === DURATIONS.creative / 2) cheer(COPY.danceHalfway);
  }, [secondsLeft, cheer]);

  if (failed || reducedMotion)
    return (
      <img
        className="break-film"
        src={poses[reducedMotion ? 0 : pose - 1] ?? dariaFallback}
        alt="Daria dancing"
      />
    );
  return (
    <video
      onError={() => setFailed(true)}
      src={dariaDanceVideo.url}
      poster={poses[0] ?? dariaFallback}
      autoPlay={!reducedMotion}
      loop
      muted
      playsInline
      aria-label="Daria dancing"
      className="break-film h-[min(56vh,400px)] w-auto max-w-full object-contain mix-blend-multiply"
    />
  );
}
