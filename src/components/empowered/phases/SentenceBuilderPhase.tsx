import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { highlightConnective } from "@/lib/highlightConnective";
import type { ActivityAttempt, StoryPhaseProps } from "@/types/story";
import { isSupported, preloadVoices, speak, speedToRate, stop } from "@/services/tts";
import { AudioButton } from "../AudioButton";
import { TactileButton } from "../TactileButton";
import { MiniPlane, Star } from "../StoryProsBrand";
import { BookCheckIcon, ChevronRightIcon } from "../StoryProsUi";
import { AnswerReward } from "../CoinRewards";
import { GuidedSentence } from "./GuidedSentence";
import { ProgressHeader } from "./ProgressHeader";
import { useDevSubSteps } from "./DevPhaseNav";
import { earnCoins } from "@/services/coins";
import { COIN_ECONOMY, sentenceAward } from "@/services/coinEconomy";

type FeedbackState =
  | { type: "none" }
  | { type: "correct"; earned: number; brainCheck: string; stage: "brain" | "result" }
  | { type: "wrong"; brainCheck: string; stage: "brain" | "result" };

export function SentenceBuilderPhase({
  storyData,
  onComplete,
  onClose,
  ttsSpeed = "normal",
  childId = "demo",
  itemProgress,
  onItemProgress,
}: StoryPhaseProps) {
  const frames = storyData.sentence_frames;
  const saved = itemProgress?.phase === "sentence-builder" ? itemProgress : undefined;
  const [frameIdx, setFrameIdx] = useState(saved?.index ?? 0);
  const previous = saved?.attempts.filter((a) => a.question_index === frameIdx) ?? [];
  const answered = previous.find((a) => a.is_correct);
  const last = previous.at(-1);
  useDevSubSteps(frames.length, frameIdx, openFrame, "frame");
  const [selected, setSelected] = useState<string | null>(answered?.selected_option ?? null);
  const [feedback, setFeedback] = useState<FeedbackState>(
    answered
      ? {
          type: "correct",
          earned: 0,
          brainCheck: frames[frameIdx].brain_check_prompt,
          stage: "result",
        }
      : { type: "none" },
  );
  const [attempts, setAttempts] = useState<ActivityAttempt[]>(saved?.attempts ?? []);
  const [currentAttempt, setCurrentAttempt] = useState(previous.length + 1);
  const [wrongIds, setWrongIds] = useState(
    () => new Set(previous.filter((a) => !a.is_correct).map((a) => a.selected_option)),
  );
  const [speaking, setSpeaking] = useState(false);
  const [brainSpeaking, setBrainSpeaking] = useState(false);
  const [choiceSpeaking, setChoiceSpeaking] = useState<string | null>(null);
  const startTime = useRef(Date.now());

  useEffect(() => {
    preloadVoices();
  }, []);

  useEffect(() => {
    return () => {
      stop();
      setSpeaking(false);
      setChoiceSpeaking(null);
    };
  }, [frameIdx]);

  const frame = frames[frameIdx];
  const progress = (frameIdx / frames.length) * 100;
  const [beforeBlank, afterBlank = ""] = frame.frame_text.split("___");
  const selectedChoice = frame.choices.find((choice) => choice.id === selected);
  const showingFeedback = feedback.type !== "none";

  async function handleListenFrame() {
    if (speaking) {
      stop();
      setSpeaking(false);
      return;
    }

    setSpeaking(true);
    try {
      await speak(frame.frame_text.replace("___", "blank"), {
        rate: speedToRate(ttsSpeed),
      });
    } catch {
      // Ignore browser TTS errors.
    }
    setSpeaking(false);
  }

  async function handleListenChoice(id: string, text: string) {
    stop();
    setSpeaking(false);
    if (choiceSpeaking === id) {
      setChoiceSpeaking(null);
      return;
    }
    setChoiceSpeaking(id);
    try {
      await speak(text, { rate: speedToRate(ttsSpeed) });
    } catch {
      // Ignore browser TTS errors.
    }
    setChoiceSpeaking((cur) => (cur === id ? null : cur));
  }

  async function handleListenBrainCheck() {
    if (feedback.type === "none") return;
    if (brainSpeaking) {
      stop();
      setBrainSpeaking(false);
      return;
    }

    setBrainSpeaking(true);
    try {
      await speak(`Brain Check! ${feedback.brainCheck}`, { rate: speedToRate(ttsSpeed) });
    } catch {
      // Ignore browser TTS errors.
    }
    setBrainSpeaking(false);
  }

  function handleCheck() {
    if (!selected) return;

    const elapsed = Date.now() - startTime.current;
    const choice = frame.choices.find((item) => item.id === selected);
    const isCorrect = !!choice?.correct;
    const attempt: ActivityAttempt = {
      child_id: childId,
      story_id: storyData.id,
      activity_type: "sentence_builder",
      question_index: frameIdx,
      attempt_number: currentAttempt,
      selected_option: selected,
      is_correct: isCorrect,
      time_ms: elapsed,
    };
    setAttempts((prev) => [...prev, attempt]);

    if (isCorrect) {
      const gained = earnCoins({
        storyId: storyData.id,
        activity: "sentences",
        item: frameIdx,
        amount: sentenceAward(currentAttempt, frames.length),
      });
      setFeedback({
        type: "correct",
        earned: gained,
        brainCheck: frame.brain_check_prompt,
        stage: "result",
      });
    } else {
      setWrongIds((prev) => new Set(prev).add(selected));
      setFeedback({ type: "wrong", brainCheck: frame.brain_check_prompt, stage: "result" });
      setCurrentAttempt((attemptNumber) => attemptNumber + 1);
    }
    onItemProgress?.({
      phase: "sentence-builder",
      index: frameIdx,
      attempts: [...attempts, attempt],
    });
  }

  function openFrame(index: number) {
    setFrameIdx(index);
    setSelected(null);
    setFeedback({ type: "none" });
    setCurrentAttempt(1);
    setWrongIds(new Set());
    startTime.current = Date.now();
  }

  function handleContinue() {
    if (feedback.type === "correct") {
      if (frameIdx + 1 >= frames.length) {
        const earned = earnCoins({
          storyId: storyData.id,
          activity: "sentences",
          amount: COIN_ECONOMY.sentences.completion,
          label: "Sentences complete!",
        });
        const firstAttempts = attempts.filter((attempt) => attempt.attempt_number === 1);
        const correctFirst = firstAttempts.filter((attempt) => attempt.is_correct).length;
        const accuracy = frames.length > 0 ? correctFirst / frames.length : 0;
        onComplete(
          {
            phase: "sentence-builder",
            attempts: [...attempts],
            first_attempt_accuracy: accuracy,
            completed: true,
          },
          earned,
        );
        return;
      }

      onItemProgress?.({ phase: "sentence-builder", index: frameIdx + 1, attempts });
      openFrame(frameIdx + 1);
      return;
    }

    setSelected(null);
    setFeedback({ type: "none" });
  }

  // Only frames with illustrated support opt into the guided layout.
  // Both layouts submit to the same attempt and reward logic.
  if (frame.support) {
    return (
      <GuidedSentence
        key={frameIdx}
        storyId={storyData.id}
        connective={storyData.target_connective}
        frame={frame}
        support={frame.support}
        retry={
          last && !answered
            ? (frame.choices.find((c) => c.id === last.selected_option)?.retry ??
              frame.support.hint)
            : undefined
        }
        index={frameIdx}
        count={frames.length}
        ttsSpeed={ttsSpeed}
        selected={selected}
        earned={feedback.type === "correct" ? feedback.earned : null}
        onPick={setSelected}
        onSubmit={handleCheck}
        onNext={handleContinue}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-b from-white via-accent/10 to-accent/35" />
        <Star className="absolute left-8 top-32 h-4 w-4 text-secondary animate-sparkle" />
        <Star className="absolute right-8 top-48 h-5 w-5 text-primary/30 animate-sparkle" />
        <MiniPlane className="absolute right-12 bottom-24 h-9 w-9 rotate-12 text-secondary animate-float" />
      </div>

      <div className="relative z-10">
        <ProgressHeader
          progress={progress}
          label={`${frameIdx + 1}/${frames.length}`}
          onClose={onClose}
        />
      </div>

      {showingFeedback && feedback.stage === "brain" && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-ink/40 p-5 backdrop-blur-sm">
          <div className="w-full max-w-[440px] rounded-[28px] bg-card p-6 text-center shadow-soft animate-slide-up">
            <h3 className="font-display text-[26px] font-extrabold text-primary">Brain Check!</h3>
            <p className="mt-2 text-lg font-semibold text-ink">{feedback.brainCheck}</p>
            <div className="mt-4 flex justify-center">
              <AudioButton
                text={`Brain Check! ${feedback.brainCheck}`}
                size="lg"
                tone="primary"
                playing={brainSpeaking}
                onClick={handleListenBrainCheck}
              />
            </div>
            <div className="mt-5">
              <TactileButton
                variant="primary"
                onClick={() =>
                  setFeedback((prev) =>
                    prev.type === "none" ? prev : { ...prev, stage: "result" },
                  )
                }
              >
                Show me
              </TactileButton>
            </div>
          </div>
        </div>
      )}

      {showingFeedback && feedback.stage === "result" && (
        <div className="absolute inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm">
          <div className="max-h-full w-full overflow-y-auto rounded-t-[32px] bg-card p-6 pb-8 shadow-soft animate-slide-up">
            <AnswerReward earned={feedback.type === "correct" ? feedback.earned : 0} />
            <div
              className={cn(
                "rounded-[24px] p-4 text-center shadow-card",
                feedback.type === "correct"
                  ? "border-2 border-success bg-success/10 animate-tada"
                  : "bg-sky animate-shake",
              )}
            >
              <p className="text-xl font-extrabold text-primary">
                {feedback.type === "correct" ? "Great sentence!" : "Try again"}
              </p>
              <p className="mt-2 text-sm font-semibold leading-snug text-ink-soft">
                {feedback.type === "correct"
                  ? "Your ending tells why it happened."
                  : "Think about the story again."}
              </p>
            </div>
            <div className="mt-5">
              <TactileButton
                variant={feedback.type === "correct" ? "primary" : "secondary"}
                onClick={handleContinue}
              >
                {feedback.type === "correct" ? "Next" : "Try Again"}
              </TactileButton>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-1 flex-col overflow-hidden px-5 pb-5 pt-4">
        <section className="rounded-[30px] bg-card p-5 shadow-soft animate-slide-up">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-accent text-primary">
              <BookCheckIcon className="h-8 w-8" />
            </span>
            <h1 className="text-[28px] font-extrabold leading-tight text-primary">
              Sentence Builder
            </h1>
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-[24px] bg-accent/60 p-4">
            <p className="flex-1 text-[22px] font-extrabold leading-snug text-primary">
              {highlightConnective(beforeBlank, storyData.target_connective)}
              <span
                className={cn(
                  "mx-1 inline-block min-w-[112px] rounded-2xl border-2 px-2 py-1 text-center transition-all",
                  selected
                    ? "border-primary bg-card text-primary"
                    : "border-primary/20 bg-card/70 text-ink-soft/60",
                )}
              >
                {selectedChoice ? selectedChoice.text : "..."}
              </span>
              {afterBlank}
              {selectedChoice && !/[.!?]$/.test(afterBlank) ? "." : null}
            </p>
            {isSupported() && (
              <AudioButton
                size="md"
                tone="primary"
                playing={speaking}
                onClick={handleListenFrame}
                ariaLabel="Hear the sentence"
              />
            )}
          </div>
        </section>

        <div className="mt-4 flex-1 overflow-y-auto no-scrollbar pb-2">
          <div className="flex min-h-full flex-col justify-center">
            <div className="space-y-3">
              {frame.choices.map((choice, index) => {
                const isSelected = selected === choice.id;
                const isDisabled = wrongIds.has(choice.id);
                return (
                  <div
                    key={choice.id}
                    className={cn(
                      "flex items-center gap-2 rounded-[26px] border-2 bg-card pr-3 shadow-card transition-all",
                      isSelected && "border-primary bg-primary/5 -translate-y-0.5",
                      !isSelected && !isDisabled && "border-accent/60 hover:border-primary/50",
                      isDisabled && "border-destructive/30 bg-destructive/5 opacity-45",
                    )}
                  >
                    <button
                      data-choice-id={choice.id}
                      onClick={() => !isDisabled && setSelected(choice.id)}
                      disabled={isDisabled}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-[24px] p-4 text-left"
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-accent text-primary",
                        )}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span
                        className={cn(
                          "flex-1 text-base font-extrabold leading-snug",
                          isDisabled ? "text-ink-soft line-through" : "text-ink",
                        )}
                      >
                        {choice.text}
                      </span>
                    </button>
                    {isSupported() && (
                      <AudioButton
                        size="md"
                        tone="quiet"
                        playing={choiceSpeaking === choice.id}
                        onClick={() => handleListenChoice(choice.id, choice.text ?? "")}
                        ariaLabel={`Hear choice ${String.fromCharCode(65 + index)}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-center">
              <TactileButton
                fullWidth={false}
                onClick={handleCheck}
                disabled={!selected || showingFeedback}
              >
                Check Answer <ChevronRightIcon className="h-5 w-5 text-secondary" />
              </TactileButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
