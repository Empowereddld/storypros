/* ---------------------------------------------
 * Story Engine - Phase Machine
 * Orchestrates the full story flow:
 *   Slides -> Comprehension -> Sequencing ->
 *   Immediate Retell -> Vocab Intro -> Vocab Quiz ->
 *   Sentence Builder -> Delayed Retell ->
 *   Phonological -> Joke -> Personal Connection ->
 *   Story Complete
 *
 * Each phase reports its result; the engine
 * accumulates and passes them to StoryComplete.
 *
 * Pause/resume: a checkpoint is saved after every
 * completed phase. Re-entering a story with a
 * checkpoint offers "Keep going" or "Start over".
 * --------------------------------------------- */

import { useState, useCallback, useEffect, useRef } from "react";
import { PAPER_CUT } from "../reading/paperCut";
import { PaperCutResume } from "./PaperCutResume";
import { savedItem } from "./paperCutProgress";
import { useNextActivityArt } from "./useNextActivityArt";
import { MAX_STORY_COINS } from "@/services/coinEconomy";
import { PHASE_ORDER } from "@/services/storyPhases";
import type { StoryData, StoryPhase, PhaseResult, ItemProgress } from "@/types/story";
import { recordCompletedPhase, recordStoryCompletion, getPaperPlanes } from "@/services/progress";
import {
  type WordProgress,
  saveCheckpoint,
  getCheckpoint,
  clearCheckpoint,
} from "@/services/checkpoint";
import {
  startCoinSession,
  getSessionCoins,
  getSessionStartBalance,
  earnCoins,
} from "@/services/coins";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import { playCoinReward, stopCoinReward } from "@/lib/coinSound";
import { isSpeaking } from "@/services/tts";
import { useAuth } from "@/contexts/AuthContext";
import { TactileButton } from "../TactileButton";
import { AuthBackdrop, MiniPlane, Star, StoryProsLogo } from "../StoryProsBrand";
import { ChevronRightIcon, PaperPlaneIcon } from "../StoryProsUi";
import { resolveStoryImage } from "@/services/storyImages";

// Phase components
import { StorySlidesPhase } from "./StorySlidesPhase";
import { ComprehensionPhase } from "./ComprehensionPhase";
import { PaperCutOrder } from "./paper-cut-order/PaperCutOrder";
import { SequencingPhase } from "./SequencingPhase";
import { ImmediateRetellPhase } from "./ImmediateRetellPhase";
import { VocabularyIntroPhase } from "./VocabularyIntroPhase";
import { WordsWelcome } from "./storyWords/WordsWelcome";
import { PaperCutWords } from "./storyWords/PaperCutWords";
import { hasPaperCutWords } from "./storyWords/lesson";
import { VocabularyQuizPhase } from "./VocabularyQuizPhase";
import { SentenceBuilderPhase } from "./SentenceBuilderPhase";
import { SentenceWelcome } from "./SentenceWelcome";
import { QuestionWelcome } from "./QuestionWelcome";
import { BrainBreakPhase } from "./BrainBreakPhase";
import { DelayedRetellPhase } from "./DelayedRetellPhase";
import { RetellCheckPhase } from "./RetellCheckPhase";
import { PaperCutRetell } from "./retell/PaperCutRetell";
import { hasPaperCutRetell } from "./retell/lesson";
import { PhonologicalPhase } from "./PhonologicalPhase";
import { hasPaperCutRhymes } from "./rhyme-time/lesson";
import { RhymeRecap } from "./rhyme-time/PaperCutRhymes";
import { PaperCutJoke } from "./joke-time/PaperCutJoke";
import { JokePhase } from "./JokePhase";
import { PersonalConnectionPhase } from "./PersonalConnectionPhase";
import { StoryCompletePhase } from "./StoryCompletePhase";
import { SectionIntro, type Buddy } from "./SectionIntro";
import { DevNavProvider, DevPhaseNav } from "./DevPhaseNav";

/* Section intro copy — one screen before each activity.
 * Buddies alternate so the same voice never runs the whole session. */
