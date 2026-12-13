import { BreakFilm } from "../BreakFilm";
import { useEffect } from "react";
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
  const poses = [1, 2, 3, 4].map((index) => resolveBreakArt(`dance-daria-${index}`));
  useEffect(() => {
    if (DANCE_SONG_URL) {
      const audio = new Audio(DANCE_SONG_URL);
      audio.volume = 0.7;
      void audio.play().catch(() => undefined);
      const pause = () => {
        if (document.hidden) audio.pause();
      };
      document.addEventListener("visibilitychange", pause);
      return () => {
        document.removeEventListener("visibilitychange", pause);
        audio.pause();
      };
    }
  }, []);
  useEffect(() => {
    if (secondsLeft === DURATIONS.creative / 2) cheer(COPY.danceHalfway);
  }, [secondsLeft, cheer]);

  return (
    <BreakFilm
      url={dariaDanceVideo.url}
      poses={poses.some(Boolean) ? poses : [dariaFallback]}
      label="Daria dancing"
    />
  );
}
