import { useEffect, useState } from "react";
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
  const [pose, setPose] = useState(1);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const firstPose = resolveBreakArt(`move-${move.id}-1`);
  const secondPose = resolveBreakArt(`move-${move.id}-2`);
  const hasTwoPoses = Boolean(firstPose && secondPose);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if ((!failed && MOVE_VIDEOS[move.id]) || !running || reducedMotion || !hasTwoPoses) return;
    const interval = window.setInterval(() => setPose((current) => (current === 1 ? 2 : 1)), 600);
    return () => window.clearInterval(interval);
  }, [running, reducedMotion, hasTwoPoses, failed, move.id]);

  const poseImage = pose === 1 ? firstPose : secondPose;
  const encouraging = secondsLeft > DURATIONS.movement / 2 ? COPY.movementEarly : COPY.movementLate;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-center">
      {!failed && !reducedMotion && MOVE_VIDEOS[move.id] ? (
        <video
          onError={() => setFailed(true)}
          src={MOVE_VIDEOS[move.id]}
          poster={firstPose ?? undefined}
          autoPlay={!reducedMotion}
          loop
          muted
          playsInline
          aria-label={`Ming showing ${move.label.replace(" with Ming", "")}`}
          className="break-film h-[min(52vh,360px)] w-auto max-w-full object-contain mix-blend-multiply"
        />
      ) : poseImage ? (
        <img
          key={poseImage}
          src={poseImage}
          alt={`Ming showing ${move.label.replace(" with Ming", "")}`}
          className="break-film h-[min(48vh,300px)] w-auto max-w-full object-contain"
        />
      ) : (
        <span
          className={`text-[clamp(8rem,30vw,15rem)] leading-none ${reducedMotion ? "" : "motion-safe:animate-bob"}`}
          aria-hidden
        >
          {move.emoji}
        </span>
      )}
      {running && (
        <p className="mt-4 font-display text-2xl font-extrabold text-primary">{encouraging}</p>
      )}
    </div>
  );
}
