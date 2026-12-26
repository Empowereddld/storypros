import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Lightbulb, X } from "lucide-react";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import { earnCoins, hasEarned } from "@/services/coins";
import type { WordProgress } from "@/services/checkpoint";
import type { ActivityAttempt, StoryPhaseProps } from "@/types/story";
import { CoinPill } from "../../CoinRewards";
import { useVillageSettings } from "../../village/useVillageSettings";
import { useDevSubSteps } from "../DevPhaseNav";
import { useListen } from "../ListenButton";
import { buildRounds, headings, stepsFor, type Round, type Question } from "./lesson";
import {
  BandageParts,
  CalmMoment,
  Picture,
  Sound,
  SpeakingPicture,
  WordTrail,
} from "./WordPictures";
import "./words.css";

type Voice = ReturnType<typeof useListen>;
type View = "choose" | "clue" | "retry" | "correct";
type Props = StoryPhaseProps & {
  phase: "vocab-intro" | "vocab-quiz";
  saved?: WordProgress;
  onSave: (progress: WordProgress) => void;
  onReview: (attempts: ActivityAttempt[]) => void;
};

const coins = COIN_ECONOMY.vocabulary;
const praise = ["Great thinking!", "You got it!", "Nice work!"];

// Keep the whole phrase together. Narration still uses the original plain text.
function WordLine({ text, word }: { text: string; word: string }) {
  const start = text.toLowerCase().indexOf(word);
  if (start < 0) return text;
  const end = start + word.length;
  return (
    <>
      {text.slice(0, start)}
      <span className="whitespace-nowrap">{text.slice(start, end)}</span>
      {text.slice(end)}
    </>
  );
}

function LessonCard({
  round,
  index,
  voice,
  sound,
}: {
  round: Round;
  index: number;
  voice: Voice;
  sound: boolean;
}) {
  const feature = round.features[index - 1];
  const parts = round.word === "bandage" && feature?.key === "parts";
  const breathing = round.word === "calm" && !feature;
  const line = feature?.sentence ?? round.introduction;
  return (
    <section className="sw-lesson">
      {parts ? (
        <BandageParts voice={voice} />
      ) : breathing ? (
        <CalmMoment voice={voice} sound={sound} />
      ) : (
        <SpeakingPicture art={feature?.picture ?? round.art} text={round.word} voice={voice} />
      )}
      <div className="sw-copy">
        {feature && <h2>{headings[feature.key]}</h2>}
        <div className="sw-read">
          <Sound voice={voice} text={line} label="Hear this sentence" />
          <p>
            <WordLine text={line} word={round.word} />
          </p>
        </div>
      </div>
    </section>
  );
}

function Choices({
  question,
  voice,
  selected,
  wrong,
  choose,
}: {
  question: Question;
  voice: Voice;
  selected: string | null;
  wrong: string[];
  choose: (id: string) => void;
}) {
  return (
    <div className="sw-choices" role="group" aria-label="Choose an answer">
      {question.options.map((option) => (
        <div
          key={option.id}
          data-answer-option={option.id}
          className="sw-choice"
          data-selected={selected === option.id || undefined}
          data-eliminated={wrong.includes(option.id) || undefined}
        >
          <button
            type="button"
            className="sw-select"
            disabled={wrong.includes(option.id)}
            aria-pressed={selected === option.id}
            onClick={() => choose(option.id)}
          >
            <span className="sw-thumb">
              <Picture art={option.picture} />
            </span>
            <span>{option.text}</span>
            {selected === option.id && <Check className="sw-tick" aria-hidden strokeWidth={3.2} />}
          </button>
          <Sound voice={voice} text={option.text} />
        </div>
      ))}
    </div>
  );
}

function Feedback({
  question,
  word,
  correct,
  voice,
  feedback,
  model,
}: {
  question: Question;
  word: string;
  correct: boolean;
  voice: Voice;
  feedback: string;
  model: boolean;
}) {
  const answer = question.options.find((o) => o.correct)!;
  return (
    <section className="sw-response" data-feedback={correct ? "correct" : "clue"}>
      <div className="sw-example">
        <Picture art={correct || model ? answer.picture : question.example} />
        {correct && answer.text !== question.meaning && <strong>{answer.text}</strong>}
      </div>
      <div className="sw-copy">
        <h2>
          {correct ? <CircleCheck aria-hidden /> : <Lightbulb aria-hidden />}
          {correct
            ? praise[question.index % praise.length]
            : model
              ? "Let’s look together"
              : "Here’s a clue"}
        </h2>
        <div className="sw-read">
          <Sound
            voice={voice}
            text={feedback}
            label={correct ? "Hear the feedback" : "Hear the clue"}
          />
          <p>
            <WordLine text={correct || model ? question.meaning : question.clue} word={word} />
          </p>
        </div>
      </div>
    </section>
  );
}

