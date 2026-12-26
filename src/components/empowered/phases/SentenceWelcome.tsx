import { Check, ChevronRight, Sparkle, X } from "lucide-react";
import daria from "@/assets/daria-pointing.webp";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import { resolveStoryImage } from "@/services/storyImages";
import type { StoryPhaseProps } from "@/types/story";
import { AudioButton } from "../AudioButton";
import { CoinPill } from "../CoinRewards";
import { useListen } from "./ListenButton";
import "./storyWords/words.css";
import "./sentence-welcome.css";

const opening = "Daria smiled";
const ending = "the plane flew.";
const prompt = "Tap the ending that tells why.";
const narration = `${opening} because ${ending} ${prompt}`;

// A worked example that doesn't give away any of the three scored endings.
export function SentenceWelcome({
  storyData,
  previousEarned = 0,
  wordsComplete,
  ttsSpeed,
  onClose,
  onComplete,
}: StoryPhaseProps & { wordsComplete: boolean }) {
  const voice = useListen(ttsSpeed);

  function start() {
    voice.cancel();
    onComplete({
      phase: "intro-sentences",
      completed: true,
      attempts: [],
      first_attempt_accuracy: 1,
    });
  }

  return (
    <div className="sw-activity sentence-welcome">
      <header className="sw-header">
        <div className="sw-left">
          <button
            type="button"
            aria-label="Quit story"
            onClick={() => {
              voice.cancel();
              onClose();
            }}
          >
            <X aria-hidden />
          </button>
        </div>
        <div className="sentence-previous">
          {wordsComplete && (
            <>
              <Check aria-hidden strokeWidth={3.5} />
              {COIN_ECONOMY.vocabulary.label}
              <span className="sr-only"> complete</span>
            </>
          )}
        </div>
        <CoinPill earned={previousEarned} />
      </header>
      <div className="sentence-scroll">
        <div className="sentence-sheet">
          <h1>Build a Sentence</h1>
          <div className="sentence-example">
            <div className="sentence-sky" aria-hidden="true">
              <svg className="sentence-clouds" viewBox="0 0 800 300" preserveAspectRatio="none">
                <path d="M0 98C40 85 82 119 82 156Q119 143 139 181H0Z" />
                <path d="M800 179Q757 167 725 214C688 202 656 216 646 245Q615 238 589 270H800Z" />
                <path d="M295 55Q307 28 332 32C344 5 389 7 393 38Q419 34 428 55Z" opacity=".52" />
              </svg>
              <svg className="sentence-flight" viewBox="0 0 300 140" preserveAspectRatio="none">
                <path
                  d="M6 130C55 125 150 110 160 61C171 4 81 31 111 79C148 136 262 56 295 6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <img src={daria} className="sentence-daria" alt="" draggable={false} />
              <img
                className="sentence-plane"
                src={resolveStoryImage(storyData.id, "vocab-paper-airplane.webp") ?? undefined}
                alt=""
                draggable={false}
              />
              <Sparkle className="sentence-glint" fill="currentColor" />
              <Sparkle className="sentence-glint" fill="currentColor" />
            </div>
            <div className="sentence-caption">
              <AudioButton
                ariaLabel="Listen to Daria"
                size="lg"
                tone="primary"
                playing={voice.isPlaying(narration)}
                onClick={() => void voice.toggle(narration)}
              />
              <p>
                {opening}{" "}
                <span>
                  <mark>because</mark> {ending}
                </span>
              </p>
            </div>
          </div>
          <p className="sentence-task">{prompt}</p>
          <div className="sw-nav">
            <button type="button" onClick={start}>
              Start <ChevronRight aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
