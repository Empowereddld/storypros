import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, Check, ChevronRight, RotateCcw, Sparkle, Volume2, VolumeX } from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import { ListenButton, useListen } from "../../ListenButton";
import { COPY, CHOICE_CARDS } from "../config";
import { chooseDanSquare, winningLine, type Board, type Mark } from "./ticTacToeRules";
import xSound from "@/assets/brain-breaks/tic-tac-toe-x.mp3";
import oSound from "@/assets/brain-breaks/tic-tac-toe-o.mp3";
import sparkleSound from "@/assets/brain-breaks/tic-tac-toe-spark.mp3";
import "./tic-tac-toe.css";

const intro = [
  "Want to play tic-tac-toe with me?",
  "You’re X. I’m O.",
  "Get three Xs in a line to win!",
];
const messages = {
  intro: { title: intro[0], detail: "", narration: intro },
  you: {
    title: "Your turn!",
    detail: "Tap an empty square.",
    narration: "Your turn! Tap an empty square.",
  },
  thinking: { title: "Dan’s turn", detail: "", narration: "Hmm, my turn!" },
  win: {
    title: "You won!",
    detail: "You got three in a line!",
    narration: "You won! You got three in a line!",
  },
  dan: {
    title: "I got three in a line!",
    detail: "Good game!",
    narration: "I got three in a line! Good game!",
  },
  tie: {
    title: "It’s a tie!",
    detail: "We filled the board!",
    narration: "It’s a tie! We filled the board!",
  },
};
type Step = keyof typeof messages | "placedX" | "placedO";
const samples = [
  [3, 4, 5],
  [1, 4, 7],
  [0, 4, 8],
];

function Piece({ mark }: { mark: Mark }) {
  return <span aria-hidden className="ttt-piece" data-piece={mark} />;
}

function Line({ cells }: { cells: number[] }) {
  // Centres of the three columns/rows, including the board's padding and gaps.
  const cx = (i: number) => 17.9 + (i % 3) * 32.1;
  const cy = (i: number) => 17.9 + Math.floor(i / 3) * 32.1;
  return (
    <svg className="ttt-streak" viewBox="0 0 100 100" aria-hidden>
      <line
        pathLength="1"
        x1={cx(cells[0])}
        y1={cy(cells[0])}
        x2={cx(cells[2])}
        y2={cy(cells[2])}
      />
    </svg>
  );
}

// Demonstrate each direction once, then leave the last example visible.
function Example({ reduce }: { reduce: boolean }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (reduce || frame === 11) return;
    const timer = window.setTimeout(() => setFrame(frame + 1), frame % 4 === 3 ? 1800 : 420);
    return () => window.clearTimeout(timer);
  }, [frame, reduce]);
  const sample = samples[reduce ? 0 : Math.floor(frame / 4)];
  const count = reduce ? 3 : frame % 4;
  return (
    <div className="ttt-board" role="img" aria-label="Three Xs in a line win the game">
      {Array.from({ length: 9 }, (_, i) => {
        const shown = sample.slice(0, count + 1).includes(i);
        return (
          <span className="ttt-tile" key={i} data-winner={(shown && count === 3) || undefined}>
            {shown && <Piece mark="X" />}
          </span>
        );
      })}
      {count === 3 && <Line cells={sample} />}
    </div>
  );
}

