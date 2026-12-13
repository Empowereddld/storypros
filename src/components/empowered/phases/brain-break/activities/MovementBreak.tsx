import { BreakFilm } from "../BreakFilm";
import { BreakShell } from "../BreakShell";
import { COPY, DURATIONS, type Move } from "../config";
import { resolveBreakArt } from "../breakArt";
import jumpingJacksVideo from "@/assets/brain-breaks/videos/ming_jumping_jacks.mp4.asset.json";
import frogHopsVideo from "@/assets/brain-breaks/videos/ming_frog_hops.mp4.asset.json";

const MOVE_VIDEOS: Record<string, string> = {
  "jumping-jacks": jumpingJacksVideo.url,
  "frog-hop": frogHopsVideo.url,
};

export function MovementBreak({
  move,
  ttsSpeed = "normal",
  onDone,
}: {
  move: Move;
  ttsSpeed?: "slow" | "normal" | "fast";
  onDone: () => void;
}) {
  return (
    <BreakShell
      title={`Let's do ${move.label.replace(" with Ming", "").toLowerCase()}!`}
      titleAudioText={`Let's do ${move.label.replace(" with Ming", "").toLowerCase()}!`}
      buddy="ming"
      startImage={resolveBreakArt(`break-ming-${move.id}`) ?? undefined}
      layout="centre"
      seconds={DURATIONS.movement}
      onDone={onDone}
      ttsSpeed={ttsSpeed}
    >
      {(timer) => <MovementPlay move={move} {...timer} />}
    </BreakShell>
  );
}

function MovementPlay({
  move,
  running,
  secondsLeft,
}: {
  move: Move;
  running: boolean;
  finished: boolean;
  secondsLeft: number;
  cheer: (line?: string) => void;
}) {
  const firstPose = resolveBreakArt(`move-${move.id}-1`);
  const secondPose = resolveBreakArt(`move-${move.id}-2`);
  const encouraging = secondsLeft > DURATIONS.movement / 2 ? COPY.movementEarly : COPY.movementLate;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-center">
      <BreakFilm
        url={MOVE_VIDEOS[move.id]}
        poses={[firstPose, secondPose]}
        label={`Ming showing ${move.label.replace(" with Ming", "")}`}
        emoji={move.emoji}
      />
      {running && (
        <p className="mt-4 font-display text-2xl font-extrabold text-primary">{encouraging}</p>
      )}
    </div>
  );
}
