import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  MessageSquareHeart,
  Pause,
  RotateCcw,
  Sparkle,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import { CharacterReaction } from "@/components/empowered/village/character/CharacterReaction";
import dan from "@/assets/child-avatar.png";
import daria from "@/assets/daria-pointing.webp";
import thinking from "@/assets/dan-daria-thinking.webp";
import ready from "@/assets/brain-breaks/break-refocus-dan-daria.webp";
import restingSun from "./resting-sun.svg";
import type { StoryPhaseProps } from "@/types/story";
import { CoinReceipt } from "../../CoinRewards";
import { useVillageSettings } from "../../village/useVillageSettings";
import { ListenButton, useListen } from "../ListenButton";
import type { BreakChoice } from "./ChooseStage";
import { Painting } from "./activities/Painting";
import { LegacyActivityStage } from "./LegacyActivityStage";
import { MovementBreak } from "./activities/MovementBreak";
import { resolveBreakArt } from "./breakArt";
import { COPY, type Move } from "./config";
import "./guided-break.css";

const introductions = {
  "story-words": [
    { name: "Dan", art: dan, text: "You’ve been working really hard!" },
    {
      name: "Dan",
      art: dan,
      text: "Sometimes my brain gets tired, and it gets harder to listen and think.",
    },
    {
      name: "Daria",
      art: daria,
      text: "A little break can help your brain rest and get ready to learn again!",
    },
  ],
  joke: [
    { name: "Dan", art: dan, text: "Let’s check in with your brain again." },
    { name: "Dan", art: dan, text: "How are you feeling?" },
  ],
};

