import { useRef, useState } from "react";
import type { StoryData, StoryPhaseProps } from "@/types/story";
import type { StoryCheckpoint } from "@/services/checkpoint";
import { resolveStoryImage } from "@/services/storyImages";
import { AuthBackdrop, StoryProsLogo } from "../StoryProsBrand";
import { TactileButton } from "../TactileButton";
import { ChevronRightIcon } from "../StoryProsUi";
import { useListen } from "./ListenButton";
import { useTurnVoice } from "./your-turn/useTurnVoice";
import { resumeMessage } from "./paperCutProgress";

interface Props {
  story: StoryData;
  checkpoint: StoryCheckpoint;
  speed: StoryPhaseProps["ttsSpeed"];
  resume: () => void;
  restart: () => void;
}

export function PaperCutResume({ story, checkpoint, speed, resume, restart }: Props) {
  const requested = useRef(0);
  const [confirm, setConfirm] = useState(false);
  const { activity, message } = resumeMessage(story, checkpoint);
  const cover = resolveStoryImage(story.id, story.slides[0]?.image);
  const heading = confirm ? "Start over?" : "Welcome back!";
  const detail = confirm ? "You’ll go back to page 1 and lose your place." : message;
  const line = confirm ? heading + " " + detail : heading + " " + activity + ". " + message;
  const voice = useListen(speed);
  const { speaker, quiet } = useTurnVoice(voice, confirm ? "restart" : "welcome", [line]);
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-y-auto bg-cream px-4">
      <AuthBackdrop />
      <div className="relative z-10 mx-auto my-auto w-full max-w-[540px] py-4">
        <div className="mb-3 [@media(max-height:620px)]:hidden">
          <StoryProsLogo layout="row" size="sm" />
        </div>
        <section className="overflow-hidden rounded-[28px] border-[6px] border-card bg-card shadow-soft">
          {cover && (
            <img
              src={cover}
              alt=""
              className="aspect-video max-h-[32dvh] w-full rounded-[20px] object-cover object-[center_38%] [@media(max-height:475px)]:hidden"
            />
          )}
          <div className="px-3 py-4 sm:px-5">
            <p className="text-sm font-bold text-muted-foreground">{story.title}</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <h2 className="font-display text-[clamp(22px,6vw,32px)] font-extrabold leading-tight text-primary">
                {heading}
              </h2>
              {speaker("Listen again")}
            </div>
            <div
              className="my-4 rounded-2xl bg-accent/50 px-4 py-3 text-lg leading-snug text-ink"
              aria-live="polite"
            >
              {!confirm && <p className="mb-1 font-extrabold text-primary">{activity}</p>}
              <p className="font-semibold">{detail}</p>
            </div>
            <div className="grid gap-3 min-[430px]:grid-cols-2">
              <TactileButton
                className="h-12 px-2"
                leadingIcon={<ChevronRightIcon />}
                onClick={() => {
                  quiet();
                  resume();
                }}
              >
                Keep going
              </TactileButton>
              {confirm ? (
                <TactileButton
                  variant="ghost"
                  className="h-12 px-2"
                  onClick={(event) => {
                    if (event.detail && performance.now() - requested.current < 380) return;
                    quiet();
                    restart();
                  }}
                >
                  Back to page 1
                </TactileButton>
              ) : (
                <TactileButton
                  variant="ghost"
                  className="h-12 px-2"
                  onClick={() => {
                    quiet();
                    requested.current = performance.now();
                    setConfirm(true);
                  }}
                >
                  Start over
                </TactileButton>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
