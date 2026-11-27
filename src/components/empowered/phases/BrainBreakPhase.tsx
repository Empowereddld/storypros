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
  SongStage,
} from "./brain-break/LegacyScreens";
import { ChooseStage, type BreakChoice } from "./brain-break/ChooseStage";
import { LegacyActivityStage, type LegacyBreakId } from "./brain-break/LegacyActivityStage";
import { RefocusStage } from "./brain-break/RefocusStage";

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

const CHOICE_SETS: Record<BrainBreakVariant, BreakChoice[]> = {
  breaks: [
    { id: "tictactoe", activity: "tictactoe", emoji: "⭕", label: "Tic-tac-toe with Dan", art: "break-dan-tictactoe" },
    { id: "jumping", activity: "movement", emoji: "🤸", label: "Jumping jacks with Ming", art: "break-ming-jumping-jacks" },
    { id: "dance", activity: "dance", emoji: "💃", label: "Dance party with Daria", art: "break-daria-dance" },
  ],
  games: [
    { id: "memory", activity: "memory", emoji: "🃏", label: "Memory cards with Dan", art: "break-dan-memory" },
    { id: "frog", activity: "movement", emoji: "🐸", label: "Frog hops with Ming", art: "break-ming-frog-hop" },
    { id: "paint", activity: "colouring", emoji: "🎨", label: "Painting with Daria", art: "break-daria-paint" },
  ],
};

export function BrainBreakPhase({
  onComplete,
  variant = "breaks",
  ttsSpeed = "normal",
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
            onPick={(s) => setStage(s as Stage)}
            ttsSpeed={ttsSpeed}
          />
        )}
        {stage !== "song" && stage !== "choose" && stage !== "ready" && (
          <LegacyActivityStage id={stage as LegacyBreakId} onDone={() => setStage("ready")} ttsSpeed={ttsSpeed} />
        )}
        {stage === "ready" && <RefocusStage onGo={finish} ttsSpeed={ttsSpeed} />}
      </div>
    </div>
  );
}

