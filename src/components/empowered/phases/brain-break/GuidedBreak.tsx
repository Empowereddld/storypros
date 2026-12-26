import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Moon,
  Pause,
  Sparkle,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import thinking from "@/assets/dan-daria-thinking.webp";
import ready from "@/assets/brain-breaks/break-refocus-dan-daria.webp";
import restingSun from "./resting-sun.svg";
import type { StoryPhaseProps } from "@/types/story";
import { CoinReceipt } from "../../CoinRewards";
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
  next: "story-words" | "joke";
  previousEarned: number;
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
  icon: Icon,
}: {
  voice: Voice;
  text: string;
  onChoose: () => void;
  icon: LucideIcon;
}) {
  return (
    <div className="gb-answer" data-pause={Icon === Pause || undefined}>
      <button type="button" onClick={onChoose}>
        <span className="gb-symbol" aria-hidden>
          <Icon strokeWidth={2.5} fill={Icon === Pause ? "currentColor" : "none"} />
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

export function GuidedBreak({
  choices,
  move,
  onClose,
  onFinish,
  ttsSpeed,
  next,
  previousEarned,
}: Props) {
  const second = next === "joke";
  const { sound, reduce } = useVillageSettings();
  const [automatic, setAutomatic] = useState(sound);
  const [stage, setStage] = useState<Stage>("check");
  const [quietBack, setQuietBack] = useState<"pick" | "ready">("ready");
  const [receipt, setReceipt] = useState(previousEarned);
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const viewport = useRef<HTMLDivElement>(null);
  const entered = useRef(0);
  const pendingPrompt = useRef<number | undefined>(undefined);
  const checkIn = stage === "check" || stage === "ready";
  const isPrompt = checkIn || stage === "pick" || stage === "quiet";
  const prompt = isPrompt
    ? stage === "ready" && second
      ? "Ready for the joke?"
      : questions[stage]
    : "";
  const back =
    stage === "quiet" && second ? quietBack : stage === "pick" ? "check" : !prompt ? "pick" : null;
  const go = second ? "Go to the joke" : "Go to Story Words";
  const finishActivity = useCallback(() => setStage("ready"), []);

  function takeTime(from: "pick" | "ready") {
    setQuietBack(from);
    setStage("quiet");
  }

  // Automatic speech belongs to entering a stage, never to a playback-state update.
  const enter = useEffectEvent(() => {
    if (!document.hidden && automatic && prompt && stage !== "quiet") void voice.toggle(prompt);
  });

  useEffect(() => {
    entered.current = performance.now();
    if (viewport.current) {
      viewport.current.scrollTop = 0;
      viewport.current.focus({ preventScroll: true });
    }
    cancel();
    // Leave room for the final sentence coin sound. Any tap takes priority.
    if (stage === "check" && receipt) {
      pendingPrompt.current = window.setTimeout(() => enter(), 450);
      return () => window.clearTimeout(pendingPrompt.current);
    }
    enter();
    // Effect Events read the latest audio state without restarting the prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, receipt, cancel]);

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
      data-next={next}
      data-reduce-motion={reduce || undefined}
      aria-label="Brain Break"
      onClickCapture={(event) => {
        window.clearTimeout(pendingPrompt.current);
        if (event.detail > 1 && performance.now() - entered.current < 380) event.stopPropagation();
      }}
    >
      <header className="gb-header">
        <button
          type="button"
          aria-label={
            back === "check"
              ? "Back to check-in"
              : back === "ready"
                ? "Back to ready check"
                : back
                  ? "Back to break choices"
                  : "Quit story"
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
        aria-label={prompt || choices.find((choice) => choice.id === stage)?.label}
        data-stage={stage}
      >
        {stage === "check" && <CoinReceipt label="Sentences" earned={receipt} />}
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
                <Speaker voice={voice} text={prompt} primary />
                <h2>{prompt}</h2>
              </div>
              {stage === "pick" ? (
                <>
                  <BreakMenu choices={choices} voice={voice} onPick={setStage} />
                  {second && (
                    <Answer
                      icon={Moon}
                      voice={voice}
                      text="Quiet time"
                      onChoose={() => takeTime("pick")}
                    />
                  )}
                </>
              ) : (
                <>
                  <div className="gb-answers">
                    <Answer
                      voice={voice}
                      icon={second ? ArrowRight : BookOpen}
                      text={stage === "check" ? go : "I’m ready"}
                      onChoose={onFinish}
                    />
                    {checkIn && (
                      <Answer
                        voice={voice}
                        icon={Pause}
                        text={stage === "check" ? "Take a break" : "I need more time"}
                        onChoose={() => {
                          if (stage === "check") {
                            setReceipt(0);
                            setStage("pick");
                          } else takeTime("ready");
                        }}
                      />
                    )}
                  </div>
                  {!second && stage !== "check" && (
                    <p className="gb-next">
                      <BookOpen aria-hidden /> Up next · Story Words
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        ) : stage === "movement" ? (
          <MovementBreak
            move={move}
            onDone={finishActivity}
            ttsSpeed={ttsSpeed}
            guided={second}
            reduce={reduce}
          />
        ) : (
          <LegacyActivityStage
            id={stage}
            onDone={finishActivity}
            ttsSpeed={ttsSpeed}
            guided={second}
          />
        )}
      </div>
    </section>
  );
}
