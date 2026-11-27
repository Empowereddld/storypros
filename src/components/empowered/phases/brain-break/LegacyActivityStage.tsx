import { DanceParty } from "./activities/DanceParty";
import { MemoryMatch } from "./activities/MemoryMatch";
import { TicTacToe } from "./activities/TicTacToe";
import { ColouringPage } from "./activities/ColouringPage";

export type LegacyBreakId = "tictactoe" | "dance" | "memory" | "paint";

export function LegacyActivityStage({ id, onDone, ttsSpeed }: { id: LegacyBreakId; onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  switch (id) {
    case "tictactoe": return <TicTacToe onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "dance": return <DanceParty onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "memory": return <MemoryMatch onDone={onDone} ttsSpeed={ttsSpeed} />;
    case "paint": return <ColouringPage onDone={onDone} ttsSpeed={ttsSpeed} />;
  }
}
