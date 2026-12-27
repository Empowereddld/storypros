import { DanceParty } from "./activities/DanceParty";
import { MemoryMatch } from "./activities/MemoryMatch";
import { TicTacToe } from "./activities/TicTacToe";

export type LegacyBreakId = "tictactoe" | "dance" | "memory" | "paint";

export function LegacyActivityStage({
  id,
  onDone,
  ttsSpeed,
  automatic,
}: {
  id: Exclude<LegacyBreakId, "paint">;
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  automatic?: boolean;
}) {
  switch (id) {
    case "tictactoe":
      return <TicTacToe onDone={onDone} ttsSpeed={ttsSpeed} automatic={automatic} />;
    case "dance":
      return <DanceParty automatic={automatic} onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "memory":
      return <MemoryMatch automatic={automatic} onDone={onDone} ttsSpeed={ttsSpeed} />;
  }
}
