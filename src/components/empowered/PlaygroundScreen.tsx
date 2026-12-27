import { useCallback, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LegacyActivityStage, type LegacyBreakId } from "./phases/brain-break/LegacyActivityStage";
import { DanceParty } from "./phases/brain-break/activities/DanceParty";
import { MemoryMatch } from "./phases/brain-break/activities/MemoryMatch";
import { TicTacToe } from "./phases/brain-break/activities/TicTacToe";
import { MovementBreak } from "./phases/brain-break/activities/MovementBreak";
import { resolveBreakArt } from "./phases/brain-break/breakArt";
import { CHOICE_CARDS, MOVES, type Move } from "./phases/brain-break/config";

type PlaygroundActivity = {
  id: LegacyBreakId | "jumping-jacks" | "frog-hop";
  label: string;
  art: string;
  seconds?: number;
  move?: Move;
};

const activities: PlaygroundActivity[] = [
  CHOICE_CARDS.tictactoe,
  {
    id: "jumping-jacks",
    label: MOVES[0].label,
    art: "break-ming-jumping-jacks",
    seconds: 60,
    move: MOVES[0],
  },
  CHOICE_CARDS.dance,
  CHOICE_CARDS.memory,
  {
    id: "frog-hop",
    label: MOVES[1].label,
    art: "break-ming-frog-hop",
    seconds: 60,
    move: MOVES[1],
  },
  { ...CHOICE_CARDS.paint, seconds: 90 },
];

export function PlaygroundScreen() {
  const [selected, setSelected] = useState<PlaygroundActivity | null>(null);
  const [round, setRound] = useState(0);
  const returnToGames = useCallback(() => setSelected(null), []);

  if (
    selected?.id === "tictactoe" ||
    selected?.id === "jumping-jacks" ||
    selected?.id === "memory" ||
    selected?.id === "dance"
  ) {
    const restart = () => setRound((value) => value + 1);
    return (
      <main className="break-playground mx-auto max-w-6xl">
        {selected.id === "jumping-jacks" ? (
          <MovementBreak key={round} move={MOVES[0]} onDone={returnToGames} onRestart={restart} />
        ) : selected.id === "memory" ? (
          <MemoryMatch key={round} onDone={returnToGames} onRestart={restart} />
        ) : selected.id === "dance" ? (
          <DanceParty key={round} onDone={returnToGames} onRestart={restart} />
        ) : (
          <TicTacToe key={round} onDone={returnToGames} onRestart={restart} />
        )}
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link
            to="/playground"
            onClick={returnToGames}
            className="font-display text-xl font-extrabold text-primary"
          >
            Story Pros · Playground
          </Link>
          {selected ? (
            <Button variant="outline" className="min-h-12" onClick={returnToGames}>
              <ArrowLeft /> All games
            </Button>
          ) : (
            <Button asChild variant="ghost" className="min-h-12">
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      {selected ? (
        <div className="mx-auto max-w-6xl px-2 py-5 sm:px-6">
          <div className="mb-3 flex justify-end">
            <Button
              variant="ghost"
              className="min-h-12"
              onClick={() => setRound((value) => value + 1)}
            >
              <RotateCcw /> Restart
            </Button>
          </div>
          <div key={`${selected.id}-${round}`} className="min-h-[640px]">
            {selected.move ? (
              <MovementBreak move={selected.move} onDone={returnToGames} />
            ) : selected.id !== "frog-hop" ? (
              <LegacyActivityStage id={selected.id} onDone={returnToGames} />
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          <h1 className="font-display text-4xl font-extrabold text-primary">Playground</h1>
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activities.map((activity) => {
              const image = resolveBreakArt(activity.art);
              return (
                <Button
                  key={activity.id}
                  variant="outline"
                  aria-label={`Play ${activity.label}`}
                  onClick={() => setSelected(activity)}
                  className="group h-auto min-w-0 flex-col items-stretch gap-0 overflow-hidden whitespace-normal rounded-lg border-2 bg-card p-0 text-left shadow-card hover:border-primary hover:bg-card"
                >
                  <span className="flex aspect-[4/3] w-full items-center justify-center bg-accent/30 p-4">
                    {image && (
                      <img
                        src={image}
                        alt=""
                        className="h-full w-full object-contain transition-transform motion-safe:group-hover:scale-105"
                      />
                    )}
                  </span>
                  <span className="flex min-h-28 items-center justify-between gap-3 p-5">
                    <span className="min-w-0">
                      <span className="block text-lg font-bold leading-snug text-primary">
                        {activity.label}
                      </span>
                      <span className="mt-2 block text-sm text-muted-foreground">
                        {activity.seconds ? activity.seconds + " seconds" : "Play at your own pace"}
                      </span>
                    </span>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Play aria-hidden="true" />
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
