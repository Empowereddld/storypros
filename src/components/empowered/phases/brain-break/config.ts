export const DURATIONS = { movement: 60, game: 90, creative: 90 } as const;

export const FLAGS = {
  rotateMoves: true,
  movementTapCounter: false,
} as const;

export const COPY = {
  chooseTitle: "What does your brain need?",
  keepGoingTitle: "I'm on a roll!",
  keepGoingSub: "My brain is focused. Keep going.",
  breakLabel: "Or take a quick brain break",
  timesUp: "Time's up!",
  refocusLine:
    "That was fun! The best part of a brain break is moving your body. Now I can refocus and get back to my work.",
  pledgePrompt: "Say it out loud:",
  pledgeLine: "My brain is ready to learn. Let's go!",
  pledgeButton: "I said it. Let's go!",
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

export type Move = (typeof MOVES)[number];

export const ACTIVITY_CHEERS = {
  tictactoe: ["Nice move!", "You're thinking ahead!", "Good game!"],
  movement: ["You're moving!", "Keep going!", "Great job!"],
  dance: ["You have great moves!", "Dance party!", "Way to go!"],
  memory: ["You found a pair!", "Great remembering!", "Nice match!"],
  colouring: ["Lovely colours!", "You filled a spot!", "That looks great!"],
} as const;
