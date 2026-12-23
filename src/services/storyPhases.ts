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

// The final completion screen is not a playable section.
export const TOTAL_PLAYABLE_PHASES = PHASE_ORDER.length - 1;
