import { ChevronRight, Lightbulb, X } from "lucide-react";
import friends from "@/assets/dan-daria-thinking.webp";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import type { StoryPhaseProps } from "@/types/story";
import { AudioButton } from "../AudioButton";
import { CoinReceipt } from "../CoinRewards";
import { useListen } from "./ListenButton";
import "./question-welcome.css";

const instructions = "Think about the story. Tap your answer. Clues can show you pictures.";

export function QuestionWelcome({
  previousEarned = 0,
  ttsSpeed,
  onClose,
  onComplete,
}: StoryPhaseProps) {
  const voice = useListen(ttsSpeed);
  function start() {
    voice.cancel();
    onComplete({
      phase: "intro-questions",
      completed: true,
      attempts: [],
      first_attempt_accuracy: 1,
    });
  }
  return (
    <div className="question-welcome">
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
        <CoinReceipt earned={previousEarned} label={COIN_ECONOMY["read-listen"].label} />
      </header>
      <div className="qw-body">
        <figure aria-hidden="true">
          <img alt="" src={friends} />
          <em>?</em>
        </figure>
        <article>
          <h1>Question Time</h1>
          <div className="qw-prompt">
            <AudioButton
              ariaLabel="Listen to instructions"
              tone="primary"
              size="lg"
              playing={voice.isPlaying(instructions)}
              onClick={() => void voice.toggle(instructions)}
            />
            <p>
              Think about the story.
              <br />
              Tap your answer.
            </p>
          </div>
          <aside>
            <b>
              <Lightbulb fill="#ffd54d" aria-hidden /> Clues
            </b>{" "}
            can show you pictures.
          </aside>
          <button className="qw-start" type="button" onClick={start}>
            Start <ChevronRight aria-hidden />
          </button>
        </article>
      </div>
    </div>
  );
}
