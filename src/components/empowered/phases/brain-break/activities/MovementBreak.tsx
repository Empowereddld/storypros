import { useEffect, useState } from "react";
import { useMedia } from "../../../village/useMedia";
import { BreakShell } from "../BreakShell";
import { COPY, DURATIONS, type Move } from "../config";
import { resolveBreakArt } from "../breakArt";
import { JumpingJacks } from "./JumpingJacks";
import frogHopsVideo from "@/assets/brain-breaks/videos/ming_frog_hops.mp4.asset.json";

const MOVE_VIDEOS: Record<string, string> = {
  "frog-hop": frogHopsVideo.url,
};

export function MovementBreak({
  move,
  ttsSpeed = "normal",
  onDone,
  guided = false,
  reduce = false,
  automatic,
  onRestart,
}: {
  move: Move;
  ttsSpeed?: "slow" | "normal" | "fast";
  onDone: () => void;
  guided?: boolean;
  reduce?: boolean;
  automatic?: boolean;
  onRestart?: () => void;
}) {
  if (move.id === "jumping-jacks") {
    return (
      <JumpingJacks
        automatic={automatic}
        ttsSpeed={ttsSpeed}
        onDone={onDone}
        onRestart={onRestart}
      />
    );
  }
  const title = guided
    ? move.label
    : `Let's do ${move.label.replace(" with Ming", "").toLowerCase()}!`;
  return (
    <BreakShell
      title={title}
      titleAudioText={title}
      buddy="ming"
      startImage={resolveBreakArt(`break-ming-${move.id}`) ?? undefined}
      layout="centre"
      seconds={DURATIONS.movement}
      onDone={onDone}
      ttsSpeed={ttsSpeed}
      guide={
        guided ? { instruction: "Hop with Ming, sit and tap your feet, or just watch." } : undefined
      }
    >
      {(timer) => <MovementPlay move={move} guided={guided} reduce={reduce} {...timer} />}
    </BreakShell>
  );
}

function MovementPlay({
  move,
  running,
  secondsLeft,
  guided,
  reduce,
}: {
  move: Move;
  running: boolean;
  secondsLeft: number;
  guided: boolean;
  reduce: boolean;
}) {
  const [pose, setPose] = useState(1);
  const [videoFailed, setVideoFailed] = useState(false);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  const showVideo = MOVE_VIDEOS[move.id] && !(guided && (videoFailed || reduce || reducedMotion));
  const firstPose = resolveBreakArt(`move-${move.id}-1`);
  const secondPose = resolveBreakArt(`move-${move.id}-2`);
  const hasTwoPoses = Boolean(firstPose && secondPose);

  useEffect(() => {
    if (showVideo || !running || reducedMotion || reduce || !hasTwoPoses) return;
    const interval = window.setInterval(() => setPose((current) => (current === 1 ? 2 : 1)), 600);
    return () => window.clearInterval(interval);
  }, [running, reducedMotion, reduce, hasTwoPoses, showVideo]);

  const poseImage = pose === 1 ? firstPose : secondPose;
  const encouraging = secondsLeft > DURATIONS.movement / 2 ? COPY.movementEarly : COPY.movementLate;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-center">
      {showVideo ? (
        <video
          src={MOVE_VIDEOS[move.id]}
          poster={firstPose ?? undefined}
          autoPlay={!reducedMotion}
          loop
          muted
          playsInline
          onError={() => setVideoFailed(true)}
          aria-label={`Ming showing ${move.label.replace(" with Ming", "")}`}
          className="h-[min(52vh,360px)] w-auto max-w-full object-contain mix-blend-multiply"
        />
      ) : poseImage ? (
        <img
          key={poseImage}
          src={poseImage}
          alt={`Ming showing ${move.label.replace(" with Ming", "")}`}
          className="h-[min(48vh,300px)] w-auto max-w-full object-contain"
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
        <p className="mt-4 font-display text-2xl font-extrabold text-primary">
          {guided ? "Hop, tap your feet, or watch." : encouraging}
        </p>
      )}
    </div>
  );
}
