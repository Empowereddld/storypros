export type Mark = "X" | "O";
export type Board = (Mark | null)[];

const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winningLine(board: Board): number[] | null {
  return (
    lines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) ?? null
  );
}

export function chooseDanSquare(board: Board): number | undefined {
  const free = board.flatMap((cell, index) => (cell ? [] : [index]));
  if (!free.length || winningLine(board)) return undefined;

  function finishLine(mark: Mark) {
    return free.find((index) => {
      const next = [...board];
      next[index] = mark;
      return winningLine(next);
    });
  }

  // Dan always takes a win, but only sometimes looks for a block.
  const win = finishLine("O");
  if (win !== undefined) return win;
  const block = Math.random() < 0.5 ? finishLine("X") : undefined;
  return block ?? free[Math.floor(Math.random() * free.length)];
}