const SECTION_INTROS: Partial<Record<StoryPhase, { title: string; buddy: Buddy; script: string }>> =
  {
    "intro-questions": {
      title: "Question Time",
      buddy: "dan",
      script: "Read or listen to the question. Then choose the best answer.",
    },
    "intro-sequencing": {
      title: "Put It In Order",
      buddy: "daria",
      script: "Put the story pictures in order, from what happened first to what happened last.",
    },
    "intro-vocabulary": {
      title: "Story Words",
      buddy: "dan",
      script:
        "Let's practise some words from the story. Tap each picture to hear the word and learn more about it.",
    },
    "intro-sentences": {
      title: "Build a Sentence",
      buddy: "daria",
      script: "Choose the word that makes the sentence make sense. Tap or drag it into place.",
    },
    "intro-jokes": {
      title: "Joke",
      buddy: "dan",
      script:
        "Some words can mean more than one thing. Learn the meanings, then listen to the joke and see what makes it funny.",
    },
    "intro-phonological": {
      title: "Sound Play",
      buddy: "daria",
      script:
        "Listen to the word. Then choose the answer that rhymes or starts with the same sound.",
    },
    "intro-retell": {
      title: "Tell the Story",
      buddy: "dan",
      script:
        "Now tell the story in your own words. Use the pictures and hints to help you remember.",
    },
  };

// Only these completion receipts are shown on a standard activity introduction.
const COMPLETED_TITLES: Partial<Record<StoryPhase, string>> = {
  slides: COIN_ECONOMY["read-listen"].label,
  comprehension: COIN_ECONOMY.comprehension.label,
  "vocab-quiz": COIN_ECONOMY.vocabulary.label,
  phonological: COIN_ECONOMY.sounds.label,
};

interface StoryEngineProps {
  storyData: StoryData;
  onFinish: () => void; // called when child exits story (complete or quit)
}

