import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Pause, Sparkle, Volume2, VolumeX, X } from "lucide-react";
import thinking from "@/assets/dan-daria-thinking.webp";
import ready from "@/assets/brain-breaks/break-refocus-dan-daria.webp";
import restingSun from "./resting-sun.svg";
import type { StoryPhaseProps } from "@/types/story";
import { useVillageSettings } from "../../village/useVillageSettings";
import { ListenButton, useListen } from "../ListenButton";
import type { BreakChoice } from "./ChooseStage";
import { LegacyActivityStage } from "./LegacyActivityStage";
import { MovementBreak } from "./activities/MovementBreak";
import { resolveBreakArt } from "./breakArt";
import { COPY, type Move } from "./config";
import "./guided-break.css";

const questions = {
  check: "What do you need?",
  pick: "Pick a break",
  ready: "Ready to keep going?",
  quiet: "Take your time.",
};
type Stage = keyof typeof questions | BreakChoice["id"];
type Voice = ReturnType<typeof useListen>;
type Props = Pick<StoryPhaseProps, "onClose" | "ttsSpeed"> & {
  onFinish: () => void;
  choices: BreakChoice[];
  move: Move;
};

function Speaker({
  voice,
  text,
  primary = false,
}: {
  voice: Voice;
  text: string;
  primary?: boolean;
}) {
  return (
    <ListenButton
      className="gb-speaker"
      tone={primary ? "primary" : "quiet"}
      ariaLabel={COPY.listen(text)}
      playing={voice.isPlaying(text)}
      onClick={() => void voice.toggle(text)}
    />
  );
}

function Answer({
  voice,
  text,
  onChoose,
  pause,
}: {
  voice: Voice;
  text: string;
  onChoose: () => void;
  pause?: boolean;
}) {
  return (
    <div className="gb-answer" data-pause={pause || undefined}>
      <button type="button" onClick={onChoose}>
        <span className="gb-symbol" aria-hidden>
          {pause ? <Pause fill="currentColor" /> : <BookOpen strokeWidth={2.5} />}
        </span>
        {text}
      </button>
      <Speaker voice={voice} text={text} />
    </div>
  );
}

function BreakMenu({
  choices,
  onPick,
  voice,
}: {
  choices: BreakChoice[];
  onPick: (id: BreakChoice["id"]) => void;
  voice: Voice;
}) {
  return (
    <div className="gb-cards">
      {choices.map((choice) => {
        const art = resolveBreakArt(choice.art);
        const [name, buddy] = choice.label.split(" with ");
        return (
          <div className="gb-card" key={choice.id}>
            <button type="button" onClick={() => onPick(choice.id)} aria-label={choice.label}>
              <span className="gb-art" aria-hidden>
                {art ? <img src={art} alt="" /> : choice.emoji}
              </span>
              <span>
                {name}
                {buddy && <small>with {buddy}</small>}
              </span>
            </button>
            <Speaker voice={voice} text={choice.label} />
          </div>
        );
      })}
    </div>
  );
}

export function GuidedBreak({ choices, move, onClose, onFinish, ttsSpeed }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [automatic, setAutomatic] = useState(sound);
  const [stage, setStage] = useState<Stage>("check");
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const viewport = useRef<HTMLDivElement>(null);
  const entered = useRef(0);
  const checkIn = stage === "check" || stage === "ready";
  const isPrompt = checkIn || stage === "pick" || stage === "quiet";
  const prompt = isPrompt ? questions[stage] : null;
  const back = stage === "pick" ? "check" : !prompt ? "pick" : null;
  const finishActivity = useCallback(() => setStage("ready"), []);

  // Automatic speech belongs to entering a stage, never to a playback-state update.
  const enter = useEffectEvent(() => {
    voice.cancel();
    if (automatic && prompt && stage !== "quiet") void voice.toggle(prompt);
  });

  useEffect(() => {
    entered.current = performance.now();
    if (viewport.current) {
      viewport.current.scrollTop = 0;
      viewport.current.focus({ preventScroll: true });
    }
    enter();
    // Effect Events read the latest audio state without restarting the prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    function onHidden() {
      if (document.hidden) cancel();
    }
    document.addEventListener("visibilitychange", onHidden);
    return () => document.removeEventListener("visibilitychange", onHidden);
  }, [cancel]);

  function toggleAutomatic() {
    voice.cancel();
    setAutomatic(!automatic);
    if (!automatic && prompt && stage !== "quiet") void voice.toggle(prompt);
  }

  return (
    <section
      className="guided-break"
      data-reduce-motion={reduce || undefined}
      aria-label="Brain Break"
      onClickCapture={(event) => {
        if (event.detail > 1 && performance.now() - entered.current < 380) event.stopPropagation();
      }}
    >
      <header className="gb-header">
        <button
          type="button"
          aria-label={
            back === "check" ? "Back to check-in" : back ? "Back to break choices" : "Quit story"
          }
          onClick={() => (back ? setStage(back) : onClose())}
        >
          {back ? <ArrowLeft aria-hidden /> : <X aria-hidden />}
        </button>
        <h1>
          <svg viewBox="0 0 50 42" aria-hidden>
            <path d="m2 14 45-12-12 37-15-12-6 8-1-13z" fill="#ffd246" />
            <path d="m2 14 45-12-34 20Z" fill="#fff398" />
            <path d="m13 22 34-20-29 22-4 11z" fill="#ee9c12" />
          </svg>
          Brain Break
        </h1>
        <button
          type="button"
          aria-label="Automatic voice prompts"
          aria-pressed={automatic}
          onClick={toggleAutomatic}
        >
          {automatic ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
        </button>
      </header>
      <div
        className="gb-viewport"
        ref={viewport}
        tabIndex={-1}
        role="group"
        aria-label={prompt ?? choices.find((choice) => choice.id === stage)?.label}
        data-stage={stage}
      >
        {isPrompt ? (
          <div className={stage === "pick" ? "gb-menu" : "gb-panel"}>
            {checkIn && (
              <div className="gb-characters" aria-hidden>
                <img src={stage === "ready" ? ready : thinking} alt="" />
                <Sparkle className="gb-gold" fill="currentColor" />
                <Sparkle className="gb-violet" fill="currentColor" />
                <Sparkle className="gb-lilac" fill="currentColor" />
              </div>
            )}
            <div className="gb-copy">
              {stage === "quiet" && <img className="gb-sun" src={restingSun} alt="" />}
              <div className="gb-question">
                <Speaker voice={voice} text={questions[stage]} primary />
                <h2>{questions[stage]}</h2>
              </div>
              {stage === "pick" ? (
                <BreakMenu choices={choices} voice={voice} onPick={setStage} />
              ) : (
                <>
                  <div className="gb-answers">
                    <Answer
                      voice={voice}
                      text={stage === "check" ? "Go to Story Words" : "I’m ready"}
                      onChoose={onFinish}
                    />
                    {checkIn && (
                      <Answer
                        voice={voice}
                        pause
                        text={stage === "check" ? "Take a break" : "I need more time"}
                        onChoose={() => setStage(stage === "check" ? "pick" : "quiet")}
                      />
                    )}
                  </div>
                  {stage !== "check" && (
                    <p className="gb-next">
                      <BookOpen aria-hidden /> Up next · Story Words
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        ) : stage === "movement" ? (
          <MovementBreak move={move} onDone={finishActivity} ttsSpeed={ttsSpeed} />
        ) : (
          <LegacyActivityStage id={stage} onDone={finishActivity} ttsSpeed={ttsSpeed} />
        )}
      </div>
    </section>
  );
}
