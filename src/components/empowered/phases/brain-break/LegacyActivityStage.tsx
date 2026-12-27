import { DanceParty } from "./activities/DanceParty";
import { MemoryMatch } from "./activities/MemoryMatch";
import { TicTacToe } from "./activities/TicTacToe";
import { ColouringPage } from "./activities/ColouringPage";

export type LegacyBreakId = "tictactoe" | "dance" | "memory" | "paint";

export function LegacyActivityStage({
  id,
  onDone,
  ttsSpeed,
  guided,
  automatic,
}: {
  id: LegacyBreakId;
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  guided?: boolean;
  automatic?: boolean;
}) {
  switch (id) {
    case "tictactoe":
      return <TicTacToe onDone={onDone} ttsSpeed={ttsSpeed} automatic={automatic} />;
    case "dance":
      return <DanceParty automatic={automatic} onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "memory":
      return <MemoryMatch automatic={automatic} onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "paint":
      return <ColouringPage guided={guided} onDone={onDone} ttsSpeed={ttsSpeed} />;
  }
}
