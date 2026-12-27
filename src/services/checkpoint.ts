/* ─────────────────────────────────────────────
 * Story checkpoints — pause/resume mid-story
 *
 * A story spans several reading and activity phases.
 * After every completed phase we save a checkpoint so
 * a closed tab, dead battery, or interrupted session
 * resumes at the next phase. Activities can also
 * save the current item without completing a phase.
 *
 * Device-local (localStorage) by design: the common
 * failure is the same device losing the session.
 * Checkpoints expire after 7 days and are cleared on
 * story completion or an explicit "start over".
 * ───────────────────────────────────────────── */

import type { ActivityAttempt, ItemProgress, PhaseResult } from "@/types/story";

const CHECKPOINT_PREFIX = "storypros_checkpoint";
const CHECKPOINT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Feature checks and the final sentences are one scored vocabulary activity.
export interface WordProgress {
  step: number;
  attempts: ActivityAttempt[];
  legacy?: boolean;
}

export interface StoryCheckpoint {
  wordProgress?: WordProgress;
  itemProgress?: ItemProgress;
  /** Display only. Never credit the wallet when restoring a story. */
  earnedSoFar?: number;
  storyId: string;
  childId: string;
  /** Index into the engine's PHASE_ORDER — the next phase to play */
  phaseIndex: number;
  /** Current illustrated page, when still reading the opening slides. */
  slideIndex?: number;
  /** Results from the phases completed so far */
  phaseResults: PhaseResult[];
  savedAt: string; // ISO
}

function key(childId: string, storyId: string): string {
  return `${CHECKPOINT_PREFIX}_${childId}_${storyId}`;
}

/** Save (overwrite) the checkpoint for a child + story */
export function saveCheckpoint(
  childId: string,
  storyId: string,
  phaseIndex: number,
  phaseResults: PhaseResult[],
  slideIndex?: number,
  wordProgress?: WordProgress,
  progress?: Pick<StoryCheckpoint, "itemProgress" | "earnedSoFar">,
): void {
  try {
    const checkpoint: StoryCheckpoint = {
      storyId,
      childId,
      phaseIndex,
      phaseResults,
      slideIndex,
      wordProgress,
      itemProgress: progress?.itemProgress,
      earnedSoFar: progress?.earnedSoFar,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(key(childId, storyId), JSON.stringify(checkpoint));
  } catch {
    /* storage full or unavailable — resume is best-effort */
  }
}

/** Get a valid (non-expired, mid-story) checkpoint, or null */
export function getCheckpoint(childId: string, storyId: string): StoryCheckpoint | null {
  try {
    const raw = localStorage.getItem(key(childId, storyId));
    if (!raw) return null;
    const checkpoint = JSON.parse(raw) as StoryCheckpoint;

    // Expired?
    const age = Date.now() - new Date(checkpoint.savedAt).getTime();
    if (Number.isNaN(age) || age > CHECKPOINT_MAX_AGE_MS) {
      clearCheckpoint(childId, storyId);
      return null;
    }

    if (checkpoint.childId !== childId || checkpoint.storyId !== storyId) return null;
    if (!Number.isInteger(checkpoint.phaseIndex) || checkpoint.phaseIndex < 0) return null;
    if (
      checkpoint.phaseIndex === 0 &&
      !(Number.isInteger(checkpoint.slideIndex) && (checkpoint.slideIndex ?? 0) > 0)
    )
      return null;

    if (!Array.isArray(checkpoint.phaseResults)) return null;
    return checkpoint;
  } catch {
    return null;
  }
}

/** Remove the checkpoint (story finished or restarted) */
export function clearCheckpoint(childId: string, storyId: string): void {
  try {
    localStorage.removeItem(key(childId, storyId));
  } catch {
    /* ignore */
  }
}
