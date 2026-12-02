import { useEffect, useState } from "react";
import { BreakShell } from "../BreakShell";
import { COPY, DURATIONS } from "../config";
import { resolveBreakArt } from "../breakArt";

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
type Cell = "X" | "O" | null;
type RoundResult = "you" | "dan" | "tie";

function winner(board: Cell[]): Cell | "draw" | null {
  for (const [a, b, c] of LINES) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  return board.every(Boolean) ? "draw" : null;
}

function danMove(board: Cell[]): number {
  const free = board.map((cell, index) => cell ? -1 : index).filter((index) => index >= 0);
  for (const index of free) {
    const next = [...board]; next[index] = "O";
    if (winner(next) === "O") return index;
  }
  if (Math.random() < 0.5) {
    for (const index of free) {
      const next = [...board]; next[index] = "X";
      if (winner(next) === "X") return index;
    }
  }
  return free[Math.floor(Math.random() * free.length)];
}

export function TicTacToe({ onDone, ttsSpeed = "normal" }: { onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [tally, setTally] = useState({ you: 0, dan: 0 });
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);

  useEffect(() => {
    if (!roundResult) return;
    const timeout = window.setTimeout(() => {
      setBoard(Array(9).fill(null));
      setRoundResult(null);
    }, 1500);
    return () => window.clearTimeout(timeout);
  }, [roundResult]);

  const play = (index: number, cheer: (line: string) => void) => {
    if (board[index] || roundResult) return;
    const next = [...board];
    next[index] = "X";
    let result = winner(next);
    if (!result) {
      next[danMove(next)] = "O";
      result = winner(next);
    }
    setBoard(next);
    if (!result) return;
    const outcome: RoundResult = result === "X" ? "you" : result === "O" ? "dan" : "tie";
    setRoundResult(outcome);
    if (outcome === "you") setTally((score) => ({ ...score, you: score.you + 1 }));
    if (outcome === "dan") setTally((score) => ({ ...score, dan: score.dan + 1 }));
    cheer(outcome === "you" ? COPY.tictactoe.youCheer : outcome === "dan" ? COPY.tictactoe.danCheer : COPY.tictactoe.tieCheer);
  };

  return (
    <BreakShell title={COPY.tictactoe.title} titleAudioText={COPY.tictactoe.title} buddy="dan" startImage={resolveBreakArt("break-dan-tictactoe") ?? undefined} buddyImage={resolveBreakArt("break-dan-tictactoe") ?? undefined} seconds={DURATIONS.game} onDone={onDone} ttsSpeed={ttsSpeed}>
      {({ cheer }) => (
        <div className="flex w-full flex-col items-center text-center">
          <p className="mb-3 text-lg font-extrabold text-ink">{roundResult === "you" ? COPY.tictactoe.youWon : roundResult === "dan" ? COPY.tictactoe.danWon : roundResult === "tie" ? COPY.tictactoe.tie : COPY.tictactoe.yourTurn}</p>
          <div className="grid w-full max-w-[340px] grid-cols-3 gap-2">
            {board.map((cell, index) => (
              <button key={index} type="button" disabled={Boolean(roundResult)} onClick={() => play(index, cheer)} aria-label={COPY.tictactoe.square(index, cell)} className="flex aspect-square min-h-14 items-center justify-center rounded-[18px] bg-accent/25 font-display text-5xl font-extrabold shadow-card transition-transform active:scale-95 disabled:cursor-default">
                <span className={cell ? "animate-pop-in text-primary" : "text-secondary-deep"}>{cell}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm font-extrabold text-ink">{COPY.tictactoe.tally(tally.you, tally.dan)}</p>
        </div>
      )}
    </BreakShell>
  );
}
