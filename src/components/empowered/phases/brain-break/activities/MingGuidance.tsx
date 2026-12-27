import type { ReactNode } from "react";
import { ArrowRight, ChevronRight, Play, RotateCcw, Sparkle } from "lucide-react";
import wave from "@/assets/brain-breaks/ming-wave.webp";
import inhale from "@/assets/brain-breaks/ming-breathe.webp";
import exhale from "@/assets/brain-breaks/ming-exhale.webp";
import "./jumping-jacks.css";

export function MingWelcome({
  greeting,
  speaker,
  watch,
  friend,
}: {
  greeting: string;
  speaker: ReactNode;
  watch: () => void;
  friend?: string;
}) {
  return (
    <div className="mj-intro">
      <div className="mj-wave">
        <div>
          <img src={wave} alt="Ming waves hello" />
        </div>
        {friend && <img className="mj-friend" src={friend} alt="" />}
        {[0, 1, 2].map((i) => (
          <Sparkle key={i} aria-hidden fill="currentColor" />
        ))}
      </div>
      <div className="mj-say">
        <div className="mj-speech">
          <h2>{greeting}</h2>
          <p>Watch me first.</p>
          {speaker}
        </div>
        <button type="button" className="mj-btn mj-go" onClick={watch}>
          <Play fill="currentColor" /> Watch Ming
        </button>
      </div>
    </div>
  );
}

type Pose = { image: string; first: string; second?: string };
export function MingSteps({ poses, beat }: { poses: Pose[]; beat: number }) {
  let nextBeat = 0;
  return (
    <div className="mj-steps">
      {poses.map(({ image, first, second }, i) => {
        const start = nextBeat;
        nextBeat += second ? 2 : 1;
        return (
          <div
            className="mj-step"
            key={first}
            data-cued={(beat >= start && beat < nextBeat) || undefined}
          >
            <div className="mj-pose">
              <img src={image} alt="" />
            </div>
            <span className="mj-number">{i + 1}</span>
            <p>
              <strong data-lit={beat === start || undefined}>{first}</strong>
              {second && <span data-lit={beat === start + 1 || undefined}>{second}</span>}
            </p>
          </div>
        );
      })}
      <span className="mj-arrow" aria-hidden>
        <ArrowRight />
      </span>
    </div>
  );
}

export function MingBreath({
  beat,
  repeat,
  finish,
}: {
  beat: number;
  repeat: () => void;
  finish: () => void;
}) {
  const title = ["Let’s slow down.", "Breathe in.", "Breathe out.", "Nice and easy."][beat];
  return (
    <div className="mj-coach" data-beat={beat}>
      <div className="mj-breathe" aria-hidden>
        <div className="mj-halo" />
        <div className="mj-person">
          <img src={inhale} alt="" hidden={beat === 2} />
          <img src={exhale} alt="" hidden={beat !== 2} />
        </div>
      </div>
      <div className="mj-say">
        <div className="mj-words" aria-live="polite" aria-atomic="true">
          <h2>{title}</h2>
          {beat === 0 && <p>Take a deep breath with me.</p>}
        </div>
        <div className="mj-options">
          {beat === 3 ? (
            <>
              <button type="button" className="mj-btn mj-go" onClick={finish}>
                Continue <ChevronRight />
              </button>
              <button type="button" className="mj-btn mj-link" onClick={repeat}>
                <RotateCcw /> One more breath
              </button>
            </>
          ) : (
            <button type="button" className="mj-btn mj-link" onClick={finish}>
              Skip this breath <ChevronRight />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