function Celebration() {
  return (
    <div className="ttt-shower" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const angle = (2 * Math.PI * i) / 18;
        return (
          <i
            key={i}
            style={
              {
                "--dx": Math.round(Math.cos(angle) * (i % 2 ? 1590 : 1950)) + "%",
                "--dy": Math.round(Math.sin(angle) * 1540 - 180) + "%",
                animationDelay: (i % 4) * 43 + "ms",
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

interface Props {
  onDone: () => void;
  onRestart?: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  automatic?: boolean;
}

export function TicTacToe({ onDone, onRestart, ttsSpeed = "normal", automatic }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const [step, setStep] = useState<Step>("intro");
  const [board, setBoard] = useState<Board>(() => Array(9).fill(null));
  const [demo, setDemo] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const effect = useRef<HTMLAudioElement | null>(null);
  const voice = useListen(ttsSpeed);
  const { cancel } = voice;
  const welcome = step === "intro";
  const finished = step === "win" || step === "dan" || step === "tie";
  const pose = step === "placedX" ? "you" : step === "placedO" ? "thinking" : step;
  const { title, detail, narration } = messages[pose];
  const line = finished ? winningLine(board) : null;
  const firstTurn = board.filter(Boolean).length <= 1;

  const playEffect = useEffectEvent((src: string) => {
    if (!enabled || document.hidden) return;
    effect.current?.pause();
    const audio = new Audio(src);
    effect.current = audio;
    if (src === sparkleSound) audio.volume = 0.42;
    void audio.play().catch(() => {});
  });

  const prompt = useEffectEvent(() => {
    if (!enabled || document.hidden || voice.isPlaying(pose)) return;
    if (
      welcome ||
      finished ||
      (step === "you" && board.every((c) => !c)) ||
      (step === "thinking" && firstTurn)
    )
      void voice.toggle(narration, pose);
  });

  useEffect(() => {
    function stopAudio() {
      cancel();
      effect.current?.pause();
    }
    function visibility() {
      if (document.hidden) stopAudio();
    }
    document.addEventListener("visibilitychange", visibility);
    if (!enabled) stopAudio();
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      stopAudio();
    };
  }, [enabled, cancel]);

  useEffect(() => {
    // Read the first exchange only. The speaker can replay any later cue.
    const timer = window.setTimeout(() => prompt(), 70);
    return () => {
      window.clearTimeout(timer);
      cancel();
    };
    // prompt is an Effect Event. Voice playback state must not restart the cue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, enabled, cancel]);

  useEffect(() => {
    if (step === "placedX") playEffect(xSound);
    if (step === "placedO") playEffect(oSound);
    if (finished) playEffect(sparkleSound);
    // playEffect reads current sound settings without replaying a previous move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, finished]);

  useEffect(() => {
    if (step === "thinking") {
      // Keep Dan visible while he thinks. Slower narration gets a longer beat.
      const pause = firstTurn ? (ttsSpeed === "slow" ? 2550 : 1800) : 1030;
      const timer = window.setTimeout(() => {
        const index = chooseDanSquare(board);
        if (index === undefined) return;
        const next = board.slice();
        next[index] = "O";
        setBoard(next);
        setLast(index);
        setStep("placedO");
      }, pause);
      return () => window.clearTimeout(timer);
    }
    if (step !== "placedX" && step !== "placedO") return;
    // Let the piece land before changing speakers or revealing a line.
    const timer = window.setTimeout(
      () => {
        if (winningLine(board)) setStep(step === "placedX" ? "win" : "dan");
        else if (board.every(Boolean)) setStep("tie");
        else setStep(step === "placedX" ? "thinking" : "you");
      },
      step === "placedX" ? 420 : 500,
    );
    return () => window.clearTimeout(timer);
  }, [board, step, firstTurn, ttsSpeed]);

  function start() {
    setBoard(Array(9).fill(null));
    setLast(null);
    setStep("you");
  }
  function place(i: number) {
    if (step !== "you" || board[i]) return;
    const next = board.slice();
    next[i] = "X";
    setBoard(next);
    setLast(i);
    setStep("placedX");
  }

  return (
    <section
      className="ttt"
      aria-label={CHOICE_CARDS.tictactoe.label}
      data-scene={welcome ? "intro" : finished ? step : "game"}
      data-reduce={reduce || undefined}
    >
      {automatic === undefined && (
        <div className="ttt-heading">
          {onRestart && (
            <button type="button" aria-label="All games" onClick={onDone}>
              <ArrowLeft />
              <span>All games</span>
            </button>
          )}
          <h2>{CHOICE_CARDS.tictactoe.label}</h2>
          {onRestart && (
            <button type="button" aria-label="Restart" onClick={onRestart}>
              <RotateCcw />
              <span>Restart</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Automatic voice prompts"
            aria-pressed={enabled}
            onClick={() => setLocalSound(!enabled)}
          >
            {enabled ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      )}
      <div className="ttt-area">
        <div className="ttt-layout">
          <div className="ttt-guide">
            <div className="ttt-character" aria-hidden>
              <div className="ttt-portrait">
                <div className="ttt-face" data-pose={pose} />
              </div>
              <Sparkle fill="currentColor" />
              <Sparkle fill="currentColor" />
              <Sparkle fill="currentColor" />
            </div>
            <div className="ttt-call">
              <div aria-live="polite" aria-atomic="true">
                <strong>{title}</strong>
                {detail && <span>{detail}</span>}
                {pose === "thinking" && (
                  <div aria-hidden className="ttt-dots">
                    <i />
                    <i />
                    <i />
                  </div>
                )}
              </div>
              <ListenButton
                playing={voice.isPlaying(pose)}
                tone="quiet"
                size="md"
                ariaLabel={COPY.listen(Array.isArray(narration) ? narration.join(" ") : narration)}
                onClick={() => {
                  if (welcome && !voice.isPlaying(pose)) setDemo((v) => v + 1);
                  void voice.toggle(narration, pose);
                }}
              />
            </div>
          </div>
          <div className="ttt-side">
            <div className="ttt-legend">
              {(["X", "O"] as const).map((mark) => {
                const label = mark === "X" ? (welcome ? "You’re" : "You") : welcome ? "I’m" : "Dan";
                return (
                  <span
                    key={mark}
                    data-mark={mark}
                    data-active={(mark === "X" ? pose === "you" : pose === "thinking") || undefined}
                  >
                    <Piece mark={mark} />
                    {label}
                    <span className="sr-only"> {mark}</span>
                  </span>
                );
              })}
            </div>
            {welcome ? (
              <>
                <p className="ttt-goal">
                  Get <b>three Xs</b> in a line to win!
                </p>
                <Example key={demo} reduce={reduce} />
              </>
            ) : (
              <div className="ttt-board" role="group" aria-label="Tic-tac-toe board">
                {board.map((cell, i) => {
                  const won = line?.includes(i);
                  return (
                    <button
                      type="button"
                      className="ttt-tile"
                      key={i}
                      data-index={i}
                      data-mark={cell ?? ""}
                      aria-label={
                        "Square " +
                        (i + 1) +
                        (cell ? ", " + cell : "") +
                        (won ? ", winning line" : "")
                      }
                      aria-disabled={step !== "you" || !!cell}
                      data-winner={won || undefined}
                      data-last={(step === "placedO" && i === last) || undefined}
                      onClick={() => place(i)}
                    >
                      {cell && <Piece mark={cell} />}
                    </button>
                  );
                })}
                {line && <Line cells={line} />}
              </div>
            )}
            <div className="ttt-actions">
              {(welcome || finished) && (
                <button type="button" className="ttt-primary" onClick={start}>
                  {welcome ? (
                    <>
                      Let’s play! <ChevronRight />
                    </>
                  ) : (
                    <>
                      <RotateCcw /> Play again
                    </>
                  )}
                </button>
              )}
              {!welcome && (
                <button type="button" onClick={onDone}>
                  <Check />
                  I’m done
                </button>
              )}
            </div>
            {finished && !reduce && <Celebration />}
          </div>
        </div>
      </div>
    </section>
  );
}
