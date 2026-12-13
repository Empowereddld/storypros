import { useEffect, useRef, useState } from "react";
import danDariaImg from "@/assets/dan-daria-celebrate.webp";
import { TactileButton } from "../../TactileButton";
import { ListenButton, useListen } from "../ListenButton";
import { COPY } from "./config";
import { resolveBreakArt } from "./breakArt";

export function RefocusStage({
  onGo,
  ttsSpeed = "normal",
}: {
  onGo: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
}) {
  const { supported, toggle, audible } = useListen(ttsSpeed);
  const playRef = useRef(toggle);
  playRef.current = toggle;
  const [pledgeVisible, setPledgeVisible] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    if (supported) {
      void playRef.current(COPY.refocusLine, "brain-break-refocus").finally(() => {
        if (active) setPledgeVisible(true);
      });
    } else {
      timer = window.setTimeout(() => setPledgeVisible(true), 3000);
    }
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [supported]);

  return (
    <div className="refocus-stage flex h-full min-h-0 flex-col items-center justify-center overflow-y-auto bg-secondary/20 p-5 text-center">
      <div className="w-full max-w-2xl rounded-[28px] bg-card p-5 shadow-card animate-pop-in">
        <img
          src={resolveBreakArt("break-refocus-dan-daria") ?? danDariaImg}
          alt="Dan and Daria cheering"
          className="mx-auto h-40 w-auto object-contain animate-bounce-in"
        />
        <div className="mt-3 flex items-center justify-center gap-2 rounded-[22px] bg-accent/30 p-4 text-lg font-bold text-ink">
          <p>{COPY.refocusLine}</p>
          <ListenButton
            playing={audible === "brain-break-refocus"}
            ariaLabel={COPY.listen(COPY.refocusLine)}
            onClick={() => void toggle(COPY.refocusLine, "brain-break-refocus")}
            size="sm"
            className="min-h-14 min-w-14"
          />
        </div>
        {pledgeVisible && (
          <div className="mt-4 rounded-[22px] border-2 border-secondary bg-secondary/25 p-5 animate-slide-up">
            <p className="text-sm font-extrabold text-ink-soft">{COPY.pledgePrompt}</p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <p className="font-display text-2xl font-extrabold text-primary">{COPY.pledgeLine}</p>
              <ListenButton
                playing={audible === "brain-break-pledge"}
                ariaLabel={COPY.listen(COPY.pledgeLine)}
                onClick={() => void toggle(COPY.pledgeLine, "brain-break-pledge")}
                size="sm"
                className="min-h-14 min-w-14"
              />
            </div>
            <TactileButton fullWidth={false} className="mt-4" onClick={onGo}>
              {COPY.pledgeButton}
            </TactileButton>
          </div>
        )}
      </div>
    </div>
  );
}
