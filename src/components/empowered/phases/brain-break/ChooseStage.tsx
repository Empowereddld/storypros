import { AudioButton } from "../../AudioButton";
import { TactileButton } from "../../TactileButton";
import { ListenButton, useListen } from "../ListenButton";
import { COPY, type ActivityId } from "./config";
import { resolveBreakArt } from "./breakArt";
import type { LegacyBreakId } from "./LegacyActivityStage";

export interface BreakChoice {
  id: LegacyBreakId | "movement";
  label: string;
  emoji: string;
  activity: ActivityId;
  art: string;
}

export function ChooseStage({
  choices,
  onKeepGoing,
  onPick,
  ttsSpeed = "normal",
}: {
  choices: BreakChoice[];
  onKeepGoing: () => void;
  onPick: (id: BreakChoice["id"]) => void;
  ttsSpeed?: "slow" | "normal" | "fast";
}) {
  const { toggle } = useListen(ttsSpeed);
  return (
    <div className="h-full overflow-y-auto bg-secondary/20 p-5">
      <section className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center rounded-[28px] bg-secondary/25 p-4 text-center sm:p-6">
        <div className="flex items-center justify-center gap-2">
          <h1 className="font-display text-3xl font-extrabold text-primary">{COPY.chooseTitle}</h1>
          <AudioButton
            ariaLabel={COPY.listen(COPY.chooseTitle)}
            onClick={() => void toggle(COPY.chooseTitle)}
            className="min-h-14 min-w-14"
          />
        </div>
        <TactileButton
          className="mx-auto mt-5 w-full max-w-xl border-2 border-success bg-success/10 text-ink"
          variant="ghost"
          onClick={onKeepGoing}
        >
          <span className="flex flex-col items-start">
            <strong className="text-xl">{COPY.keepGoingTitle}</strong>
            <span className="text-sm">{COPY.keepGoingSub}</span>
          </span>
        </TactileButton>
        <p className="mt-6 text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
          {COPY.breakLabel}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {choices.map((choice) => (
            <div
              key={choice.id}
              className="relative flex min-h-44 flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-accent bg-card p-4 shadow-card"
            >
              <button
                type="button"
                onClick={() => onPick(choice.id)}
                className="flex min-h-14 w-full flex-1 flex-col items-center justify-center gap-2 font-extrabold text-ink active:scale-95"
              >
                {resolveBreakArt(choice.art) ? (
                  <img
                    src={resolveBreakArt(choice.art)!}
                    alt=""
                    className="h-20 w-20 object-contain"
                  />
                ) : (
                  <span className="text-5xl" aria-hidden>
                    {choice.emoji}
                  </span>
                )}
                <span>{choice.label}</span>
              </button>
              <ListenButton
                playing={false}
                ariaLabel={COPY.listen(choice.label)}
                onClick={() => void toggle(choice.label)}
                size="sm"
                className="min-h-14 min-w-14"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
