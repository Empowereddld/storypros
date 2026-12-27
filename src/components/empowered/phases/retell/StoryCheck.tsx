import { useEffect, useState } from "react";
import { Check, ChevronRight, Download, Plus } from "lucide-react";
import { checked, label, marked, nextPart, parts, type Mark } from "./lesson";
import { Body, Buddy, Delete, Hint, MicBusy, Pictures, Playback, Record } from "./Shared";
import { capture, usePrompt, type Session } from "./usePrompt";
import { SaveRecording } from "./SaveRecording";

type View = "check" | "add" | "thanks" | "confirm" | "finish" | "save" | "delete";

export function StoryCheck(props: Session) {
  const { storyData, audio, onComplete, itemProgress, onItemProgress } = props;
  const saved = itemProgress?.phase === "retell-check" ? itemProgress : undefined;
  const [marks, setMarks] = useState<Mark[]>(() => saved?.marks ?? parts.map(() => "open"));
  const [index, setIndex] = useState(saved?.index ?? 0);
  const [view, setView] = useState<View>(saved?.view ?? "check");
  const [lastAddition, setLastAddition] = useState(false);
  const part = parts[index];
  const recorded = audio.clips.includes(0);
  const id = index + 1;
  const extra = audio.clips.includes(id);
  const current = marks[index];
  const all = marks.every(checked);
  const canDefer = current === "open" && marks.some((m, i) => i !== index && m === "open");
  const guide =
    current === "later"
      ? "You saved this part for later."
      : index === 0 && marks.every((m) => m === "open")
        ? "Let’s check your story, one part at a time."
        : "";
  const added = "You noticed a part was missing. You added " + part.detail + "!";
  const finishLine = lastAddition
    ? added
    : all
      ? "You did it! You checked all six parts of your story!"
      : marks.some(checked)
        ? "You took time to check your story. Nice work!"
        : "Thanks for telling your story!";
  const lines = {
    check: [guide, label(index) + ".", part.question].filter(Boolean).join(" "),
    add: audio.status === "paused" ? part.hint : part.hint + " Say it out loud. " + part.starter,
    thanks: added,
    confirm: "Ready to finish Story Check?",
    finish: finishLine,
    save: "",
    delete: "Delete your story recording and all its extra parts?",
  };
  const prompt = usePrompt(props, lines[view], view + index);
  // Keep only the child's choices. On return, skip transient feedback and
  // never restore a download, microphone state or a local recording.
  useEffect(() => {
    if (view === "confirm" || view === "save" || view === "delete") return;
    onItemProgress?.({
      phase: "retell-check",
      index: view === "thanks" ? nextPart(marks) : index,
      marks,
      view: view === "thanks" ? "check" : view,
    });
  }, [onItemProgress, view, marks, index]);
  function show(next: View, i = index) {
    prompt.quiet();
    setView(next);
    setIndex(i);
  }
  function advance(updated: Mark[], justAdded = false) {
    const next = nextPart(updated);
    setLastAddition(justAdded && next === -1);
    if (next === -1) show("finish");
    else if (justAdded) show("thanks");
    else show("check", next);
  }
  function mark(value: Mark) {
    const updated = marked(marks, index, value);
    setMarks(updated);
    advance(updated, value === "added" && view === "add");
  }
  function finish() {
    prompt.quiet();
    audio.clear();
    onComplete({ phase: "retell-check", attempts: [], first_attempt_accuracy: 1, completed: true });
  }
  const error = audio.error && (
    <p role="status" className="pc-note">
      {audio.error}
    </p>
  );
  const listen = recorded && <Playback audio={audio} prompt={prompt} />;

  if (view === "save" && recorded) {
    return <SaveRecording audio={audio} back={() => show("finish")} />;
  }
  if (view === "add") {
    return (
      <Body view="add">
        <Hint
          story={storyData}
          index={index}
          prompt={prompt}
          adding
          capturing={capture(audio)}
          paused={audio.status === "paused"}
          back={() => {
            audio.cancelRecording();
            show("check");
          }}
        />
        {error}
        {capture(audio) ? (
          <MicBusy audio={audio} prompt={prompt} />
        ) : (
          <>
            {recorded && (
              <div className="pc-row pc-tools">
                {extra && <Playback audio={audio} id={id} prompt={prompt} />}
                <Record audio={audio} id={id} prompt={prompt} />
                {extra && (
                  <Delete
                    onDelete={() => {
                      prompt.quiet();
                      audio.remove(id);
                    }}
                  />
                )}
              </div>
            )}
            <div className="pc-row">
              {!extra && !checked(current) && (
                <button className="pc-btn" onClick={() => mark(canDefer ? "later" : "skipped")}>
                  {canDefer ? "Later" : "Skip this part"}
                </button>
              )}
              <button className="pc-btn pc-yes" onClick={() => mark("added")}>
                <Check /> I added it
              </button>
            </div>
          </>
        )}
      </Body>
    );
  }
  if (view === "check") {
    return (
      <Body view="check">
        {guide && <p className="pc-note pc-guide">{guide}</p>}
        <Pictures story={storyData} marks={marks} index={index} select={(i) => show("check", i)} />
        <div className="pc-prompt">
          {prompt.hear()}
          <h2>{part.question}</h2>
        </div>
        <div className="pc-row">
          <button
            className="pc-btn pc-yes"
            onClick={() => mark(current === "added" ? "added" : "said")}
          >
            <Check /> I said it
          </button>
          <button className="pc-btn" onClick={() => show("add")}>
            <Plus /> Add it
          </button>
        </div>
        {error}
        <div className="pc-row pc-tools">
          {checked(current) ? (
            <button
              className="pc-link"
              onClick={() => {
                setMarks(marked(marks, index, "open"));
                setLastAddition(false);
              }}
            >
              Undo check
            </button>
          ) : (
            listen
          )}
          {current === "later" &&
          marks.some((m, i) => i !== index && (m === "later" || m === "open")) ? (
            <button className="pc-link" onClick={() => mark("skipped")}>
              Skip this part
            </button>
          ) : (
            <button
              className="pc-link"
              onClick={() => {
                setLastAddition(false);
                show(marks.includes("open") ? "confirm" : "finish");
              }}
            >
              Finish here
            </button>
          )}
        </div>
      </Body>
    );
  }
  if (view === "confirm" || view === "delete") {
    const deleting = view === "delete";
    return (
      <Body view={view}>
        <Buddy line={lines[view]} prompt={prompt} />
        <div className="pc-row">
          <button className="pc-btn pc-primary" onClick={() => show(deleting ? "finish" : "check")}>
            {deleting ? "Keep it" : "Keep checking"}
          </button>
          <button
            className="pc-btn"
            onClick={() => {
              if (deleting) audio.clear();
              show("finish");
            }}
          >
            {deleting ? "Delete it" : "Finish now"}
          </button>
        </div>
      </Body>
    );
  }
  if (view === "thanks") {
    return (
      <Body view="thanks">
        <Buddy girl line={added} prompt={prompt} />
        <div className="pc-tag pc-added">
          <Check />
          {label(index)} added
        </div>
        <div className="pc-row">
          <button className="pc-btn pc-primary" onClick={() => advance(marks)}>
            Next part <ChevronRight />
          </button>
        </div>
      </Body>
    );
  }
  return (
    <Body view="finish">
      <div className="pc-summary">
        <Buddy line={finishLine} prompt={prompt} girl={lastAddition} />
        {all && (
          <div className="pc-ribbon">
            {parts.map(({ element }, i) => (
              <span key={element}>
                <Check />
                {label(i)}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="pc-end-tools">
        {recorded && (
          <>
            {error}
            <div className="pc-row pc-tools">
              {listen}
              <Delete onDelete={() => show("delete")} />
            </div>
            <button className="pc-link pc-save" onClick={() => show("save")}>
              <Download />
              Save to device · Grown-ups
            </button>
            <p className="pc-note">You can listen here until you leave Story Check.</p>
          </>
        )}
        <div className="pc-row">
          <button
            className="pc-btn"
            onClick={() => {
              setLastAddition(false);
              show("check");
            }}
          >
            See pictures
          </button>
          <button className="pc-btn pc-primary" onClick={finish}>
            Keep going <ChevronRight />
          </button>
        </div>
      </div>
    </Body>
  );
}
