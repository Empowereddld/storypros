import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronRight,
  CircleCheck,
  Headphones,
  Lightbulb,
  Pause,
  RotateCcw,
  Star,
  Volume2,
  X,
} from "lucide-react";
import type { ActivityAttempt, StoryPhaseProps } from "@/types/story";
import { CoinPill } from "../../CoinRewards";
import { useVillageSettings } from "../../village/useVillageSettings";
import { useDevSubSteps } from "../DevPhaseNav";
import { RhymePicture } from "./RhymePictures";
import { useRhymeVoice } from "./useRhymeVoice";
import { pairs } from "./lesson";
import "./rhyme-time.css";

type Voice = ReturnType<typeof useRhymeVoice>;
type Stage = "ask" | "help" | "retry" | "yes";
type Props = Pick<
  StoryPhaseProps,
  | "storyData"
  | "childId"
  | "ttsSpeed"
  | "onClose"
  | "previousEarned"
  | "itemProgress"
  | "onItemProgress"
>;

function Listen({
  voice,
  id,
  clips,
  label,
  className,
  children,
}: {
  voice: Voice;
  id: string;
  clips: string[];
  label: string;
  className: string;
  children?: ReactNode;
}) {
  const active = voice.playing === id;
  return (
    <button
      type="button"
      className={className + (active ? " playing" : "")}
      aria-label={active ? "Stop audio" : label}
      aria-pressed={active}
      onClick={() => voice.play(id, clips)}
    >
      {active ? <Pause aria-hidden /> : <Volume2 aria-hidden />}
      {children}
    </button>
  );
}

function Progress({ index }: { index: number }) {
  return (
    <div className="progress">
      <b>
        {index + 1} of {pairs.length}
      </b>
      <span className="tracks" aria-hidden>
        {pairs.map(({ target }, i) => (
          <i key={target} className={i < index ? "done" : i === index ? "now" : ""} />
        ))}
      </span>
    </div>
  );
}

