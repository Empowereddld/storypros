import { BreakShell } from "./BreakShell";
import { DURATIONS } from "./config";
import { Painting } from "./LegacyScreens";
import { DanceParty } from "./activities/DanceParty";
import { TicTacToe } from "./activities/TicTacToe";
import { MemoryMatch } from "./activities/MemoryMatch";

const DETAILS = {
  tictactoe: { title: "Tic-tac-toe with Dan", audio: "Tic-tac-toe with Dan", buddy: "dan", seconds: DURATIONS.game },
  dance: { title: "Dance party with Daria", audio: "Dance party with Daria", buddy: "daria", seconds: DURATIONS.creative, layout: "centre" },
  memory: { title: "Memory cards with Dan", audio: "Memory cards with Dan", buddy: "dan", seconds: DURATIONS.game },
  paint: { title: "Painting with Daria", audio: "Painting with Daria", buddy: "daria", seconds: DURATIONS.creative },
} as const;

export type LegacyBreakId = keyof typeof DETAILS;

export function LegacyActivityStage({ id, onDone, ttsSpeed }: { id: LegacyBreakId; onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  if (id === "tictactoe") return <TicTacToe onDone={onDone} ttsSpeed={ttsSpeed} />;
  if (id === "dance") return <DanceParty onDone={onDone} ttsSpeed={ttsSpeed} />;
  if (id === "memory") return <MemoryMatch onDone={onDone} ttsSpeed={ttsSpeed} />;
  const detail = DETAILS[id];
  return (
    <BreakShell title={detail.title} titleAudioText={detail.audio} buddy={detail.buddy} layout="side" seconds={detail.seconds} onDone={onDone} ttsSpeed={ttsSpeed}>
      {() => {
        switch (id) {
          case "paint": return <Painting onDone={onDone} />;
        }
      }}
    </BreakShell>
  );
}
