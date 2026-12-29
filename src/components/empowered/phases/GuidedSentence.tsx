import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Brain, ChevronRight, CircleCheck, Lightbulb, Undo2, X } from "lucide-react";
import { CharacterReaction } from "@/components/empowered/village/character/CharacterReaction";
import { resolveStoryImage } from "@/services/storyImages";
import type { SentenceFrame, StoryPhaseProps } from "@/types/story";
import { AudioButton } from "../AudioButton";
import { CoinPill } from "../CoinRewards";
import { PAPER_CUT } from "../reading/paperCut";
import { useVillageSettings } from "../village/useVillageSettings";
import { useListen } from "./ListenButton";
import "./guided-sentence.css";

interface Props {
  storyId: string;
  connective: string;
  frame: SentenceFrame;
  support: NonNullable<SentenceFrame["support"]>;
  retry?: string;
  index: number;
  count: number;
  ttsSpeed: StoryPhaseProps["ttsSpeed"];
  selected: string | null;
  // Zero is a completed answer too, for example on a replay.
  earned: number | null;
  onPick: (id: string | null) => void;
  onSubmit: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function GuidedSentence({
  storyId,
  connective,
  frame,
  support,
  retry,
  index,
  count,
  ttsSpeed,
  selected,
  earned,
  onPick,
  onSubmit,
  onNext,
  onClose,
}: Props) {
  const { sound } = useVillageSettings();
  const voice = useListen(ttsSpeed);
  const [checking, setChecking] = useState(false);
  const [hint, setHint] = useState(retry ?? "");
  const [modelled, setModelled] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const lastAction = useRef<MouseEvent | null>(null);
  const first = index === 0;
  const complete = earned !== null;
  const choice = frame.choices.find((c) => c.id === selected);
  const options = hint ? frame.choices.filter((c) => c.picture) : frame.choices;
  const [stem, punctuation] = frame.frame_text.split("___");
  const [before, after] = stem.split(connective);
  const sentence = choice
    ? frame.frame_text.replace("___", choice.text ?? "")
    : stem.trimEnd() + "…";
  const praise = [support.praise, support.reason, sentence].join(" ");
  const reflection = "Brain Check. " + frame.brain_check_prompt;

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollTop = 0;
    el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [checking, complete, hint]);

  function hear(text: string, label: string, primary = false) {
    return (
      <AudioButton
        ariaLabel={label}
        tone={primary ? "primary" : "quiet"}
        playing={voice.isPlaying(text)}
        onClick={() => void voice.toggle(text)}
      />
    );
  }

  function pick(id: string, ending: string) {
    // A new choice starts a new sequence of taps, even on a quick retry.
    lastAction.current = null;
    onPick(id);
    if (sound) void voice.toggle(frame.frame_text.replace("___", ending));
    else voice.cancel();
  }

  function showHint(text: string) {
    onPick(null);
    setChecking(false);
    setModelled(false);
    setHint(text);
    if (sound) void voice.toggle(text);
    else voice.cancel();
  }

  function help() {
    if (!hint) return showHint(support.hint);
    const answer = frame.choices.find((c) => c.correct);
    if (!answer?.text) return;
    // Modelling the answer never submits it or changes the attempt count.
    setModelled(true);
    pick(answer.id, answer.text);
  }

  function changeEnding() {
    voice.cancel();
    onPick(null);
    setChecking(false);
    setModelled(false);
  }

