import { useEffect, useState } from "react";
import dariaFallback from "@/assets/daria-solo.png";
import { BreakShell } from "../BreakShell";
import { CHOICE_CARDS, COPY, DURATIONS, DANCE_SONG_URL } from "../config";
import { resolveBreakArt } from "../breakArt";

export function DanceParty({ onDone, ttsSpeed = "normal" }: { onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  return (
    <BreakShell title={CHOICE_CARDS.dance.label} titleAudioText={CHOICE_CARDS.dance.label} buddy="daria" layout="centre" seconds={DURATIONS.creative} onDone={onDone} ttsSpeed={ttsSpeed}>
      {({ secondsLeft, cheer }) => <DariaDance secondsLeft={secondsLeft} cheer={cheer} />}
    </BreakShell>
  );
}

function DariaDance({ secondsLeft, cheer }: { secondsLeft: number; cheer: (line?: string) => void }) {
  const [pose, setPose] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);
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
    if (reducedMotion || !hasPoses) return;
    const interval = window.setInterval(() => setPose((current) => current === 4 ? 1 : current + 1), 500);
    return () => window.clearInterval(interval);
  }, [reducedMotion, hasPoses]);

  useEffect(() => {
    if (secondsLeft === DURATIONS.creative / 2) cheer(COPY.danceHalfway);
  }, [secondsLeft, cheer]);

  const image = hasPoses ? poses[pose - 1] ?? poses.find(Boolean) : dariaFallback;
  return <img src={image ?? dariaFallback} alt="Daria dancing" className={`h-[min(54vh,380px)] w-auto max-w-full object-contain ${!hasPoses && !reducedMotion ? "motion-safe:animate-wiggle" : ""}`} />;
}
