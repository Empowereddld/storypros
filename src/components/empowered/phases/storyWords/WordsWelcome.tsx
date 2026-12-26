import { ChevronRight, Sparkle, X } from "lucide-react";
import dan from "@/assets/child-avatar.png";
import type { StoryPhaseProps } from "@/types/story";
import { CoinPill } from "../../CoinRewards";
import { useListen } from "../ListenButton";
import { Picture, Sound } from "./WordPictures";
import { buildRounds } from "./lesson";
import "./words.css";
import "./welcome.css";

const greeting = "Let’s learn three words.";

export function WordsWelcome({ storyData, onComplete, onClose, ttsSpeed }: StoryPhaseProps) {
  const voice = useListen(ttsSpeed);
  const rounds = buildRounds(storyData.vocabulary_words);
  function start() {
    voice.cancel();
    onComplete({
      phase: "intro-vocabulary",
      completed: true,
      attempts: [],
      first_attempt_accuracy: 1,
    });
  }

  return (
    <section className="sw-activity sw-welcome" aria-label="Story Words">
      <header className="sw-header">
        <div className="sw-left">
          <button type="button" aria-label="Quit story" onClick={onClose}>
            <X aria-hidden />
          </button>
        </div>
        <CoinPill />
      </header>
      <div className="sw-welcome-scroll">
        <div className="sw-welcome-sheet">
          <h1>Story Words</h1>
          <div className="sw-welcome-card">
            <div className="sw-sky">
              <svg
                className="sw-clouds"
                aria-hidden
                viewBox="0 0 800 300"
                preserveAspectRatio="none"
              >
                <path d="M0 98C40 85 82 119 82 156Q119 143 139 181H0Z M800 179Q757 167 725 214C688 202 656 216 646 245Q615 238 589 270H800Z M295 55Q307 28 332 32C344 5 389 7 393 38Q419 34 428 55Z" />
              </svg>
              <Sparkle aria-hidden fill="currentColor" className="sw-star" />
              <Sparkle aria-hidden fill="currentColor" className="sw-star-small" />
              <img src={dan} alt="" draggable={false} />
              <div className="sw-bubble">
                <Sound voice={voice} text={greeting} label="Listen to Dan" />
                <p>{greeting}</p>
              </div>
            </div>
            <div className="sw-preview-words">
              {rounds.map(({ word, name, art }) => (
                <button
                  key={word}
                  type="button"
                  aria-label={"Hear " + word}
                  aria-pressed={voice.isPlaying(word)}
                  onClick={() => void voice.toggle(word)}
                >
                  <Picture art={art} />
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="sw-nav">
            <button type="button" onClick={start}>
              Start <ChevronRight aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
