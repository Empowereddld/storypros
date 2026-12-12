import type { StoryPhase } from "@/types/story";

/** The ordered list of phases a child goes through */
export const PHASE_ORDER: StoryPhase[] = [
  "slides",
  "intro-questions",
  "comprehension",
  "intro-sequencing",
  "sequencing",
  "brain-break",
  "intro-vocabulary",
  "vocab-intro",
  "vocab-quiz",
  "intro-sentences",
  "sentence-builder",
  "brain-break-2",
  "intro-jokes",
  "joke",
  "phonological",
  "intro-retell",
  "delayed-retell",
  "retell-check",
  "personal-connection",
  "story-complete",
];

// The closing celebration is a destination, not an activity.
export const TOTAL_PLAYABLE_PHASES = PHASE_ORDER.length - 1;

/** A partial first reading should never be presented as "Not started yet". */
export function storyPercent(phaseIndex: number, pageIndex = 0, pageCount = 0) {
  const fraction =
    phaseIndex === 0 && pageCount > 0 ? Math.min(pageIndex, pageCount - 1) / pageCount : 0;
  const rounded = Math.round((100 * (phaseIndex + fraction)) / TOTAL_PLAYABLE_PHASES);
  return Math.min(100, Math.max(fraction > 0 ? 1 : 0, rounded));
}