export function StoryEngine({ storyData, onFinish }: StoryEngineProps) {
  const { activeChild } = useAuth();
  const ttsSpeed = activeChild?.ttsSpeed ?? "normal";
  const childId = activeChild?.id ?? "demo";

  // A checkpoint exists when a previous session ended mid-story
  const [checkpoint] = useState(() => getCheckpoint(childId, storyData.id));
  const [showResumePrompt, setShowResumePrompt] = useState(
    !!checkpoint && checkpoint.phaseIndex > 0,
  );
  const [initialPage, setInitialPage] = useState(
    checkpoint?.phaseIndex === 0 ? checkpoint.slideIndex : undefined,
  );
  const guided = storyData.id === PAPER_CUT;
  const [itemProgress, setItemProgress] = useState<ItemProgress>();
  // A running subtotal is for the closing message only. Each individual award
  // is still granted once by the wallet, never by restoring a checkpoint.
  const carried = useRef(0);
  const [wordProgress, setWordProgress] = useState<WordProgress>();
  const handled = useRef<PhaseResult[] | null>(null);

  const [phaseIndex, setPhaseIndex] = useState(0);
  const [previousEarned, setPreviousEarned] = useState(0);
  const [rhymeAward, setRhymeAward] = useState<number>();
  const [phaseResults, setPhaseResults] = useState<PhaseResult[]>([]);
  const [paperPlanesEarned, setPaperPlanesEarned] = useState(0);
  const [totalPaperPlanes, setTotalPaperPlanes] = useState(getPaperPlanes());
  const [previousPaperPlanes, setPreviousPaperPlanes] = useState(getPaperPlanes());

  // Coins are earned inside the activities; this scopes the tally to this story.
  useEffect(() => {
    startCoinSession(storyData.id);
    document.addEventListener("visibilitychange", stopCoinReward);
    return () => {
      document.removeEventListener("visibilitychange", stopCoinReward);
      stopCoinReward();
    };
  }, [storyData.id]);

  const currentPhase = PHASE_ORDER[phaseIndex];
  useNextActivityArt(storyData, showResumePrompt ? undefined : PHASE_ORDER[phaseIndex + 1]);

  const saveProgress = useCallback(
    (item?: ItemProgress, words?: WordProgress) => {
      if (item && item.phase !== currentPhase) return;
      saveCheckpoint(childId, storyData.id, phaseIndex, phaseResults, undefined, words, {
        itemProgress: item,
        earnedSoFar: carried.current + getSessionCoins(),
      });
    },
    [currentPhase, phaseIndex, childId, storyData.id, phaseResults],
  );

  const handleResume = useCallback(() => {
    if (checkpoint) {
      if (guided) {
        setItemProgress(savedItem(checkpoint, storyData));
        const earned = checkpoint.earnedSoFar;
        carried.current =
          earned && Number.isInteger(earned) && earned > 0 && earned <= MAX_STORY_COINS
            ? earned
            : 0;
      }
      setWordProgress(checkpoint.wordProgress);
      setPhaseResults(checkpoint.phaseResults);
      setPhaseIndex(Math.min(checkpoint.phaseIndex, PHASE_ORDER.length - 1));
    }
    setShowResumePrompt(false);
  }, [checkpoint, guided, storyData]);

  const handleStartOver = useCallback(() => {
    clearCheckpoint(childId, storyData.id);
    setInitialPage(undefined);
    setShowResumePrompt(false);
  }, [childId, storyData.id]);

  const handlePhaseComplete = useCallback(
    (result: PhaseResult, earned = 0, nextWords?: WordProgress) => {
      // The same Continue button can be tapped twice before React redraws.
      if (handled.current === phaseResults) return;
      handled.current = phaseResults;
      const updated = [...phaseResults, result];
      setPhaseResults(updated);
      setItemProgress(undefined);

      recordCompletedPhase(result);

      // If story complete phase just finished, we're done
      if (result.phase === "story-complete") {
        onFinish();
        return;
      }

      // If we're about to enter story-complete, calculate scores first
      const nextIdx = phaseIndex + 1;
      const nextPhase = PHASE_ORDER[nextIdx];
      let award = earned;
      if (nextPhase === "story-complete") {
        recordStoryCompletion(storyData.id, updated);
        award = earnCoins({
          storyId: storyData.id,
          activity: "story-complete",
          amount: COIN_ECONOMY["story-complete"].completion,
          label: "Story finished!",
        });
        setPaperPlanesEarned(carried.current + getSessionCoins());
        setTotalPaperPlanes(getPaperPlanes());
        setPreviousPaperPlanes(getSessionStartBalance());
        // Story finished - the checkpoint has served its purpose
        clearCheckpoint(childId, storyData.id);
      } else {
        // Mid-story - save where we are so an interrupted
        // session resumes at the start of the next phase
        setWordProgress(nextWords);
        saveCheckpoint(
          childId,
          storyData.id,
          nextIdx,
          updated,
          undefined,
          nextWords,
          guided ? { earnedSoFar: carried.current + getSessionCoins() } : undefined,
        );
      }

      // The recap is only shown on a live finish, never on resume. Zero is a
      // completed replay, distinct from an absent recap or an unearned bonus.
      const recap = result.phase === "phonological" && hasPaperCutRhymes(storyData);
      setRhymeAward(recap ? award : undefined);
      setPreviousEarned(recap ? 0 : award);
      // Word cards are individual items. The retell check starts with its own voice prompt.
      if (
        award > 0 &&
        result.phase !== "vocab-intro" &&
        nextPhase !== "retell-check" &&
        !isSpeaking()
      ) {
        void playCoinReward();
      }
      setPhaseIndex(nextIdx);
    },
    [phaseResults, phaseIndex, storyData, onFinish, childId, guided],
  );

  const handleClose = useCallback(() => {
    // The latest completed phase or guided item
    // is already saved, so the child can pick up later.
    onFinish();
  }, [onFinish]);

  // Common props for all phase components
  const phaseProps = {
    storyData,
    previousEarned,
    onComplete: handlePhaseComplete,
    onClose: handleClose,
    itemProgress,
    onItemProgress: guided ? saveProgress : undefined,
    ttsSpeed,
    childId,
  };

  const guidedOrder =
    storyData.id === "dan-and-the-paper-cut" &&
    (currentPhase === "intro-sequencing" || currentPhase === "sequencing") &&
    storyData.slides.length === 6 &&
    storyData.slides.every((slide, index) => slide.position === index + 1) &&
    storyData.slides[3].story_element === "emotion" &&
    storyData.slides[4].story_element === "action";

  function renderPhase() {
    if (guided && currentPhase === "intro-questions") return <QuestionWelcome {...phaseProps} />;
    if (currentPhase === "intro-vocabulary" && hasPaperCutWords(storyData)) {
      return <WordsWelcome {...phaseProps} />;
    }
    if (
      (currentPhase === "vocab-intro" || currentPhase === "vocab-quiz") &&
      hasPaperCutWords(storyData)
    ) {
      return (
        <PaperCutWords
          key={currentPhase}
          {...phaseProps}
          phase={currentPhase}
          saved={wordProgress}
          onSave={(words) => saveProgress(undefined, words)}
          onReview={(attempts) =>
            handlePhaseComplete(
              { phase: "vocab-intro", attempts: [], first_attempt_accuracy: 1, completed: true },
              0,
              { step: 0, attempts },
            )
          }
        />
      );
    }
    if (guidedOrder) {
      return <PaperCutOrder {...phaseProps} intro={currentPhase === "intro-sequencing"} />;
    }
    if (
      currentPhase === "intro-sentences" &&
      storyData.id === "dan-and-the-paper-cut" &&
      storyData.target_connective === "because"
    ) {
      return (
        <SentenceWelcome
          {...phaseProps}
          wordsComplete={phaseResults.some((r) => r.phase === "vocab-quiz" && r.completed)}
        />
      );
    }
    if (
      (currentPhase === "intro-jokes" || currentPhase === "joke") &&
      storyData.id === "dan-and-the-paper-cut" &&
      storyData.joke.word === "stick" &&
      storyData.joke.joke_text.split("\n").length === 3 &&
      storyData.joke.explanation?.length === 2
    ) {
      return <PaperCutJoke {...phaseProps} phase={currentPhase} />;
    }
    if (currentPhase === "intro-retell" && rhymeAward !== undefined) {
      return (
        <RhymeRecap
          {...phaseProps}
          previousEarned={rhymeAward}
          onContinue={() => setRhymeAward(undefined)}
        />
      );
    }
    // Keep the recording in memory across phases. Only Story Check marks and position persist.
    if (
      (currentPhase === "intro-retell" ||
        currentPhase === "delayed-retell" ||
        currentPhase === "retell-check") &&
      hasPaperCutRetell(storyData)
    ) {
      return (
        <PaperCutRetell key={childId + ":" + storyData.id} {...phaseProps} phase={currentPhase} />
      );
    }
    const intro = currentPhase ? SECTION_INTROS[currentPhase] : undefined;
    if (intro) {
      return (
        <SectionIntro
          title={intro.title}
          earned={previousEarned}
          completedTitle={COMPLETED_TITLES[PHASE_ORDER[phaseIndex - 1]]}
          buddy={intro.buddy}
          script={intro.script}
          onNext={() =>
            handlePhaseComplete({
              phase: currentPhase,
              attempts: [],
              first_attempt_accuracy: 1,
              completed: true,
            })
          }
        />
      );
    }
    switch (currentPhase) {
      case "slides":
        return <StorySlidesPhase {...phaseProps} phaseData={{ slideIndex: initialPage }} />;
      case "comprehension":
        return <ComprehensionPhase {...phaseProps} />;
      case "sequencing":
        return <SequencingPhase {...phaseProps} />;
      case "immediate-retell":
        return <ImmediateRetellPhase {...phaseProps} />;
      case "vocab-intro":
        return <VocabularyIntroPhase {...phaseProps} />;
      case "vocab-quiz":
        return <VocabularyQuizPhase {...phaseProps} />;
      case "brain-break":
        return <BrainBreakPhase {...phaseProps} variant="breaks" />;
      case "brain-break-2":
        return <BrainBreakPhase {...phaseProps} variant="games" />;
      case "sentence-builder":
        return <SentenceBuilderPhase {...phaseProps} />;
      case "delayed-retell":
        return <DelayedRetellPhase {...phaseProps} />;
      case "retell-check":
        return <RetellCheckPhase {...phaseProps} />;
      case "phonological":
        return <PhonologicalPhase {...phaseProps} />;
      case "joke":
        return <JokePhase {...phaseProps} />;
      case "personal-connection":
        return <PersonalConnectionPhase {...phaseProps} />;
      case "story-complete":
        return (
          <StoryCompletePhase
            {...phaseProps}
            phaseData={{
              phaseResults,
              paperPlanesEarned,
              totalPaperPlanes,
              previousPaperPlanes,
            }}
          />
        );
      default:
        return null;
    }
  }

  // -- Resume prompt --
  if (showResumePrompt && checkpoint) {
    if (guided)
      return (
        <PaperCutResume
          story={storyData}
          speed={ttsSpeed}
          checkpoint={checkpoint}
          resume={handleResume}
          restart={handleStartOver}
        />
      );
    const done = checkpoint.phaseIndex;
    const total = PHASE_ORDER.length - 1; // story-complete isn't a playable step
    const percent = Math.round((done / total) * 100);
    const cover = resolveStoryImage(storyData.id, storyData.slides[0]?.image);

    return (
      <div className="relative flex h-full w-full flex-col overflow-y-auto bg-cream px-5">
        <AuthBackdrop />
        <Star className="absolute left-8 top-28 z-10 h-4 w-4 text-secondary animate-sparkle" />
        <Star className="absolute right-8 top-44 z-10 h-4 w-4 text-primary/35 animate-sparkle" />
        <MiniPlane className="absolute right-10 top-24 z-10 h-7 w-7 rotate-[18deg] text-secondary animate-float" />

        <div className="relative z-10 mx-auto flex w-full max-w-[600px] items-center pt-5">
          <StoryProsLogo layout="row" size="sm" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center py-6">
          <div className="overflow-hidden rounded-[28px] border-[6px] border-card bg-card shadow-soft animate-pop-in">
            {cover ? (
              <div className="aspect-video w-full overflow-hidden rounded-[20px] bg-accent/40">
                <img
                  src={cover}
                  alt=""
                  className="h-full w-full object-cover object-[center_30%]"
                />
              </div>
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-[20px] bg-accent/50">
                <PaperPlaneIcon className="h-16 w-16 text-secondary" />
              </div>
            )}
            <div className="px-5 pb-5 pt-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-secondary-deep">
                Welcome back
              </p>
              <h2 className="mt-1.5 font-display text-[28px] font-extrabold leading-tight text-primary">
                Keep going?
              </h2>
              <p className="mt-2 text-[15px] font-extrabold leading-snug text-ink">
                {storyData.title}
              </p>

              <div className="mt-5">
                <div
                  className="h-3 overflow-hidden rounded-full bg-accent/60"
                  role="progressbar"
                  aria-label={`${done} of ${total} parts done`}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs font-extrabold text-primary">
                  {done} of {total} parts done · {percent}%
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <TactileButton
                  className="h-12"
                  onClick={handleResume}
                  leadingIcon={<ChevronRightIcon />}
                >
                  Keep going
                </TactileButton>
                <TactileButton className="h-12" variant="ghost" onClick={handleStartOver}>
                  Start over
                </TactileButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const overallProgress = Math.min(100, (phaseIndex / (PHASE_ORDER.length - 1)) * 100);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-cream">
      <DevNavProvider>
        <DevPhaseNav
          phases={PHASE_ORDER}
          index={phaseIndex}
          onChange={(i: number) => {
            setWordProgress(undefined);
            setItemProgress(undefined);
            setPreviousEarned(0);
            setRhymeAward(undefined);
            setPhaseIndex(Math.max(0, Math.min(PHASE_ORDER.length - 1, i)));
          }}
        />
        <div className="relative min-h-0 flex-1">
          {currentPhase !== "story-complete" && (
            <div
              className="absolute inset-x-0 top-0 z-40 h-1 bg-accent/40"
              role="progressbar"
              aria-label="Whole story progress"
              aria-valuenow={Math.round(overallProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          )}
          {renderPhase()}
        </div>
      </DevNavProvider>
    </div>
  );
}
