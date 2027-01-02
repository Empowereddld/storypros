import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ChevronRight, Lightbulb, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import { earnCoins } from "@/services/coins";
import { resolveStoryImage } from "@/services/storyImages";
import type { StoryPhaseProps } from "@/types/story";
import { CoinPill } from "../../CoinRewards";
import { useVillageSettings } from "../../village/useVillageSettings";
import { useDevSubSteps } from "../DevPhaseNav";
import { ListenButton, useListen } from "../ListenButton";
import "./joke-time.css";

const turns = ["question", "answer", "surprise", "why"] as const;
type Turn = (typeof turns)[number];
type Voice = ReturnType<typeof useListen>;
type Props = StoryPhaseProps & { phase: "intro-jokes" | "joke" };

const descriptions = {
  question: "Daria asks Dan a question. Dan smiles with his hands behind his back.",
  answer: "Dan gives a thumbs-up. Daria raises an eyebrow.",
  surprise: "A stick is stuck to Dan’s bandage. A leaf tickles his nose. Daria laughs.",
  twig: "A little wooden stick with green leaves.",
  finger: "A bandage sticking to a finger.",
  both: "The little branch stays on Dan’s bandage too.",
};

function Picture({ scene, file }: { scene: keyof typeof descriptions; file: string }) {
  const src = resolveStoryImage("dan-and-the-paper-cut", file);
  return (
    <div className="jt-picture" data-picture={scene} role="img" aria-label={descriptions[scene]}>
      {src && <span style={{ backgroundImage: 'url("' + src + '")' }} />}
    </div>
  );
}

function highlight(text: string) {
  return text
    .split(/(\bstick\b)/)
    .map((part, i) => (part === "stick" ? <b key={i}>{part}</b> : part));
}

function Listen({
  voice,
  text,
  primary = false,
  playing = false,
}: {
  voice: Voice;
  text: string;
  primary?: boolean;
  playing?: boolean;
}) {
  const active = playing || voice.isPlaying(text) || voice.isPlaying("prompt-" + text);
  return (
    <ListenButton
      className="jt-speaker"
      tone={primary ? "primary" : "quiet"}
      ariaLabel={"Hear " + text}
      playing={active}
      onClick={() => (active ? voice.cancel() : void voice.toggle(text))}
    />
  );
}

function Meaning({
  picture,
  file,
  text,
  explanation,
  voice,
}: {
  picture: "twig" | "finger" | "both";
  file: string;
  text: string;
  explanation?: string;
  voice: Voice;
}) {
  return (
    <div className="jt-card">
      <Picture scene={picture} file={file} />
      <div className="jt-caption">
        <div>
          {highlight(text)}
          {explanation && <p>{explanation}</p>}
        </div>
        <Listen voice={voice} text={explanation ? text + " " + explanation : text} />
      </div>
    </div>
  );
}

