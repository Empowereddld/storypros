import type { ItemProgress, StoryData, StoryPhase } from "@/types/story";
import type { StoryCheckpoint } from "@/services/checkpoint";
import { PHASE_ORDER } from "@/services/storyPhases";
import { buildRounds, hasPaperCutWords, stepsFor } from "./storyWords/lesson";
import { parts } from "./retell/lesson";

// Old saves have only a phase. A stale or incompatible item should fall back to
// that phase, never to a different child's answers or an out-of-range screen.
export function savedItem(checkpoint: StoryCheckpoint, story: StoryData): ItemProgress | undefined {
  const item = checkpoint.itemProgress;
  if (
    !item ||
    item.phase !== PHASE_ORDER[checkpoint.phaseIndex] ||
    !Number.isInteger(item.index) ||
    item.index < 0
  )
    return;
  switch (item.phase) {
    case "retell-check":
      if (
        item.index < parts.length &&
        ["check", "add", "finish"].includes(item.view) &&
        Array.isArray(item.marks) &&
        item.marks.length === parts.length &&
        item.marks.every((mark) => ["open", "said", "added", "later", "skipped"].includes(mark))
      )
        return item;
      return;
    case "joke":
      return item.index < 4 ? item : undefined;
    case "personal-connection":
      return item.index === 1 ? item : undefined;
  }
  const phase = item.phase;
  const count = {
    comprehension: story.comprehension_questions.length,
    "sentence-builder": story.sentence_frames.length,
    phonological: story.phonological_items.length,
    sequencing: 1,
  }[phase];
  const type = phase === "sentence-builder" ? "sentence_builder" : phase;
  if (!count || item.index >= count || !Array.isArray(item.attempts)) return;
  for (const a of item.attempts) {
    if (
      a?.child_id !== checkpoint.childId ||
      a.story_id !== story.id ||
      a.activity_type !== type ||
      !Number.isInteger(a.question_index) ||
      a.question_index < 0 ||
      a.question_index > item.index ||
      !Number.isInteger(a.attempt_number) ||
      a.attempt_number < 1
    )
      return;
    const i = a.question_index;
    if (phase === "sequencing") {
      if (a.selected_option !== (a.is_correct ? "1,2,3,4,5,6" : "1,2,3,5,4,6")) return;
      continue;
    }
    const options =
      phase === "comprehension"
        ? story.comprehension_questions[i].options
        : phase === "sentence-builder"
          ? story.sentence_frames[i].choices
          : story.phonological_items[i].options;
    const option = options.find((o) => o.id === a.selected_option);
    if (!option || !!option.correct !== a.is_correct) return;
  }
  return item;
}

const activities: Partial<Record<StoryPhase, string>> = {
  "intro-questions": "Question Time",
  comprehension: "Question Time",
  "intro-sequencing": "Put It In Order",
  sequencing: "Put It In Order",
  "brain-break": "Brain Break",
  "brain-break-2": "Brain Break",
  "intro-vocabulary": "Story Words",
  "vocab-intro": "Story Words",
  "vocab-quiz": "Story Words",
  "intro-sentences": "Build a Sentence",
  "sentence-builder": "Build a Sentence",
  "intro-jokes": "Joke Time",
  joke: "Joke Time",
  phonological: "Rhyme Time",
  "intro-retell": "Tell the Story",
  "delayed-retell": "Tell the Story",
  "retell-check": "Story Check",
  "personal-connection": "Your Turn",
};

export function resumeMessage(story: StoryData, checkpoint: StoryCheckpoint) {
  const phase = PHASE_ORDER[checkpoint.phaseIndex];
  const item = savedItem(checkpoint, story);
  const n = (item?.index ?? 0) + 1;
  const activity = activities[phase] ?? story.title;
  let message = "Let’s pick up where you left off.";
  if (phase === "comprehension")
    message = `You’re on question ${n} of ${story.comprehension_questions.length}.`;
  if (phase === "sentence-builder")
    message = `You’re on sentence ${n} of ${story.sentence_frames.length}.`;
  if (phase === "phonological")
    message = `You’re on question ${n} of ${story.phonological_items.length}.`;
  if (item?.phase === "retell-check")
    message =
      item.view === "finish"
        ? "You finished your story check!"
        : `You’re on part ${n} of ${parts.length}.`;
  if ((phase === "vocab-intro" || phase === "vocab-quiz") && hasPaperCutWords(story)) {
    const words = checkpoint.wordProgress;
    const rounds = buildRounds(story.vocabulary_words);
    const mode = phase === "vocab-intro" ? "rounds" : !words || words.legacy ? "legacy" : "review";
    const step = stepsFor(rounds, mode)[words?.step ?? 0];
    if (step) message = `Your word is “${rounds[step.wi].word}”.`;
  }
  return { activity, message };
}
