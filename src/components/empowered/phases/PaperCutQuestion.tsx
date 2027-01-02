import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import {
  Brain,
  Check,
  ChevronRight,
  CircleCheck,
  CircleDot,
  Lightbulb,
  Square,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import { CharacterReaction } from "@/components/empowered/village/character/CharacterReaction";
import { saveStoryClues } from "@/services/storyClues";
import { resolveStoryImage } from "@/services/storyImages";
import type { ComprehensionQuestion } from "@/types/story";
import { AnswerPicture } from "../reading/StoryArt";
import { guides, PAPER_CUT } from "../reading/paperCut";
import { CoinPill } from "../CoinRewards";
import { useVillageSettings } from "../village/useVillageSettings";
import type { useListen } from "./ListenButton";
import { elements } from "./storyElementTags";
import "./paper-cut-question.css";

type Props = {
  childId: string;
  question: ComprehensionQuestion;
  index: number;
  count: number;
  scene: string;
  clues: boolean;
  voice: ReturnType<typeof useListen>;
  selected: string | null;
  wrongIds: Set<string>;
  stage: "none" | "check" | "correct" | "wrong";
  earned: number;
  onPick: (id: string | null) => void;
  onReview: (check: boolean) => void;
  onConfirm: () => void;
  onContinue: () => void;
  onClose: () => void;
};

const openings = ["Great job", "Awesome job", "Nice work"];
const articles = {
  character: "a",
  place: "a",
  problem: "the",
  emotion: "a",
  action: "an",
  result: "the",
};

export function PaperCutQuestion({
  childId,
  question: q,
  index,
  count,
  scene,
  clues,
  voice,
  selected,
  wrongIds,
  stage,
  earned,
  onPick,
  onReview,
  onConfirm,
  onContinue,
  onClose,
}: Props) {
  const { sound } = useVillageSettings();
  const { name, color, icon: Icon } = elements[q.story_element];
  const term = name.toLowerCase();
  const focused = stage !== "none";
  const checking = stage === "check";
  const correct = stage === "correct";
  const choice = q.options.find((o) => o.id === selected);
  const lead =
    openings[index % openings.length] + " answering with " + articles[q.story_element] + " ";
  const praise = lead + term + "! " + q.brain_check_correct;
  const reflection = q.brain_check_prompt || "Did I answer the question?";
  const hint =
    q.story_element === "problem" && choice?.label === "He asked for help"
      ? "He did ask for help. What happened to his finger?"
      : q.brain_check_wrong;
  const feedback = checking
    ? ["Brain Check", "My answer", choice?.label ?? "", reflection]
    : correct
      ? praise
      : "Let’s think again. " + hint;
  const viewport = useRef<HTMLDivElement>(null);
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null);

  // Show the outcome of the breath here. The sequencing picture shows the earlier fright.
  const feeling = q.story_element === "emotion";
  const illustration = feeling
    ? (resolveStoryImage(PAPER_CUT, "after-breath.webp") ?? scene)
    : scene;
  const alt = feeling
    ? "Dan rests his hand on his chest after taking a deep breath."
    : guides[index]?.alt;
  useEffect(() => {
    if (!viewport.current) return;
    viewport.current.scrollTop = 0;
    const selector = focused ? ".qt-thought" : "h2";
    viewport.current.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }, [stage, focused]);

  function hear(text: string | string[], label?: string) {
    const key = Array.isArray(text) ? text.join(" ") : text;
    const playing = voice.isPlaying(key);
    return (
      <button
        type="button"
        className="qt-hear"
        aria-label={label ?? "Hear " + key}
        aria-pressed={playing}
        onClick={() => void voice.toggle(text)}
      >
        {playing ? <Square fill="currentColor" size={16} /> : <Volume2 />}
      </button>
    );
  }

  function action(event: MouseEvent<HTMLDivElement>) {
    if (!event.detail) return;
    const previous = lastTap.current;
    if (
      previous &&
      event.timeStamp - previous.time < 350 &&
      Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 20
    ) {
      event.stopPropagation();
      return;
    }
    lastTap.current = { time: event.timeStamp, x: event.clientX, y: event.clientY };
  }

  function changeAnswer() {
    voice.cancel();
    onPick(null);
    onReview(false);
  }

  function confirm() {
    if (!choice || !checking) return;
    voice.cancel();
    onConfirm();
    if (choice.correct && sound) void voice.toggle(praise);
  }

  return (
    <section
      className="qt"
      aria-label="Question Time"
      style={{ "--tag": color } as CSSProperties}
      onKeyDown={(e) => {
        if (checking && e.key === "Escape") changeAnswer();
      }}
    >
      <header>
        <button type="button" aria-label="Quit story" onClick={onClose}>
          <X />
        </button>
        <span className="qt-count">
          Question{" "}
          <span className="whitespace-nowrap">
            {index + 1} of {count}
          </span>
        </span>
        <div className="qt-steps" aria-hidden>
          {Array.from({ length: count }, (_, i) => (
            <i key={i} data-on={i <= index || undefined} />
          ))}
        </div>
        <button
          type="button"
          className="qt-clues"
          aria-pressed={clues}
          onClick={() => saveStoryClues(childId, !clues)}
        >
          <Lightbulb /> Clues
        </button>
        <CoinPill earned={earned} />
      </header>
      <div className="qt-scroll" ref={viewport}>
        <div className="qt-body" data-focused={focused || undefined}>
          <div className="qt-illustration">
            <img src={illustration} alt={alt ?? ""} draggable={false} />
            <span
              className="qt-tag"
              data-dark={feeling || q.story_element === "action" || undefined}
            >
              <Icon />
              {name}
            </span>
          </div>
          <div className="qt-work">
            <div className="qt-title">
              {hear(q.prompt)}
              <h2 id="qt-prompt" tabIndex={-1}>
                {q.prompt}
              </h2>
            </div>
            <div className="qt-choices" role="group" aria-labelledby="qt-prompt">
              {q.options.map((opt) => {
                const active = opt.id === selected;
                if (focused && !active) return null;
                const rejected = wrongIds.has(opt.id);
                return (
                  <div
                    key={opt.id}
                    className="qt-row"
                    data-answer-option={opt.id}
                    data-active={active || undefined}
                    data-correct={correct || undefined}
                    data-retry={rejected || undefined}
                  >
                    <button
                      type="button"
                      className="qt-choose"
                      aria-pressed={active}
                      disabled={focused || rejected}
                      onClick={() => {
                        voice.cancel();
                        // Picking a new answer starts a separate sequence of taps.
                        lastTap.current = null;
                        onPick(opt.id);
                      }}
                    >
                      {clues && <AnswerPicture label={opt.label} />}
                      <span>
                        {focused && <small>My answer</small>}
                        {opt.label}
                      </span>
                      {rejected ? (
                        <X aria-label="Try another answer" />
                      ) : correct ? (
                        <Check aria-hidden />
                      ) : active ? (
                        <CircleDot aria-hidden />
                      ) : null}
                    </button>
                    {hear(opt.label)}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="qt-stage" data-step={focused ? stage : undefined}>
            {focused && (
              <div className="qt-reflection">
                {checking && <CharacterReaction moment="think" className="qt-thinker" />}
                <div className="qt-thought" tabIndex={-1} role="status">
                  <h3>
                    {checking ? (
                      <>
                        <Brain />
                        Brain Check
                      </>
                    ) : correct ? (
                      <>
                        <CircleCheck />
                        <span>
                          {lead}
                          <b>{term}</b>!
                        </span>
                      </>
                    ) : (
                      <>
                        <Lightbulb />
                        Let’s think again
                      </>
                    )}
                  </h3>
                  <p>{checking ? reflection : correct ? q.brain_check_correct : hint}</p>
                </div>
                {hear(
                  feedback,
                  checking ? "Hear my Brain Check" : correct ? "Hear praise" : "Hear hint",
                )}
              </div>
            )}
            <div className="qt-actions" onClickCapture={action}>
              {checking ? (
                <>
                  <button type="button" className="qt-change" onClick={changeAnswer}>
                    <Undo2 />
                    Change my answer
                  </button>
                  <button type="button" className="qt-primary" onClick={confirm}>
                    That’s my answer
                    <ChevronRight />
                  </button>
                </>
              ) : focused ? (
                <button
                  type="button"
                  className={correct ? "qt-primary" : "qt-check"}
                  onClick={() => {
                    voice.cancel();
                    onContinue();
                  }}
                >
                  {correct ? (
                    <>
                      {index + 1 === count ? "Finish" : "Next question"}
                      <ChevronRight />
                    </>
                  ) : (
                    <>
                      <Undo2 />
                      Try again
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  className="qt-check"
                  disabled={!selected}
                  onClick={() => {
                    voice.cancel();
                    onReview(true);
                  }}
                >
                  Check my answer <ChevronRight aria-hidden />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