export function PaperCutJoke({
  storyData,
  phase,
  onComplete,
  onClose,
  ttsSpeed,
  itemProgress,
  onItemProgress,
}: Props) {
  const { joke } = storyData;
  const word = joke.word[0].toUpperCase() + joke.word.slice(1);
  const [question, answer, surprise] = joke.joke_text.split("\n");
  const reply = answer + " " + surprise;
  const { sound } = useVillageSettings();
  const [automatic, setAutomatic] = useState(sound);
  const [turn, setTurn] = useState<Turn>(
    itemProgress?.phase === "joke" ? turns[itemProgress.index] : "question",
  );
  useEffect(() => {
    if (phase === "joke") onItemProgress?.({ phase, index: turns.indexOf(turn) });
  }, [phase, turn, onItemProgress]);
  const intro = phase === "intro-jokes";
  const stage = intro ? "meanings" : turn;
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const viewport = useRef<HTMLDivElement>(null);
  const lastAdvance = useRef(-Infinity);
  const finished = useRef(false);
  const [replayScene, setReplayScene] = useState<Exclude<Turn, "why">>("question");
  const replaying = stage === "surprise" && voice.isPlaying("whole");
  const prompt = { meanings: word + ".", question, answer, surprise, why: "" }[stage];
  useDevSubSteps(
    intro ? 1 : turns.length,
    intro ? 0 : turns.indexOf(turn),
    (i) => setTurn(turns[i]),
    "scene",
  );

  // This component stays mounted across the introduction and the joke checkpoint.
  const enter = useEffectEvent(() => {
    if (automatic && prompt && !document.hidden) void voice.toggle(prompt, "prompt-" + prompt);
  });
  useEffect(() => {
    finished.current = false;
    viewport.current?.scrollTo(0, 0);
    viewport.current?.focus({ preventScroll: true });
    cancel();
    enter();
    // Reading progress must not restart the prompt for this scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, cancel]);

  useEffect(() => {
    function onVisibility() {
      if (document.hidden) cancel();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [cancel]);

  function togglePrompts() {
    cancel();
    setAutomatic(!automatic);
    if (!automatic && prompt) void voice.toggle(prompt, "prompt-" + prompt);
  }

  function hearWholeJoke() {
    if (replaying) return cancel();
    setReplayScene("question");
    // Only an explicit replay advances the pictures. Follow the recording at any speed.
    void voice.toggle(joke.joke_text, "whole", (position) => {
      if ("seconds" in position) {
        const time = position.seconds;
        setReplayScene(time < 2.5 ? "question" : time < 4.03 ? "answer" : "surprise");
      } else {
        const offset = position.charIndex;
        const replyStart = question.length + 1;
        setReplayScene(
          offset < replyStart
            ? "question"
            : offset <= replyStart + answer.length
              ? "answer"
              : "surprise",
        );
      }
    });
  }

  function quit() {
    cancel();
    onClose();
  }

  function finish() {
    if (finished.current) return;
    finished.current = true;
    cancel();
    if (intro) setTurn("question");
    const earned = intro
      ? 0
      : earnCoins({
          storyId: storyData.id,
          activity: "jokes",
          amount: COIN_ECONOMY.jokes.completion,
          label: "Joke complete!",
        });
    onComplete({ phase, completed: true, attempts: [], first_attempt_accuracy: 1 }, earned);
  }

  const why = stage === "why";
  const scene = replaying ? replayScene : stage;
  const dan = scene === "surprise" ? reply : answer;
  const next = stage === "question" ? "answer" : "surprise";
  const action = {
    meanings: "Tell me the joke",
    question: "Dan’s turn",
    answer: "See the surprise",
    surprise: "Keep going",
    why: "Keep going",
  }[stage];
  const revealed = stage === "surprise" || why;
  const again = (
    <button
      type="button"
      className={why ? "jt-secondary" : undefined}
      onClick={() => setTurn("question")}
    >
      <RotateCcw aria-hidden />
      Tell it again
    </button>
  );

  return (
    <section className="joke-time" aria-label="Joke Time">
      <header className="jt-header">
        <div>
          <button type="button" aria-label="Quit story" onClick={quit}>
            <X aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Automatic read-aloud"
            aria-pressed={automatic}
            onClick={togglePrompts}
          >
            {automatic ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
          </button>
        </div>
        <h1>
          <svg viewBox="0 0 50 42" aria-hidden>
            <path d="m2 14 45-12-12 37-15-12-6 8-1-13z" fill="#ffd246" />
            <path d="m2 14 45-12-34 20Z" fill="#fff398" />
            <path d="m13 22 34-20-29 22-4 11z" fill="#ee9c12" />
          </svg>
          Joke Time
        </h1>
        <CoinPill />
      </header>
      <div
        className="jt-viewport"
        ref={viewport}
        tabIndex={-1}
        role="group"
        aria-label={
          why
            ? "Why it’s funny"
            : intro
              ? "One word, two meanings"
              : stage === "question"
                ? "Daria’s turn"
                : "Dan’s turn"
        }
      >
        <div className="jt-content" data-stage={stage}>
          {scene === "meanings" || scene === "why" ? (
            <>
              {why ? (
                <h2>Why it’s funny</h2>
              ) : (
                <div>
                  <h2>One word, two meanings</h2>
                  <div className="jt-word">
                    <Listen voice={voice} text={word + "."} primary />
                    {word}
                  </div>
                </div>
              )}
              <div className="jt-pair">
                <Meaning
                  voice={voice}
                  picture={why ? "finger" : "twig"}
                  file={why ? joke.meaning_2.image : joke.meaning_1.image}
                  text={why ? question : joke.meaning_1.text}
                  explanation={why ? joke.explanation?.[0] : undefined}
                />
                <Meaning
                  voice={voice}
                  picture={why ? "both" : "finger"}
                  file={joke.meaning_2.image}
                  text={why ? surprise : joke.meaning_2.text}
                  explanation={why ? joke.explanation?.[1] : undefined}
                />
              </div>
            </>
          ) : (
            <div className="jt-card jt-comic">
              <Picture
                scene={scene}
                file={scene === "surprise" ? "joke-surprise.webp" : "joke-backyard.webp"}
              />
              <div className="jt-line" data-previous={stage !== "question" || undefined}>
                <div>
                  <span>Daria</span>
                  <p>{highlight(question)}</p>
                </div>
                <Listen
                  voice={voice}
                  text={question}
                  primary={scene === "question"}
                  playing={replaying && scene === "question"}
                />
              </div>
              {stage !== "question" && (
                <div
                  className="jt-line"
                  style={scene === "question" ? { visibility: "hidden" } : undefined}
                >
                  <div>
                    <span>Dan</span>
                    <p>{highlight(dan)}</p>
                  </div>
                  <Listen
                    voice={voice}
                    text={dan}
                    playing={replaying || voice.isPlaying("prompt-" + surprise)}
                    primary
                  />
                </div>
              )}
            </div>
          )}
          <div className="jt-actions">
            {stage === "surprise" && (
              <button type="button" className="jt-secondary" onClick={() => setTurn("why")}>
                <Lightbulb aria-hidden fill="#ffdb68" />
                Show me why
              </button>
            )}
            {why && again}
            <button
              type="button"
              className="jt-primary"
              onClick={(event) => {
                // Ignore a second advance from one double tap, but always let
                // the child stop audio or make the first tap after resuming.
                const now = performance.now();
                if (event.detail > 1 && now - lastAdvance.current < 380) return;
                lastAdvance.current = now;
                if (intro || revealed) finish();
                else setTurn(next);
              }}
            >
              {action}
              <ChevronRight aria-hidden />
            </button>
          </div>
          {stage === "surprise" && (
            <div className="jt-replay">
              {again}
              <button type="button" aria-pressed={replaying} onClick={hearWholeJoke}>
                <Volume2 aria-hidden />
                {replaying ? "Stop" : "Hear the joke"}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