function Frame({
  index,
  earned,
  close,
  children,
  step,
}: {
  index?: number;
  earned?: number;
  close: () => void;
  children: ReactNode;
  step: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollTop = 0;
    el.querySelector("h1")?.focus({ preventScroll: true });
  }, [index, step]);
  return (
    <div className="rt-view">
      <div className="rt-screen" ref={viewport}>
        <header data-reward={earned ? "" : undefined}>
          <div className="title">
            <button type="button" className="exit" aria-label="Exit Rhyme Time" onClick={close}>
              <X aria-hidden />
            </button>
            <span className="headset">
              <Headphones aria-hidden />
            </span>
            Rhyme Time
          </div>
          {index === undefined ? (
            <span className="doneLabel">
              <CircleCheck aria-hidden /> Complete
            </span>
          ) : (
            <Progress index={index} />
          )}
          <div className="tools">
            <CoinPill earned={earned} />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function CompareWord({ word, current }: { word: string; current: string | null }) {
  const end = word === "bell" ? -3 : -2;
  return (
    <div className={"paired card" + (current === word ? " sounding" : "")}>
      <RhymePicture word={word} />
      <span className="pair-name">
        {word.slice(0, end)}
        <u>{word.slice(end)}</u>
      </span>
    </div>
  );
}

function comparison(stage: Stage, index: number, choice: string) {
  const { target, praise } = pairs[index];
  if (stage === "help")
    return {
      title: "Cat and bat rhyme!",
      line: "Rhyming words sound the same at the end.",
      left: "cat",
      right: "bat",
      clips: ["cat", "bat", "teach"],
      action: "Try it",
    };
  if (stage === "retry")
    return {
      title: "Listen to the endings.",
      line: "The endings sound different.",
      left: target,
      right: choice,
      clips: ["compare", target, choice, "different"],
      action: "Try again",
    };
  return {
    title: praise,
    line: index === 0 ? "Cut and nut rhyme!" : "Dad and sad rhyme!",
    left: target,
    right: choice,
    clips: ["yes" + index],
    action: index === pairs.length - 1 ? "Finish" : "Next question",
  };
}

export function PaperCutRhymes({
  storyData,
  childId = "demo",
  ttsSpeed,
  previousEarned,
  onClose,
  onFinish,
  itemProgress,
  onItemProgress,
}: Props & {
  onFinish: (attempts: ActivityAttempt[]) => void;
}) {
  const { sound } = useVillageSettings();
  const voice = useRhymeVoice(ttsSpeed);
  const saved = itemProgress?.phase === "phonological" ? itemProgress : undefined;
  const [index, setIndex] = useState(saved?.index ?? 0);
  const answered = saved?.attempts.find((a) => a.question_index === index && a.is_correct);
  const [step, setStep] = useState<Stage>(answered ? "yes" : "ask");
  const [picked, setPicked] = useState<string | null>(answered?.selected_option ?? null);
  const [attempts, setAttempts] = useState<ActivityAttempt[]>(saved?.attempts ?? []);
  const [receipt, setReceipt] = useState(previousEarned);
  const start = useRef(Date.now());
  const finished = useRef(false);
  const { target } = pairs[index];
  const { options } = storyData.phonological_items[index];
  const tries = attempts.filter((a) => a.question_index === index);
  const remaining = options.filter(
    (o) => !tries.some((a) => a.selected_option === o.id && !a.is_correct),
  );
  const selected = options.find((o) => o.id === picked);
  const word = selected?.text ?? selected?.label ?? "";
  const guide = comparison(step, index, word);

  function goTo(next: number) {
    voice.cancel();
    setReceipt(0);
    setIndex(next);
    setStep("ask");
    setPicked(null);
    start.current = Date.now();
    if (sound) voice.play("question", ["q" + next]);
  }
  useDevSubSteps(
    pairs.length,
    index,
    (i) => {
      setAttempts((old) => old.filter((a) => a.question_index < i));
      goTo(i);
    },
    "item",
  );

  function explain(mode: Exclude<Stage, "ask">) {
    voice.cancel();
    setReceipt(0);
    setStep(mode);
    if (sound) voice.play("explanation", comparison(mode, index, word).clips);
  }

  function check() {
    if (!selected || step !== "ask") return;
    const attempt: ActivityAttempt = {
      child_id: childId,
      story_id: storyData.id,
      activity_type: "phonological",
      question_index: index,
      attempt_number: tries.length + 1,
      selected_option: selected.id,
      is_correct: !!selected.correct,
      time_ms: Date.now() - start.current,
    };
    setAttempts((prev) => [...prev, attempt]);
    onItemProgress?.({ phase: "phonological", index, attempts: [...attempts, attempt] });
    explain(attempt.is_correct ? "yes" : "retry");
  }

  function next() {
    voice.cancel();
    if (step === "yes") {
      if (index + 1 < pairs.length) {
        onItemProgress?.({ phase: "phonological", index: index + 1, attempts });
        return goTo(index + 1);
      }
      if (finished.current) return;
      finished.current = true;
      onFinish(attempts);
      return;
    }
    if (step === "retry") {
      setPicked(null);
      if (sound && remaining.length === 1) {
        const last = remaining[0].text ?? remaining[0].label;
        voice.play(last, [target, last]);
      }
    }
    setStep("ask");
  }

  return (
    <Frame index={index} earned={receipt} close={onClose} step={step}>
      {step === "ask" ? (
        <section className="body ask">
          <div className="toolsRow">
            <Progress index={index} />
            <button type="button" className="help" onClick={() => explain("help")}>
              <span>
                <Lightbulb aria-hidden />
              </span>
              Help me
            </button>
          </div>
          <div className="prompt">
            <div className={voice.current === target ? "cue sounding" : "cue"}>
              <RhymePicture word={target} />
            </div>
            <h1 tabIndex={-1}>
              Which word rhymes with <em>{target}</em>?
            </h1>
            <Listen
              voice={voice}
              id="question"
              clips={["q" + index]}
              label="Hear the question"
              className="speaker loud promptAudio"
            />
          </div>
          <div className="options">
            {remaining.map((option) => {
              const name = option.text ?? option.label;
              const chosen = option.id === picked;
              return (
                <div
                  key={option.id}
                  className={
                    "option card" +
                    (chosen ? " chosen" : "") +
                    (voice.current === name ? " sounding" : "")
                  }
                >
                  <button
                    type="button"
                    className="pick"
                    aria-pressed={chosen}
                    onClick={() => {
                      voice.cancel();
                      setReceipt(0);
                      setPicked(option.id);
                    }}
                  >
                    <RhymePicture word={name} />
                    <span className="option-name">{name}</span>
                    {chosen && (
                      <span className="tick">
                        <Check aria-hidden />
                      </span>
                    )}
                  </button>
                  <Listen
                    voice={voice}
                    id={name}
                    clips={[target, name]}
                    label={"Hear " + target + " and " + name}
                    className="speaker wordAudio"
                  />
                </div>
              );
            })}
          </div>
          <div className="foot">
            <button type="button" className="primary" disabled={!selected} onClick={check}>
              Check answer <ChevronRight aria-hidden />
            </button>
          </div>
        </section>
      ) : (
        <section className={"body compare " + step}>
          <div className="guidance">
            <div className={step === "yes" ? "face dan" : "face daria"} aria-hidden>
              <i />
            </div>
            <div className="copy">
              <h1 tabIndex={-1}>{guide.title}</h1>
              <p>{guide.line}</p>
            </div>
            <Listen
              voice={voice}
              id="explanation"
              clips={guide.clips}
              label="Hear the explanation"
              className="speaker loud explanation"
            />
          </div>
          <div className="duo">
            <CompareWord word={guide.left} current={voice.current} />
            <div className="linker">
              <i />
              <Listen
                voice={voice}
                id="pair"
                clips={[guide.left, guide.right]}
                label={"Hear " + guide.left + " and " + guide.right}
                className="speaker loud duoAudio"
              />
              <i />
            </div>
            <CompareWord word={guide.right} current={voice.current} />
          </div>
          <div className="foot">
            <button type="button" className="primary" onClick={next}>
              {guide.action}
              <ChevronRight aria-hidden />
            </button>
          </div>
        </section>
      )}
    </Frame>
  );
}

// The engine has already checkpointed the original attempts. Practice stays local.
export function RhymeRecap({ onContinue, ...props }: Props & { onContinue: () => void }) {
  const [practice, setPractice] = useState(false);
  const [earned, setEarned] = useState(props.previousEarned ?? 0);
  const voice = useRhymeVoice(props.ttsSpeed);
  const { sound } = useVillageSettings();
  const { play } = voice;
  const played = useRef(false);

  useEffect(() => {
    if (!sound || practice) return;
    // Give the existing coin chime time to finish. A manual replay takes priority.
    const timer = window.setTimeout(
      () => {
        if (!played.current) play("finish", ["finish"]);
      },
      earned ? 500 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [earned, practice, sound, play]);

  function returnToRecap() {
    played.current = false;
    setPractice(false);
  }
  if (practice)
    return (
      <PaperCutRhymes
        {...props}
        previousEarned={0}
        onItemProgress={undefined}
        onClose={returnToRecap}
        onFinish={returnToRecap}
      />
    );
  return (
    <Frame step="end" close={props.onClose}>
      <section className="body finish">
        <div className="highfive" role="img" aria-label="Dan and Daria high five" />
        <div className="celebrate">
          {earned > 0 && (
            <div className="earn" role="status" data-award={earned}>
              <span className="gold">
                <Star aria-hidden />
              </span>
              +{earned} coins
            </div>
          )}
          <h1 tabIndex={-1}>You found both rhymes!</h1>
          <div
            className="recap"
            onClickCapture={() => {
              played.current = true;
            }}
          >
            {pairs.map(({ target, match }) => (
              <Listen
                key={target}
                voice={voice}
                id={target}
                clips={[target, match]}
                label={"Hear " + target + " and " + match}
                className="repeat"
              >
                {target} · {match}
              </Listen>
            ))}
          </div>
          <div className="up">
            Up next <b>Tell the Story</b>
          </div>
          <div className="end-actions">
            <button type="button" className="primary" onClick={onContinue}>
              Keep going <ChevronRight aria-hidden />
            </button>
            <button
              type="button"
              className="again"
              onClick={() => {
                voice.cancel();
                setEarned(0);
                setPractice(true);
              }}
            >
              <RotateCcw aria-hidden /> Play again
            </button>
          </div>
        </div>
      </section>
    </Frame>
  );
}