export function PaperCutWords({
  storyData,
  childId = "demo",
  phase,
  saved,
  onSave,
  onReview,
  onClose,
  onComplete,
  ttsSpeed,
}: Props) {
  const { sound, reduce } = useVillageSettings();
  const voice = useListen(ttsSpeed === "fast" ? "normal" : ttsSpeed);
  const { cancel } = voice;
  const rounds = useMemo(() => buildRounds(storyData.vocabulary_words), [storyData]);
  // Older phase-8 checkpoints have seen the cards but none of the questions.
  const mode = phase === "vocab-intro" ? "rounds" : !saved || saved.legacy ? "legacy" : "review";
  const steps = useMemo(() => stepsFor(rounds, mode), [rounds, mode]);
  const [pos, setPos] = useState(() => (saved && steps[saved.step] ? saved.step : 0));
  const [attempts, setAttempts] = useState<ActivityAttempt[]>(() =>
    Array.isArray(saved?.attempts)
      ? saved.attempts.filter((a) => a?.child_id === childId && a.story_id === storyData.id)
      : [],
  );
  const [selected, setSelected] = useState<string | null>(null);
  // A child who paused to listen to feedback can continue without answering twice.
  const [view, setView] = useState<View>(() => {
    const { wi, index, kind } = steps[pos];
    const question = rounds[wi].questions[index];
    return kind !== "teach" &&
      attempts.some((a) => a.question_index === question.index && a.is_correct)
      ? "correct"
      : "choose";
  });
  const [earned, setEarned] = useState(0);
  const started = useRef(Date.now());
  const screen = useRef<HTMLDivElement>(null);
  const locked = useRef(false);
  const step = steps[pos];
  const { wi, index, kind } = step;
  const round = rounds[wi];
  const teaching = kind === "teach";
  const review = kind === "sentence";
  const lastCard = teaching && index === round.features.length;
  const lastPractice = kind === "practice" && index === round.features.length - 1;
  const q = round.questions[index];
  const correct = view === "correct";
  const wrong = attempts
    .filter((a) => a.question_index === q.index && !a.is_correct)
    .map((a) => a.selected_option);
  const model = wrong.length >= 2;
  const intro = view === "choose";
  const success = praise[q.index % praise.length] + " " + q.meaning;
  const clue = model ? q.meaning : q.clue;
  const done = review ? rounds.length : wi + Number(lastPractice && correct);
  const count = teaching
    ? `Learn · ${index + 1} of ${round.features.length + 1}`
    : review
      ? `Final challenge · ${wi + 1} of ${rounds.length}`
      : `Question ${index + 1} of ${round.features.length}`;

  useEffect(() => {
    const body = screen.current;
    if (body) body.scrollTop = 0;
    body?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    locked.current = false;
  }, [pos, view]);
  useEffect(() => {
    function silence() {
      if (document.hidden) cancel();
    }
    document.addEventListener("visibilitychange", silence);
    return () => document.removeEventListener("visibilitychange", silence);
  }, [cancel]);

  function save(at: number, rows: ActivityAttempt[]) {
    onSave({ step: at, attempts: rows, legacy: mode === "legacy" });
  }

  function go(to: number, award = 0) {
    voice.cancel();
    setEarned(award);
    setView("choose");
    setSelected(null);
    started.current = Date.now();
    setPos(to);
    save(to, attempts);
  }
  useDevSubSteps(steps.length, pos, (i) => go(i), "screen");

  function award(item: string, amount: number) {
    if (hasEarned(storyData.id, "vocabulary")) return 0;
    return earnCoins({ storyId: storyData.id, activity: "vocabulary", item, amount });
  }

  function check() {
    if (!selected || locked.current) return;
    locked.current = true;
    voice.cancel();
    const right = !!q.options.find((o) => o.id === selected)?.correct;
    const updated: ActivityAttempt[] = [
      ...attempts,
      {
        child_id: childId,
        story_id: storyData.id,
        activity_type: "vocab_quiz",
        question_index: q.index,
        attempt_number: wrong.length + 1,
        selected_option: selected,
        is_correct: right,
        time_ms: Date.now() - started.current,
      },
    ];
    setAttempts(updated);
    save(pos, updated);
    if (right) {
      // The existing per-set ledger key is the original sentence index, even though
      // the celebration now happens as soon as this word's practice is complete.
      setEarned(lastPractice ? award(`q-${wi}-${round.features.length}`, coins.perWordQuiz) : 0);
      setView("correct");
      if (sound) void voice.toggle(success);
    } else {
      setView("retry");
      if (sound) void voice.toggle(wrong.length ? q.meaning : q.clue);
    }
  }

  function advance() {
    if (locked.current) return;
    if (teaching) {
      go(pos + 1, lastCard ? award(round.word, coins.perWord) : 0);
      return;
    }
    if (intro) {
      check();
      return;
    }
    voice.cancel();
    if (!correct) {
      if (view === "retry") setSelected(null);
      setView("choose");
      return;
    }
    if (pos < steps.length - 1) {
      go(pos + 1);
      return;
    }
    locked.current = true;
    if (mode === "rounds") {
      onReview(attempts);
      return;
    }
    const total = rounds.reduce((sum, r) => sum + r.questions.length, 0);
    const first = attempts.filter((a) => a.attempt_number === 1 && a.is_correct).length;
    const bonus = earnCoins({
      storyId: storyData.id,
      activity: "vocabulary",
      amount: coins.completion,
      label: "Story Words complete!",
    });
    onComplete(
      { phase: "vocab-quiz", attempts, completed: true, first_attempt_accuracy: first / total },
      bonus,
    );
  }

  const nextLabel = teaching
    ? !index
      ? "Explore the Word"
      : lastCard
        ? "Let’s practise"
        : "Next"
    : intro
      ? "Check Answer"
      : view === "retry"
        ? "Try again"
        : view === "clue"
          ? "Back to answers"
          : lastPractice
            ? wi === rounds.length - 1
              ? "Final challenge"
              : "Next word"
            : review && wi === rounds.length - 1
              ? "Finish"
              : "Next question";
  const showHelp = !teaching && intro;
  return (
    <div className="sw-activity" data-mode={kind} data-reduce={reduce || undefined}>
      <header className="sw-header">
        <div className="sw-left">
          <button type="button" aria-label="Quit story" onClick={onClose}>
            <X aria-hidden />
          </button>
          <span>Story Words</span>
        </div>
        <WordTrail rounds={rounds} active={wi} done={done} />
        <CoinPill earned={earned} />
      </header>
      <div className="sw-scroll" ref={screen}>
        <div className="sw-page" key={pos}>
          <div className="sw-heading">
            <span className="sw-counter">{count}</span>
            <h1 tabIndex={-1} aria-label={round.name + ", " + count}>
              {round.name}
            </h1>
            {showHelp && (
              <button
                type="button"
                className="sw-help"
                onClick={() => {
                  voice.cancel();
                  setView("clue");
                  setEarned(0);
                  if (sound) void voice.toggle(clue);
                }}
              >
                <Lightbulb aria-hidden />
                Help me
              </button>
            )}
          </div>
          {teaching ? (
            <LessonCard round={round} index={index} voice={voice} sound={sound} />
          ) : (
            <>
              <div className="sw-question">
                <Sound voice={voice} text={q.prompt} label="Hear the question" />
                <h2>
                  <WordLine text={q.prompt} word={round.word} />
                </h2>
              </div>
              {intro ? (
                <Choices
                  question={q}
                  selected={selected}
                  voice={voice}
                  wrong={wrong}
                  choose={(id) => {
                    voice.cancel();
                    setSelected(id);
                    setEarned(0);
                  }}
                />
              ) : (
                <Feedback
                  question={q}
                  word={round.word}
                  correct={correct}
                  voice={voice}
                  feedback={correct ? success : clue}
                  model={model}
                />
              )}
            </>
          )}
        </div>
      </div>
      <footer className="sw-nav">
        {teaching && index > 0 && (
          <button type="button" className="sw-back" onClick={() => go(pos - 1)}>
            <ChevronLeft aria-hidden />
            Back
          </button>
        )}
        <button
          type="button"
          data-words-next=""
          disabled={!teaching && intro && !selected}
          onClick={advance}
        >
          {nextLabel}
          <ChevronRight aria-hidden />
        </button>
      </footer>
    </div>
  );
}
