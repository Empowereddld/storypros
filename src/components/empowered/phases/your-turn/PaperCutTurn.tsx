import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Lightbulb,
  MessageCircleHeart,
  MessageCircleMore,
  Pointer,
  Sparkles,
  X,
} from "lucide-react";
import type { ConnectionChoice, PersonalConnectionData, StoryPhaseProps } from "@/types/story";
import { resolveStoryImage } from "@/services/storyImages";
import daria from "@/assets/daria-waving.webp";
import painting from "@/assets/brain-breaks/break-daria-paint.webp";
import { CoinPill } from "../../CoinRewards";
import { useVillageSettings } from "../../village/useVillageSettings";
import { useListen } from "../ListenButton";
import { useTurnVoice } from "./useTurnVoice";
import s from "./YourTurn.module.css";

type Guide = NonNullable<PersonalConnectionData["guide"]>;
type View = "welcome" | "choices" | ConnectionChoice | "example";
const finishCue = "When you’re ready, tap Finish story.";

function Daria() {
  return <span className={s.portrait} aria-hidden style={{ backgroundImage: `url(${daria})` }} />;
}

export function PaperCutTurn({
  guide,
  storyData,
  onClose,
  onComplete,
  ttsSpeed,
  previousEarned,
  itemProgress,
  onItemProgress,
}: StoryPhaseProps & { guide: Guide }) {
  const [view, setView] = useState<View>(
    itemProgress?.phase === "personal-connection" ? "choices" : "welcome",
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const lastTap = useRef<MouseEvent<HTMLButtonElement> | null>(null);
  const { reduce } = useVillageSettings();
  const choice = typeof view === "object" ? view : undefined;
  const step = typeof view === "object" ? view.id : view;
  const own = step === "own";
  const example = view === "example";
  const question = storyData.personal_connection.prompt;
  const coach = own ? "You can say it or just think it." : "You can say it with me if you like.";
  const sentence = example ? guide.example : choice?.sentence;
  const lines =
    view === "welcome"
      ? [guide.welcome + " " + guide.bridge]
      : view === "choices"
        ? [question + " " + guide.instruction]
        : example
          ? [guide.example, finishCue]
          : [view.sentence, coach, finishCue];
  const voice = useListen(ttsSpeed);
  const { quiet, speaker } = useTurnVoice(voice, step, lines);
  const art = resolveStoryImage(storyData.id, "your-turn.webp");
  const dan = resolveStoryImage(storyData.id, "vocab-calm.webp");

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function go(event: MouseEvent<HTMLButtonElement>, next: View | "finish") {
    // Start and Skip can occupy the same spot. Do not treat the second
    // tap of a double tap as permission to finish the whole story.
    const last = lastTap.current;
    if (
      event.detail &&
      last?.detail &&
      event.timeStamp - last.timeStamp < 350 &&
      Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY) < 22
    )
      return;
    lastTap.current = event;
    quiet();
    if (next === "finish") {
      // The choice is private. Only StoryEngine awards story completion,
      // even when a child passes on the optional reflection.
      onComplete({
        phase: "personal-connection",
        attempts: [],
        first_attempt_accuracy: 1,
        completed: view !== "choices",
      });
    } else {
      if (next === "choices") onItemProgress?.({ phase: "personal-connection", index: 1 });
      setView(next);
    }
  }

  function picture(item: ConnectionChoice) {
    return (
      <span
        className={s.art}
        role="img"
        aria-label={item.alt}
        style={art ? { backgroundImage: `url(${art})` } : undefined}
      />
    );
  }
  const ownIdea = guide.choices.find((item) => item.id === "own");
  const Icon = example ? Sparkles : own ? MessageCircleMore : Heart;

  return (
    <div className={s.turn} data-quiet-celebration={reduce || undefined}>
      <header>
        <button
          type="button"
          aria-label="Quit story"
          onClick={() => {
            quiet();
            onClose();
          }}
        >
          <X aria-hidden />
        </button>
        <h1>
          <MessageCircleHeart aria-hidden />
          Your Turn
        </h1>
        <CoinPill earned={previousEarned} />
      </header>

      {view === "choices" ? (
        <section className={s.choose}>
          <div className={s.question}>
            <Daria />
            <div>
              <h2 ref={heading} tabIndex={-1}>
                {question}
              </h2>
              <p>
                <Pointer aria-hidden />
                {guide.instruction}
              </p>
            </div>
            {speaker("Hear the question")}
          </div>
          <div className={s.choices}>
            {guide.choices.map((item) => (
              <div key={item.id} className={s.tile} data-picture={item.id}>
                <button
                  type="button"
                  className={s.pick}
                  aria-label={item.name}
                  onClick={(e) => go(e, item)}
                >
                  <span className={s.scene}>{picture(item)}</span>
                  <span className={s.name}>{item.name}</span>
                </button>
                {speaker("Hear " + item.name, item.name, "label-" + item.id)}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section key={step} className={s.feature} data-picture={step}>
          <div className={s.hero}>
            {choice && picture(choice)}
            {example && (
              <img className={s.paint} src={painting} alt="Daria paints a picture of a flower." />
            )}
            {view === "welcome" && dan && (
              <div
                className={s.dan}
                style={{ backgroundImage: `url(${dan})` }}
                role="img"
                aria-label="Dan takes a deep breath with a hand on his chest."
              />
            )}
          </div>
          {view === "welcome" ? (
            <div className={s.welcome}>
              <div className={s.say}>
                <h2 ref={heading} tabIndex={-1}>
                  Dan
                </h2>
                {speaker("Hear Dan")}
              </div>
              <p>{guide.welcome}</p>
              <p>{guide.bridge}</p>
            </div>
          ) : (
            <div className={s.model}>
              <div className={s.phrase}>
                <div className={s.label}>
                  <Icon aria-hidden />
                  {example ? "Daria’s example" : own ? "Your idea" : choice?.name}
                </div>
                <div className={s.say}>
                  <h2 ref={heading} tabIndex={-1}>
                    {sentence}
                  </h2>
                  {speaker("Hear the sentence")}
                </div>
              </div>
              {!example && (
                <div className={s.coach}>
                  {!own && <Daria />}
                  <p>{coach}</p>
                </div>
              )}
              {own && (
                <button className={s.example} onClick={(e) => go(e, "example")}>
                  <Lightbulb aria-hidden />
                  Show me an example
                </button>
              )}
              {example && ownIdea && (
                <button className={s.example} onClick={(e) => go(e, ownIdea)}>
                  <MessageCircleMore aria-hidden />
                  My own idea
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {sentence && (
        <p className={s.cue}>
          When you’re ready, tap <strong>Finish story</strong>.
        </p>
      )}
      <footer>
        {view === "welcome" ? (
          <button className={s.primary} onClick={(e) => go(e, "choices")}>
            Start <ChevronRight aria-hidden />
          </button>
        ) : view === "choices" ? (
          <button className={s.skip} onClick={(e) => go(e, "finish")}>
            Skip and finish <ChevronRight aria-hidden />
          </button>
        ) : (
          <>
            <button className={s.secondary} onClick={(e) => go(e, "choices")}>
              <ChevronLeft aria-hidden />
              All choices
            </button>
            <button className={s.primary} onClick={(e) => go(e, "finish")}>
              Finish story <ChevronRight aria-hidden />
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