const questions = {
  check: "What does your brain need?",
  pick: "Pick a break",
  ready: "Ready to keep going?",
};
const quietTitle = "Quiet Time";
const restTitle = "Take your time.";
const restMessage = "You can look away. We’ll wait.";
type Stage = keyof typeof questions | "quiet" | BreakChoice["id"];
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
  onRest,
  voice,
}: {
  choices: BreakChoice[];
  onPick: (id: BreakChoice["id"]) => void;
  onRest: () => void;
  voice: Voice;
}) {
  const cards = choices.map((choice) => {
    const [name, buddy] = choice.label.split(" with ");
    return {
      name,
      detail: buddy ? `with ${buddy}` : "",
      label: choice.label,
      narration: choice.label,
      art: resolveBreakArt(choice.art),
      fallback: choice.emoji,
      choose: () => onPick(choice.id),
    };
  });
  cards.push({
    name: quietTitle,
    detail: "Rest here",
    label: quietTitle,
    narration: "Quiet Time. Rest here.",
    art: restingSun,
    fallback: "",
    choose: onRest,
  });
  return (
    <div className="gb-cards">
      {cards.map(({ name, detail, label, narration, art, fallback, choose }) => (
        <div className="gb-card" key={label}>
          <button type="button" onClick={choose} aria-label={label}>
            <span className="gb-art" aria-hidden>
              {art ? <img src={art} alt="" /> : fallback}
            </span>
            <span>
              {name}
              {detail && <small>{detail}</small>}
            </span>
          </button>
          <Speaker voice={voice} text={narration} />
        </div>
      ))}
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
  const nextTitle = second ? "Joke Time" : "Story Words";
  const NextIcon = second ? MessageSquareHeart : BookOpen;
  const restCue = `${restTitle} ${restMessage} Tap “I’m ready” to go to ${nextTitle}.`;
  const { sound, reduce } = useVillageSettings();
  const [automatic, setAutomatic] = useState(sound);
  const [stage, setStage] = useState<Stage>("check");
  const [line, setLine] = useState(0);
  const [narrating, setNarrating] = useState(sound);
  const intro = introductions[next];
  const guide = stage === "check" ? intro[line] : undefined;
  const [quietBack, setQuietBack] = useState<"pick" | "ready">("ready");
  const [receipt, setReceipt] = useState(previousEarned);
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const viewport = useRef<HTMLDivElement>(null);
  const entered = useRef(0);
  const pendingPrompt = useRef<number | undefined>(undefined);
  const reading = useRef(0);
  const checkIn = stage === "check" || stage === "ready";
  const isPrompt = checkIn || stage === "pick";
  const prompts = second
    ? { ...questions, check: "What do you need?", ready: "Ready for the joke?" }
    : questions;
  const prompt = guide?.text ?? (isPrompt ? prompts[stage] : "");
  const back = stage === "quiet" ? quietBack : stage === "pick" ? "check" : checkIn ? null : "pick";
  const finishActivity = useCallback(() => setStage("ready"), []);

  function takeTime(from: "pick" | "ready") {
    setQuietBack(from);
    setStage("quiet");
  }

  const interrupt = useCallback(() => {
    reading.current++;
    window.clearTimeout(pendingPrompt.current);
  }, []);

  // Advance with the actual clip (including slower speech), never on a reading timer.
  // If playback is unavailable the child can still read each line and use Next.
  async function readPrompt() {
    const run = reading.current;
    if (!guide || !automatic || voice.isPlaying(prompt)) {
      void voice.toggle(prompt);
      return;
    }
    setNarrating(true);
    let heard = false;
    await voice.toggle(prompt, undefined, () => {
      heard = true;
    });
    if (run !== reading.current || document.hidden) return;
    if (!heard) {
      setNarrating(false);
      return;
    }
    const pause = line === intro.length - 1 ? 700 : 180;
    pendingPrompt.current = window.setTimeout(() => setLine(line + 1), pause);
  }

  const enter = useEffectEvent(() => {
    if (!document.hidden && automatic && prompt) void readPrompt();
  });

  useEffect(() => {
    entered.current = performance.now();
    if (viewport.current) {
      viewport.current.scrollTop = 0;
      viewport.current.focus({ preventScroll: true });
    }
  }, [stage]);

  useEffect(() => {
    // Leave room for the final sentence coin sound.
    if (stage === "check" && receipt && line === 0) {
      pendingPrompt.current = window.setTimeout(() => enter(), 450);
    } else enter();
    return () => {
      interrupt();
      cancel();
    };
    // The effect event reads current playback state without restarting a line on play/stop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, line, receipt, automatic, cancel, interrupt]);

  useEffect(() => {
    function onHidden() {
      if (document.hidden) {
        interrupt();
        setNarrating(false);
        cancel();
      }
    }
    document.addEventListener("visibilitychange", onHidden);
    return () => document.removeEventListener("visibilitychange", onHidden);
  }, [cancel, interrupt]);

  return (
    <section
      className="guided-break"
      data-next={next}
      data-reduce-motion={reduce || undefined}
      aria-label="Brain Break"
      onClickCapture={(event) => {
        if (event.detail > 1 && performance.now() - entered.current < 380) {
          event.stopPropagation();
          return;
        }
        if (event.target instanceof Element && event.target.closest("button")) {
          interrupt();
          if (guide) setNarrating(false);
        }
      }}
    >
      {stage !== "paint" && (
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
            {stage === "quiet" ? quietTitle : "Brain Break"}
          </h1>
          {stage === "quiet" ? (
            <Speaker voice={voice} text={restCue} />
          ) : (
            <button
              type="button"
              aria-label={stage === "dance" ? "Music and voice" : "Automatic voice prompts"}
              aria-pressed={automatic}
              onClick={() => setAutomatic(!automatic)}
            >
              {automatic ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            </button>
          )}
        </header>
      )}
      <div
        className="gb-viewport"
        ref={viewport}
        tabIndex={-1}
        role="group"
        aria-label={
          stage === "quiet"
            ? quietTitle
            : stage === "check"
              ? "Brain Break"
              : prompt || choices.find((choice) => choice.id === stage)?.label
        }
        data-stage={stage}
      >
        {stage === "check" && <CoinReceipt label="Sentences" earned={receipt} />}
        {stage === "quiet" ? (
          <div className="gb-rest">
            <div className="gb-rest-art" aria-hidden>
              <CharacterReaction moment="calm" className="gb-rest-avatar" />
              <img src={restingSun} alt="" width="340" height="185" />
            </div>
            <h2>{restTitle}</h2>
            <p>{restMessage}</p>
            <button type="button" aria-describedby="gb-next-activity" onClick={onFinish}>
              I’m ready <ArrowRight aria-hidden />
            </button>
            <p className="gb-next" id="gb-next-activity">
              <NextIcon aria-hidden /> Up next · {nextTitle}
            </p>
          </div>
        ) : isPrompt ? (
          <div className={stage === "pick" ? "gb-menu" : "gb-panel"}>
            {checkIn && (
              <div className="gb-characters" data-guide={guide?.name} aria-hidden>
                <img src={guide?.art ?? (stage === "ready" ? ready : thinking)} alt="" />
                <Sparkle className="gb-gold" fill="currentColor" />
                <Sparkle className="gb-violet" fill="currentColor" />
                <Sparkle className="gb-lilac" fill="currentColor" />
              </div>
            )}
            <div className="gb-copy">
              {stage === "check" ? (
                <div className="gb-check">
                  <div className="gb-question" data-guide={guide?.name}>
                    <ListenButton
                      className="gb-speaker"
                      ariaLabel={COPY.listen(prompt)}
                      playing={voice.isPlaying(prompt)}
                      onClick={() => void readPrompt()}
                    />
                    <h2 aria-live={automatic ? "off" : "polite"} aria-atomic="true">
                      {guide && <span>{guide.name}</span>}
                      {prompt}
                    </h2>
                  </div>
                  {guide ? (
                    <button
                      type="button"
                      className="gb-line"
                      data-auto={(automatic && narrating) || undefined}
                      onClick={() => setLine(line + 1)}
                    >
                      Next <ChevronRight aria-hidden />
                    </button>
                  ) : (
                    <button type="button" className="gb-line" onClick={() => setLine(0)}>
                      <RotateCcw aria-hidden /> {automatic ? "Listen again" : "Read again"}
                    </button>
                  )}
                </div>
              ) : (
                <div className="gb-question">
                  <Speaker voice={voice} text={prompt} primary />
                  <h2>{prompt}</h2>
                </div>
              )}
              {stage === "pick" ? (
                <BreakMenu
                  choices={choices}
                  voice={voice}
                  onPick={setStage}
                  onRest={() => takeTime("pick")}
                />
              ) : (
                <>
                  <div className="gb-answers">
                    <Answer
                      voice={voice}
                      icon={stage === "check" || second ? ArrowRight : BookOpen}
                      text={stage === "check" ? "I’m ready to keep going" : "I’m ready"}
                      onChoose={onFinish}
                    />
                    <Answer
                      voice={voice}
                      icon={Pause}
                      text={stage === "check" ? "I need a break" : "I need more time"}
                      onChoose={() => {
                        if (stage === "check") {
                          setReceipt(0);
                          setLine(intro.length);
                          setStage("pick");
                        } else takeTime("ready");
                      }}
                    />
                  </div>
                  {!second && stage === "ready" && (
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
            automatic={automatic}
            onDone={finishActivity}
            ttsSpeed={ttsSpeed}
            guided={second}
            reduce={reduce}
          />
        ) : stage === "paint" ? (
          <Painting
            automatic={automatic}
            onAutomaticChange={setAutomatic}
            onBack={() => setStage("pick")}
            onDone={finishActivity}
            ttsSpeed={ttsSpeed}
          />
        ) : (
          <LegacyActivityStage
            id={stage}
            automatic={automatic}
            onDone={finishActivity}
            ttsSpeed={ttsSpeed}
          />
        )}
      </div>
    </section>
  );
}
