import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Brain,
  ChevronRight,
  CircleCheck,
  Lightbulb,
  Play,
  Sparkle,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CharacterReaction } from "@/components/empowered/village/character/CharacterReaction";
import daria from "@/assets/daria-waving.webp";
import { awardSequencing } from "@/services/coins";
import { CoinPill, CoinReceipt } from "../../CoinRewards";
import { playCoinReward } from "@/lib/coinSound";
import { resolveStoryImage } from "@/services/storyImages";
import type { ActivityAttempt, StoryPhaseProps } from "@/types/story";
import { useVillageSettings } from "../../village/useVillageSettings";
import { Choices, StoryReplay, StoryStrip, VoiceButton, type Choice } from "./OrderPictures";
import { correctedPraise, useOrderAudio } from "./useOrderAudio";
import "./order.css";

const other = (first: Choice): Choice => (first === 4 ? 5 : 4);

const help = {
  hint: "Dan got a paper cut. Look for how he felt.",
  retry: "Let’s look again. Dan felt scared first.",
  model: "First, Dan felt scared. Then he asked for a bandage.",
};

type Stage = "pick" | "check" | "win" | "story";

export function PaperCutOrder({
  storyData,
  onComplete,
  onClose,
  ttsSpeed,
  childId = "demo",
  previousEarned = 0,
  itemProgress,
  onItemProgress,
  intro,
}: StoryPhaseProps & { intro: boolean }) {
  const { sound, reduce } = useVillageSettings();
  const pictures = useMemo(
    () =>
      storyData.slides.map((slide) => ({
        ...slide,
        src: resolveStoryImage(storyData.id, slide.image) ?? undefined,
      })),
    [storyData.id, storyData.slides],
  );
  const audio = useOrderAudio(pictures, ttsSpeed, sound);
  const saved = !intro && itemProgress?.phase === "sequencing" ? itemProgress.attempts : [];
  const last = saved.at(-1);
  const [step, setStep] = useState<Stage>(last?.is_correct ? "win" : "pick");
  const [first, setFirst] = useState<Choice | null>(last?.is_correct ? 4 : null);
  const [cue, setCue] = useState<keyof typeof help | null>(
    last && !last.is_correct ? "retry" : null,
  );
  const [attempts, setAttempts] = useState<ActivityAttempt[]>(saved);
  const [earned, setEarned] = useState(0);
  const startTime = useRef(Date.now());
  const entered = useRef(0);
  const viewport = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const stage = intro ? "intro" : step;
  const review = stage === "check";
  const win = stage === "win";
  const replaying = stage === "story";
  const spots = first ? [first, other(first)] : [];
  const board = pictures.map((picture) => {
    if (picture.position !== 4 && picture.position !== 5) return picture;
    const choice = spots[picture.position - 4];
    return choice ? pictures[choice - 1] : null;
  });

  useEffect(() => {
    entered.current = performance.now();
    if (viewport.current) viewport.current.scrollTop = 0;
    panel.current?.focus({ preventScroll: true });
  }, [stage]);

  function begin(withHelp: boolean) {
    startTime.current = Date.now();
    onComplete({
      phase: "intro-sequencing",
      attempts: [],
      first_attempt_accuracy: 1,
      completed: true,
    });
    setCue(withHelp ? "hint" : null);
    audio.prompt(withHelp ? "hint" : "ask", true);
  }

  function toggleHelp() {
    if (intro) return begin(true);
    if (cue) {
      setCue(null);
      audio.stop();
    } else {
      setCue("hint");
      audio.prompt("hint", true);
    }
  }

  function choose(choice: Choice) {
    audio.stop();
    setCue(null);
    setFirst(choice);
  }

  function showMe() {
    setFirst(4);
    setCue("model");
    audio.prompt("model", true);
  }

  function brainCheck() {
    if (!first) return;
    setStep("check");
    setCue(null);
    audio.prompt("check", true);
  }

  function confirm() {
    if (!first || !review) return;
    // Only confirmation counts. Picking, swapping, listening and getting help are practice.
    const order = [1, 2, 3, ...spots, 6];
    const attempt: ActivityAttempt = {
      child_id: childId,
      story_id: storyData.id,
      activity_type: "sequencing",
      question_index: 0,
      attempt_number: attempts.length + 1,
      selected_option: order.join(","),
      is_correct: first === 4,
      time_ms: Date.now() - startTime.current,
    };
    const confirmed = [...attempts, attempt];
    setAttempts(confirmed);
    if (attempt.is_correct) {
      const amount = awardSequencing(storyData.id, order, "guided-pair");
      setEarned(amount);
      // When Daria is speaking, the spoken praise is the celebration.
      if (amount && !audio.automatic) void playCoinReward();
      setCue(null);
      setStep("win");
      audio.prompt(confirmed.length > 1 ? "corrected" : "praise", true);
    } else {
      startTime.current = Date.now();
      setFirst(null);
      setStep("pick");
      setCue("retry");
      audio.prompt("retry", true);
    }
    onItemProgress?.({ phase: "sequencing", index: 0, attempts: confirmed });
  }

  function finish() {
    audio.stop();
    // The four pre-filled scenes aren't evidence of an independent choice.
    onComplete({
      phase: "sequencing",
      attempts,
      first_attempt_accuracy: attempts[0].is_correct ? 1 : 0,
      completed: true,
    });
  }

  const speakingHint = audio.active === cue && !audio.paused;
  return (
    <div className="paper-cut-order" ref={viewport}>
      <div className="ps-device">
        <article
          className="ps-app"
          aria-label={storyData.title + ", Put It In Order"}
          data-stage={stage}
          data-tip={cue ?? undefined}
          data-reduce-motion={reduce || undefined}
          onClickCapture={(event) => {
            // A double tap on Brain Check must not also press the newly revealed confirmation.
            if (event.detail > 1 && performance.now() - entered.current < 380) {
              event.stopPropagation();
            }
          }}
        >
          <header className="ps-top">
            <button
              type="button"
              className="ps-exit"
              aria-label="Quit story"
              onClick={() => {
                audio.stop();
                onClose();
              }}
            >
              <X aria-hidden />
            </button>
            <div className="ps-title">
              <svg className="ps-logo" aria-hidden viewBox="0 0 50 42">
                <path d="m2 14 45-12-12 37-15-12-6 8-1-13z" fill="#ffd246" stroke="none" />
                <path d="m2 14 45-12-34 20Z" fill="#fff398" stroke="none" />
                <path d="m13 22 34-20-29 22-4 11z" fill="#ee9c12" stroke="none" />
                <path d="m14 35 4-11 5 4z" fill="#ffed83" stroke="none" />
                <path d="M19 24 47 2 35 39Z" stroke="none" fill="#ffce33" />
                <path d="M19 24 47 2" stroke="#fff6b6" strokeWidth="1.4" />
              </svg>
              <h2>Put It In Order</h2>
            </div>
            {win && earned > 0 && (
              <span className="ps-earned">
                <CoinPill earned={earned} />
              </span>
            )}
            {!replaying && (
              <button
                type="button"
                className="ps-sound"
                aria-pressed={audio.automatic}
                aria-label="Automatic voice prompts"
                onClick={audio.toggleVoice}
              >
                {audio.automatic ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
              </button>
            )}
            {!win && !replaying && (
              <button type="button" className="ps-help" aria-expanded={!!cue} onClick={toggleHelp}>
                <Lightbulb aria-hidden />
                {cue ? "Hide help" : "Help me"}
              </button>
            )}
          </header>
          <div className="ps-body">
            <StoryStrip board={board} audio={audio} win={win} replaying={replaying} />
            <div tabIndex={-1} ref={panel}>
              {intro && (
                <div className="ps-welcome ps-panel">
                  <div className="ps-figure">
                    <div className="ps-halo" />
                    <Sparkle className="ps-star-a" aria-hidden fill="currentColor" />
                    <Sparkle className="ps-star-b" aria-hidden fill="currentColor" />
                    <Sparkle className="ps-star-c" aria-hidden fill="currentColor" />
                    <img className="ps-daria" alt="Daria waves hello" src={daria} />
                  </div>
                  <div className="ps-introcopy">
                    {previousEarned > 0 ? (
                      <CoinReceipt earned={previousEarned} label="Question Time" />
                    ) : (
                      <div className="ps-storyname">{storyData.title}</div>
                    )}
                    <div className="ps-invitation">
                      <h3>Two pictures are missing.</h3>
                      <p>Let’s put them in order!</p>
                    </div>
                    <div className="ps-start-buttons">
                      <VoiceButton
                        audio={audio}
                        prompt="welcome"
                        label="Hear Daria’s instructions"
                      />
                      <button type="button" className="ps-primary" onClick={() => begin(false)}>
                        Start <ChevronRight aria-hidden />
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {(review || stage === "pick") && (
                <div className="ps-work ps-panel">
                  <div className="ps-query">
                    <VoiceButton
                      audio={audio}
                      prompt={review ? "check" : "ask"}
                      label={review ? "Hear the Brain Check" : "Hear the question"}
                    />
                    {review ? (
                      <div className="ps-review">
                        <h3>
                          <Brain aria-hidden />
                          Brain Check
                        </h3>
                        <p>Does my order match the story?</p>
                      </div>
                    ) : (
                      <h3 className="ps-what">Which of these happened first?</h3>
                    )}
                    {review && <CharacterReaction moment="think" className="ps-thinker" />}
                  </div>
                  {cue && (
                    <div className="ps-hint">
                      <button
                        type="button"
                        className="ps-hintvoice"
                        data-speaking={speakingHint || undefined}
                        onClick={() => audio.prompt(cue)}
                      >
                        <span className="ps-friend">
                          <img src={daria} alt="" />
                          <span>
                            {speakingHint ? <Square aria-hidden /> : <Volume2 aria-hidden />}
                          </span>
                        </span>
                        <span>{help[cue]}</span>
                      </button>
                      {cue !== "model" && (
                        <button type="button" className="ps-model" onClick={showMe}>
                          Show me
                        </button>
                      )}
                    </div>
                  )}
                  <Choices
                    pictures={pictures}
                    first={first}
                    audio={audio}
                    review={review}
                    showModel={cue === "model"}
                    onChoose={choose}
                  />
                  <div className="ps-announce" role="status" aria-atomic="true">
                    {cue
                      ? help[cue]
                      : first
                        ? `First, ${pictures[first - 1].text} Then, ${pictures[other(first) - 1].text}`
                        : ""}
                  </div>
                  <div className="ps-actions">
                    {review && first ? (
                      <>
                        <button
                          type="button"
                          className="ps-secondary"
                          onClick={() => choose(other(first))}
                        >
                          <ArrowLeftRight aria-hidden />
                          Swap pictures
                        </button>
                        <button type="button" className="ps-primary" onClick={confirm}>
                          That’s my order <ChevronRight aria-hidden />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="ps-primary ps-yellow"
                        disabled={!first}
                        onClick={brainCheck}
                      >
                        <Brain aria-hidden />
                        Brain Check
                      </button>
                    )}
                  </div>
                </div>
              )}
              {win && (
                <div className="ps-victory ps-panel">
                  <div className="ps-praise">
                    <CircleCheck className="ps-excellent" aria-hidden />
                    <div className="ps-review-message">
                      <h3>
                        {attempts.length > 1
                          ? correctedPraise
                          : "Great job! You put the story in order!"}
                      </h3>
                      <p>
                        First, Dan <span>felt scared</span>. Then he{" "}
                        <span>asked for a bandage</span>.
                      </p>
                    </div>
                    <VoiceButton
                      audio={audio}
                      prompt={attempts.length > 1 ? "corrected" : "praise"}
                      label="Hear the praise again"
                    />
                  </div>
                  <div className="ps-actions">
                    <button
                      type="button"
                      className="ps-primary"
                      onClick={() => {
                        setStep("story");
                        audio.play("story", pictures);
                      }}
                    >
                      <Play aria-hidden fill="currentColor" />
                      Hear the story
                    </button>
                    <button type="button" className="ps-secondary" onClick={finish}>
                      Finish <ChevronRight aria-hidden />
                    </button>
                  </div>
                </div>
              )}
              {replaying && (
                <StoryReplay
                  pictures={pictures}
                  audio={audio}
                  onBack={() => {
                    audio.stop();
                    setStep("win");
                  }}
                />
              )}
            </div>
            {audio.error && (
              <p className="ps-alert" role="status">
                Sound is unavailable. You can still follow the pictures.
              </p>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
