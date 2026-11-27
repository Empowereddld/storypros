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
import { getStoryIds } from "@/services/stories";
import {
  SongStage,
} from "./brain-break/LegacyScreens";
import { ChooseStage, type BreakChoice } from "./brain-break/ChooseStage";
import { LegacyActivityStage, type LegacyBreakId } from "./brain-break/LegacyActivityStage";
import { RefocusStage } from "./brain-break/RefocusStage";
import { MovementBreak } from "./brain-break/activities/MovementBreak";
import { FLAGS, MOVES, type Move } from "./brain-break/config";

export type BrainBreakVariant = "breaks" | "games";

type Stage =
  | "song"
  | "choose"
  | "tictactoe"
  | "movement"
  | "dance"
  | "memory"
  | "paint"
  | "ready";

const CHOICE_CARDS = {
  tictactoe: { id: "tictactoe", activity: "tictactoe", emoji: "⭕", label: "Tic-tac-toe with Dan", art: "break-dan-tictactoe" },
  dance: { id: "dance", activity: "dance", emoji: "💃", label: "Dance party with Daria", art: "break-daria-dance" },
  memory: { id: "memory", activity: "memory", emoji: "🃏", label: "Memory cards with Dan", art: "break-dan-memory" },
  paint: { id: "paint", activity: "colouring", emoji: "🎨", label: "Painting with Daria", art: "break-daria-paint" },
} as const;

function getMovement(storyIndex: number, breakNumber: 1 | 2): Move {
  if (!FLAGS.rotateMoves) return MOVES[breakNumber - 1];
  return MOVES[(storyIndex + breakNumber - 1) % MOVES.length];
}

export function BrainBreakPhase({
  onComplete,
  variant = "breaks",
  ttsSpeed = "normal",
  storyData,
}: StoryPhaseProps & { variant?: BrainBreakVariant }) {
  const [stage, setStage] = useState<Stage>("song");
  const idsInLevel = getStoryIds(storyData.level);
  const foundStoryIndex = idsInLevel.indexOf(storyData.id);
  const storyIndex = foundStoryIndex === -1 ? 0 : foundStoryIndex;
  const move = getMovement(storyIndex, variant === "breaks" ? 1 : 2);
  const movementArt = move.id === "jumping-jacks"
    ? "break-ming-jumping-jacks"
    : move.id === "frog-hop"
      ? "break-ming-frog-hop"
      : `move-${move.id}-2`;
  const choices: BreakChoice[] = variant === "breaks"
    ? [CHOICE_CARDS.tictactoe, { id: "movement", activity: "movement", emoji: move.emoji, label: move.label, art: movementArt }, CHOICE_CARDS.dance]
    : [CHOICE_CARDS.memory, { id: "movement", activity: "movement", emoji: move.emoji, label: move.label, art: movementArt }, CHOICE_CARDS.paint];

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
            choices={choices}
            onKeepGoing={finish}
            onPick={(s) => setStage(s as Stage)}
            ttsSpeed={ttsSpeed}
          />
        )}
        {stage === "movement" && <MovementBreak move={move} onDone={() => setStage("ready")} ttsSpeed={ttsSpeed} />}
        {stage !== "song" && stage !== "choose" && stage !== "ready" && stage !== "movement" && (
          <LegacyActivityStage id={stage as LegacyBreakId} onDone={() => setStage("ready")} ttsSpeed={ttsSpeed} />
        )}
        {stage === "ready" && <RefocusStage onGo={finish} ttsSpeed={ttsSpeed} />}
      </div>
    </div>
  );
}

