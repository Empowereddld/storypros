import { BreakShell } from "./BreakShell";
import { DURATIONS } from "./config";
import { DanceParty, MemoryGame, Painting, TicTacToe } from "./LegacyScreens";

const DETAILS = {
  tictactoe: { title: "Tic-tac-toe with Dan", audio: "Tic-tac-toe with Dan", buddy: "dan", seconds: DURATIONS.game },
  dance: { title: "Dance party with Daria", audio: "Dance party with Daria", buddy: "daria", seconds: DURATIONS.creative, layout: "centre" },
  memory: { title: "Memory cards with Dan", audio: "Memory cards with Dan", buddy: "dan", seconds: DURATIONS.game },
  paint: { title: "Painting with Daria", audio: "Painting with Daria", buddy: "daria", seconds: DURATIONS.creative },
} as const;

export type LegacyBreakId = keyof typeof DETAILS;

export function LegacyActivityStage({ id, onDone, ttsSpeed }: { id: LegacyBreakId; onDone: () => void; ttsSpeed?: "slow" | "normal" | "fast" }) {
  const detail = DETAILS[id];
  return (
    <BreakShell title={detail.title} titleAudioText={detail.audio} buddy={detail.buddy} layout={"layout" in detail ? detail.layout : "side"} seconds={detail.seconds} onDone={onDone} ttsSpeed={ttsSpeed}>
      {() => {
        switch (id) {
          case "tictactoe": return <TicTacToe onDone={onDone} />;
          case "dance": return <DanceParty onDone={onDone} />;
          case "memory": return <MemoryGame onDone={onDone} />;
          case "paint": return <Painting onDone={onDone} />;
        }
      }}
    </BreakShell>
  );
}
