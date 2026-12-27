import { useEffect, useRef, useState } from "react";
import { BookOpen, Brain, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { StoryPhaseProps } from "@/types/story";
import { earnCoins } from "@/services/coins";
import { COIN_ECONOMY } from "@/services/coinEconomy";
import { CoinPill } from "../../CoinRewards";
import { useRetellAudio } from "../useRetellAudio";
import { parts } from "./lesson";
import { Body, Buddy, Delete, Hint, MicBusy, Pictures, Playback, Record } from "./Shared";
import { capture, usePrompt, type Session } from "./usePrompt";
import { StoryCheck } from "./StoryCheck";
import "./retell.css";

type Phase = "intro-retell" | "delayed-retell" | "retell-check";

export function PaperCutRetell({ phase, ...props }: StoryPhaseProps & { phase: Phase }) {
  const audio = useRetellAudio();
  const [leaving, setLeaving] = useState(false);
  const checking = phase === "retell-check";
  const TitleIcon = checking ? Brain : BookOpen;
  const { cancelRecording, stopPlayback, clear } = audio;
  useEffect(() => {
    // A developer phase jump can bypass the normal Stop and Continue buttons.
    if (phase !== "retell-check") clear();
    return () => {
      cancelRecording();
      stopPlayback();
    };
  }, [phase, cancelRecording, stopPlayback, clear]);

  function quit() {
    audio.clear();
    props.onClose();
  }
  function requestQuit() {
    if (audio.status === "requesting") audio.cancelRecording();
    if (!audio.clips.length && (audio.status === "requesting" || !capture(audio))) return quit();
    audio.stopPlayback();
    if (audio.status === "recording") audio.pause();
    setLeaving(true);
  }
  return (
    <div className="pc-retell">
      <header className="pc-header">
        <button aria-label="Quit story" onClick={requestQuit}>
          <X />
        </button>
        <h1>
          <TitleIcon aria-hidden />
          {checking ? "Story Check" : "Tell the Story"}
        </h1>
        <CoinPill earned={props.previousEarned} />
      </header>
      {phase === "intro-retell" ? (
        <Welcome {...props} audio={audio} />
      ) : checking ? (
        <StoryCheck {...props} audio={audio} leaving={leaving} />
      ) : (
        <Tell {...props} audio={audio} leaving={leaving} />
      )}
      {leaving && (
        <LeaveRecording {...props} audio={audio} stay={() => setLeaving(false)} quit={quit} />
      )}
    </div>
  );
}

function LeaveRecording(props: Session & { stay: () => void; quit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const line = "Leave the story? Your recording will be deleted.";
  const prompt = usePrompt(props, line, "leave");
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.showModal) el.open = true;
    else el?.showModal();
    return () => el?.close?.();
  }, []);
  return (
    <dialog
      className="pc-leave"
      ref={dialog}
      aria-labelledby="pc-leave-title"
      onCancel={props.stay}
    >
      <div className="pc-prompt">
        {prompt.hear()}
        <h2 id="pc-leave-title">{line}</h2>
      </div>
      <div className="pc-row">
        <button className="pc-btn pc-primary" onClick={props.stay}>
          Stay
        </button>
        <button className="pc-btn" onClick={props.quit}>
          Leave and delete
        </button>
      </div>
    </dialog>
  );
}

function Welcome(props: Session) {
  const line =
    "Tell Dan’s story in your own words. Tap a picture for a hint. You can record if you want to.";
  const voice = usePrompt(props, line, "welcome");
  return (
    <Body view="welcome">
      <Buddy line={line} prompt={voice} />
      <div className="pc-row">
        <button
          className="pc-btn pc-primary"
          onClick={() => {
            voice.quiet();
            props.onComplete({
              phase: "intro-retell",
              attempts: [],
              first_attempt_accuracy: 1,
              completed: true,
            });
          }}
        >
          Start <ChevronRight />
        </button>
      </div>
    </Body>
  );
}

function Tell(props: Session) {
  const { storyData, audio, onComplete } = props;
  const [hint, setHint] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const recorded = audio.clips.includes(0) && !capture(audio);
  const part = hint === null ? null : parts[hint];
  const direction =
    audio.status === "paused" ? "Recording paused." : "Tell Dan’s story in your own words.";
  const tip =
    audio.status === "paused" ? "Tap a picture to hear a hint." : "Tap a picture for a hint.";
  const praise = "You gave recording a try! Want to hear your story?";
  const view = deleting ? "delete" : part ? "hint" : recorded ? "listen" : "tell";
  const prompt = usePrompt(
    props,
    deleting
      ? "Delete my recording?"
      : part
        ? part.hint
        : recorded
          ? praise
          : direction + " " + tip,
    view + hint,
  );

  function show(i: number | null) {
    prompt.quiet();
    if (i !== null && audio.status === "recording") audio.pause();
    setHint(i);
  }
  function check() {
    prompt.quiet();
    const earned = earnCoins({
      storyId: storyData.id,
      activity: "delayed-retell",
      amount: COIN_ECONOMY["delayed-retell"].completion,
      label: "Tell the Story complete!",
    });
    onComplete(
      { phase: "delayed-retell", attempts: [], first_attempt_accuracy: 1, completed: true },
      earned,
    );
  }
  const next = (
    <button className="pc-btn pc-primary" onClick={check}>
      Story Check <ChevronRight />
    </button>
  );
  if (deleting)
    return (
      <Body view="delete">
        <Buddy line="Delete my recording?" prompt={prompt} />
        <div className="pc-row">
          <button className="pc-btn" onClick={() => setDeleting(false)}>
            Keep it
          </button>
          <button
            className="pc-btn pc-stop"
            onClick={() => {
              audio.clear();
              setDeleting(false);
            }}
          >
            Delete it
          </button>
        </div>
      </Body>
    );
  return (
    <Body view={view}>
      {hint !== null ? (
        <Hint
          story={storyData}
          index={hint}
          back={() => show(null)}
          prompt={prompt}
          paused={audio.status === "paused"}
        />
      ) : (
        <>
          <div className="pc-prompt">
            {prompt.hear()}
            <div>
              <h2>{recorded ? praise : direction}</h2>
              {!recorded && <p>{tip}</p>}
            </div>
          </div>
          <Pictures story={storyData} select={show} />
        </>
      )}
      {audio.error && (
        <p role="status" className="pc-note">
          {audio.error}
        </p>
      )}
      {capture(audio) ? (
        <MicBusy audio={audio} prompt={prompt} onStop={() => setHint(null)} />
      ) : hint !== null ? (
        <div className="pc-row">
          {hint > 0 && (
            <button className="pc-btn" onClick={() => show(hint - 1)}>
              <ChevronLeft /> Previous
            </button>
          )}
          <button
            className="pc-btn pc-primary"
            onClick={() => show(hint < parts.length - 1 ? hint + 1 : null)}
          >
            {hint < parts.length - 1 ? "Next picture" : "All pictures"} <ChevronRight />
          </button>
        </div>
      ) : (
        <>
          {recorded && (
            <div className="pc-row pc-tools">
              <Record id={0} audio={audio} prompt={prompt} />
              <Delete
                onDelete={() => {
                  prompt.quiet();
                  setDeleting(true);
                }}
              />
            </div>
          )}
          <div className="pc-row">
            {recorded ? (
              <Playback audio={audio} prompt={prompt} />
            ) : (
              <Record id={0} audio={audio} prompt={prompt} />
            )}
            {next}
          </div>
          {recorded && <p className="pc-note">You can listen again during Story Check.</p>}
        </>
      )}
    </Body>
  );
}
