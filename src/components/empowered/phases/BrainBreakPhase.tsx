/* ─────────────────────────────────────────────
 * Brain Check-In
 *
 * Dan & Daria pop in and sing a short check-in
 * ("What do you need?"), then the child chooses:
 *   • keep going (brain is focused)
 *   • a quick break, from a set that depends on
 *     where in the story the check-in happens:
 *       "breaks" (after sequencing): tic-tac-toe
 *         with Dan, jumping jacks with Ming, dance
 *         party with Daria
 *       "games" (after the word quiz): memory cards
 *         with Dan, frog hops with Ming, painting
 *         with Daria
 * After a break, the child returns to the lesson.
 *
 * Makes metacognition explicit: notice what your
 * brain needs, then ask for it.
 * ───────────────────────────────────────────── */

import { useCallback, useState } from "react";
import type { StoryPhaseProps } from "@/types/story";
import {
  DanceParty,
  FrogHops,
  JumpingJacks,
  MemoryGame,
  Painting,
  ReadyStage,
  SongStage,
  TicTacToe,
  ChooseStage,
} from "./brain-break/LegacyScreens";

export type BrainBreakVariant = "breaks" | "games";

type Stage =
  | "song"
  | "choose"
  | "tictactoe"
  | "jumping"
  | "dance"
  | "memory"
  | "frog"
  | "paint"
  | "ready";

type BreakId = Exclude<Stage, "song" | "choose" | "ready">;

const CHOICE_SETS: Record<BrainBreakVariant, { id: BreakId; emoji: string; label: string }[]> = {
  breaks: [
    { id: "tictactoe", emoji: "⭕", label: "Tic-tac-toe with Dan" },
    { id: "jumping", emoji: "🤸", label: "Jumping jacks for 60 seconds with Ming" },
    { id: "dance", emoji: "💃", label: "Dance party with Daria" },
  ],
  games: [
    { id: "memory", emoji: "🃏", label: "Memory Cards Game with Dan" },
    { id: "frog", emoji: "🐸", label: "Frog Hop for 60 seconds with Ming" },
    { id: "paint", emoji: "🎨", label: "Painting with Daria" },
  ],
};

export function BrainBreakPhase({
  onComplete,
  variant = "breaks",
}: StoryPhaseProps & { variant?: BrainBreakVariant }) {
  const [stage, setStage] = useState<Stage>("song");

  const finish = useCallback(() => {
    onComplete({
      phase: variant === "games" ? "brain-break-2" : "brain-break",
      attempts: [],
      first_attempt_accuracy: 1,
      completed: true,
    });
  }, [onComplete, variant]);

  return (
    <div className="h-full w-full overflow-y-auto bg-cream px-4 pb-8 pt-6 sm:px-6">
      <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col justify-center">
        {stage === "song" && <SongStage onDone={() => setStage("choose")} />}
        {stage === "choose" && (
          <ChooseStage
            choices={CHOICE_SETS[variant]}
            onKeepGoing={finish}
            onPick={(s) => setStage(s)}
          />
        )}
        {stage === "tictactoe" && <TicTacToe onDone={() => setStage("ready")} />}
        {stage === "jumping" && <JumpingJacks onDone={() => setStage("ready")} />}
        {stage === "dance" && <DanceParty onDone={() => setStage("ready")} />}
        {stage === "memory" && <MemoryGame onDone={() => setStage("ready")} />}
        {stage === "frog" && <FrogHops onDone={() => setStage("ready")} />}
        {stage === "paint" && <Painting onDone={() => setStage("ready")} />}
        {stage === "ready" && <ReadyStage onGo={finish} />}
      </div>
    </div>
  );
}

