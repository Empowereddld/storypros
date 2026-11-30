export const DURATIONS = { movement: 60, game: 90, creative: 90 } as const;

export const FLAGS = {
  rotateMoves: false,
  movementTapCounter: false,
} as const;

export const COPY = {
  songTitle: "What do you need?",
  songSubtitle: "What makes you ready to learn?",
  skipSong: "Skip song",
  chooseTitle: "What does your brain need?",
  start: "Start",
  done: "I'm done",
  listen: (text: string) => `Listen: ${text}`,
  keepGoingTitle: "I'm on a roll!",
  keepGoingSub: "My brain is focused. Keep going.",
  breakLabel: "Or take a quick brain break",
  timesUp: "Time's up!",
  refocusLine:
    "That was fun! The best part of a brain break is moving your body. Now I can refocus and get back to my work.",
  pledgePrompt: "Say it out loud:",
  pledgeLine: "My brain is ready to learn. Let's go!",
  pledgeButton: "I said it. Let's go!",
  idleBubble: "Let's play!",
  genericCheers: ["You're doing great!", "Nice work!", "Keep it up!"],
  movementEarly: "Keep going!",
  movementLate: "Almost there!",
  danceHalfway: "You're halfway there! Keep dancing!",
  tictactoe: {
    title: "Tic-tac-toe with Dan",
    yourTurn: "Your turn!",
    youWon: "You won!",
    danWon: "Dan won!",
    tie: "It's a tie!",
    tally: (you: number, dan: number) => `You ${you} · Dan ${dan}`,
    square: (index: number, cell: string | null) => `Square ${index + 1}${cell ? `, ${cell}` : ""}`,
    youCheer: "You won! Nice game!",
    danCheer: "Nice round! Let's play again!",
    tieCheer: "A tie! Great game!",
  },
  memory: {
    title: "Memory cards with Dan",
    pairs: (count: number) => `Pairs: ${count}`,
    found: "You found a pair!",
    remember: "Great remembering!",
    match: "Nice match!",
    cardFaceDown: (index: number) => `Card ${index + 1}, face down`,
    card: (index: number, name: string) => `Card ${index + 1}, ${name}`,
    cardsRemain: (count: number) => `${count} cards remain`,
  },
  colouring: {
    title: "Painting with Daria",
    instruction: "Pick a colour. Then tap the picture.",
    useColour: (colour: string) => `Use colour ${colour}`,
    nextPicture: "Next picture",
    undo: "Undo",
    loading: "Loading colouring picture",
    youFilled: "You filled a spot! Lovely colour!",
    pageLabel: (number: number) => `Colouring page ${number}`,
    freeDrawInstruction: "Pick a color, then paint with your finger.",
    clearPaper: "Clear paper",
    paperLabel: "Painting paper",
    dariaPaintingAlt: "Daria painting",
    useColor: (color: string) => `Use color ${color}`,
  },
} as const;

export const CHOICE_CARDS = {
  tictactoe: { id: "tictactoe", activity: "tictactoe", emoji: "⭕", label: "Tic-tac-toe with Dan", art: "break-dan-tictactoe" },
  dance: { id: "dance", activity: "dance", emoji: "💃", label: "Dance party with Daria", art: "break-daria-dance" },
  memory: { id: "memory", activity: "memory", emoji: "🃏", label: "Memory cards with Dan", art: "break-dan-memory" },
  paint: { id: "paint", activity: "colouring", emoji: "🎨", label: "Painting with Daria", art: "break-daria-paint" },
} as const;

export type ActivityId = "tictactoe" | "movement" | "dance" | "memory" | "colouring";

export const CHOICE_SETS = {
  breaks: ["tictactoe", "movement", "dance"],
  games: ["memory", "movement", "colouring"],
} as const;

export const MOVES = [
  { id: "jumping-jacks", label: "Jumping jacks with Ming", emoji: "🤸" },
  { id: "frog-hop", label: "Frog hops with Ming", emoji: "🐸" },
  { id: "push-ups", label: "Push-ups with Ming", emoji: "💪" },
  { id: "toe-touches", label: "Toe touches with Ming", emoji: "🙆" },
  { id: "run-on-spot", label: "Run on the spot with Ming", emoji: "🏃" },
] as const;

export const DANCE_SONG_URL: string | null = null;
export const CHECK_IN_SONG_URL: string | null = null;

export type Move = (typeof MOVES)[number];