  function advance(event: MouseEvent<HTMLButtonElement>) {
    // A second tap in the same place must not confirm the reflection or skip praise.
    const last = lastAction.current;
    if (
      event.detail &&
      last?.detail &&
      event.timeStamp - last.timeStamp < 350 &&
      Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY) < 20
    )
      return;
    lastAction.current = event;
    if (complete) {
      voice.cancel();
      onNext();
      return;
    }
    if (!choice) return;
    if (first && !checking) {
      setChecking(true);
      if (sound) void voice.toggle(reflection);
      else voice.cancel();
      return;
    }
    onSubmit();
    if (!choice.correct) {
      showHint(choice.retry ?? support.hint);
      return;
    }
    setChecking(false);
    if (sound) void voice.toggle(praise);
    else voice.cancel();
  }

  return (
    <section
      className="gs"
      aria-label="Build a Sentence"
      onKeyDown={(e) => {
        if (checking && e.key === "Escape") changeEnding();
      }}
    >
      <header>
        <button
          type="button"
          aria-label="Quit story"
          onClick={() => {
            voice.cancel();
            onClose();
          }}
        >
          <X />
        </button>
        <span>
          Sentence {index + 1} of {count}
        </span>
        <div className="gs-progress" aria-hidden>
          {Array.from({ length: count }, (_, i) => (
            <i key={i} data-on={i <= index || undefined} />
          ))}
        </div>
        {!complete && !checking && !modelled && (
          <button type="button" className="gs-help" onClick={help}>
            <Lightbulb />
            {hint ? "Show me" : "Help me"}
          </button>
        )}
        <CoinPill earned={earned ?? 0} />
      </header>
      <div ref={viewport} className="gs-scroll">
        <div className="gs-body">
          <div className="gs-scene">
            <img
              data-show-finger={storyId === PAPER_CUT && first ? true : undefined}
              src={resolveStoryImage(storyId, support.image) ?? undefined}
              alt={support.alt}
              draggable={false}
            />
            <div className="gs-line">
              {hear(sentence, "Hear the sentence", true)}
              <p aria-live="polite">
                {before}
                {after !== undefined && (
                  <>
                    <strong>{connective}</strong>
                    {after}
                  </>
                )}
                {choice ? choice.text + punctuation : <span className="gs-blank">…</span>}
              </p>
            </div>
          </div>
          <div
            className="gs-work"
            data-panel={complete ? "praise" : checking ? "check" : undefined}
          >
            {complete ? (
              <>
                <h2 tabIndex={-1}>
                  <CircleCheck />
                  {support.praise}
                </h2>
                <div className="gs-prompt">
                  {hear(praise, "Hear praise", true)}
                  <p>{support.reason}</p>
                </div>
                <button type="button" className="gs-action" onClick={advance}>
                  Next <ChevronRight />
                </button>
              </>
            ) : checking ? (
              <>
                <h2 tabIndex={-1}>
                  {storyId === PAPER_CUT && (
                    <CharacterReaction moment="think" className="gs-thinker" />
                  )}
                  <Brain /> Brain Check
                </h2>
                <div className="gs-prompt">
                  {hear(reflection, "Hear Brain Check", true)}
                  <p>{frame.brain_check_prompt}</p>
                </div>
                <button type="button" className="gs-change" onClick={changeEnding}>
                  <Undo2 /> Change ending
                </button>
                <button type="button" className="gs-action" onClick={advance}>
                  That’s my answer <ChevronRight />
                </button>
              </>
            ) : (
              <>
                {hint && (
                  <div className="gs-hint">
                    <p role="status">{hint}</p>
                    {hear(hint, "Hear clue")}
                  </div>
                )}
                <div className="gs-prompt">
                  {hear(support.question, "Hear question", true)}
                  <h2 tabIndex={-1} id="gs-question">
                    {support.question}
                  </h2>
                </div>
                <div className="gs-choices" role="group" aria-labelledby="gs-question">
                  {options.map((opt) => (
                    <div
                      key={opt.id}
                      className="gs-option"
                      data-selected={opt.id === selected || undefined}
                    >
                      <button
                        type="button"
                        aria-pressed={opt.id === selected}
                        data-choice-id={opt.id}
                        onClick={() => {
                          setModelled(false);
                          pick(opt.id, opt.text ?? "");
                        }}
                      >
                        {hint ? (
                          <img src={resolveStoryImage(storyId, opt.picture) ?? undefined} alt="" />
                        ) : (
                          <span className="gs-radio" aria-hidden />
                        )}
                        {opt.text}
                      </button>
                      {hear(opt.text ?? "", "Hear choice " + opt.id.toUpperCase())}
                    </div>
                  ))}
                </div>
                <button type="button" className="gs-action" disabled={!choice} onClick={advance}>
                  {first ? (
                    <>
                      <Brain />
                      Brain Check
                    </>
                  ) : (
                    <>
                      Check Answer <ChevronRight />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
