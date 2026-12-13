/* ─────────────────────────────────────────────
 * Family Feedback Sheet (beta)
 * Parent-facing, three questions on one screen.
 * Rows go to screen_feedback under the
 * "beta-family-feedback" screen key so the team
 * sees them on /review under "Beta families".
 * Callers hide the entry points in demo mode.
 * ───────────────────────────────────────────── */

import { useState, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { db, logSyncError } from "@/services/cloud";
import { TactileButton } from "./TactileButton";

export const FAMILY_FEEDBACK_SCREEN_KEY = "beta-family-feedback";
export const FAMILY_FEEDBACK_CATEGORY = "Beta families";

const MAX_ANSWER = 900;

const RATINGS: { value: number; face: string; label: string }[] = [
  { value: 1, face: "😣", label: "Hard" },
  { value: 2, face: "🙁", label: "A bit hard" },
  { value: 3, face: "😐", label: "Okay" },
  { value: 4, face: "🙂", label: "Good" },
  { value: 5, face: "😄", label: "Great" },
];

interface FamilyFeedbackSheetProps {
  /** Story title, or "General" when not opened from a story */
  context: string;
  onClose: () => void;
}

export function FamilyFeedbackSheet({ context, onClose }: FamilyFeedbackSheetProps) {
  const modal = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const { profile } = useAuth();
  const [rating, setRating] = useState<number | null>(null);
  const [hard, setHard] = useState("");
  const [enjoyed, setEnjoyed] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSend() {
    if (rating === null || busy) return;
    setBusy(true);
    setError("");
    const ratingLabel = RATINGS.find((r) => r.value === rating)?.label ?? "";
    const content = [
      `How did it go: ${rating} of 5 (${ratingLabel})`,
      `Anything confusing or hard: ${hard.trim() || "(no answer)"}`,
      `What their child enjoyed: ${enjoyed.trim() || "(no answer)"}`,
    ].join("\n");

    const { error: insertError } = await db.from("screen_feedback").insert({
      screen_key: FAMILY_FEEDBACK_SCREEN_KEY,
      screen_label: context,
      category: FAMILY_FEEDBACK_CATEGORY,
      author: profile?.displayName?.trim().slice(0, 80) || null,
      content,
    });
    setBusy(false);
    if (insertError) {
      logSyncError("submit family feedback")(insertError);
      setError("That didn't send. Check your connection and try again.");
      return;
    }
    setSent(true);
  }

  return (
    <dialog
      ref={modal}
      className="family-feedback"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="family-feedback-title"
    >
      <div className="relative flex max-h-full w-full max-w-lg flex-col overflow-y-auto rounded-t-[28px] bg-card p-5 shadow-soft no-scrollbar sm:rounded-[28px] sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-accent/40"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        {sent ? (
          <div className="py-6 text-center">
            <h2
              id="family-feedback-title"
              className="font-display text-2xl font-extrabold text-primary"
            >
              Thank you!
            </h2>
            <p className="mx-auto mt-2 max-w-[20rem] text-[15px] font-semibold leading-relaxed text-ink-soft">
              Your feedback helps us make Story Pros better.
            </p>
            <div className="mt-6">
              <TactileButton onClick={onClose}>Done</TactileButton>
            </div>
          </div>
        ) : (
          <>
            <h2
              id="family-feedback-title"
              className="pr-10 font-display text-xl font-extrabold text-primary"
            >
              How did it go?
            </h2>
            {context !== "General" && (
              <p className="mt-0.5 text-[13px] font-semibold text-ink-soft">{context}</p>
            )}

            <div
              className="mt-3 grid grid-cols-5 gap-2"
              role="radiogroup"
              aria-label="How did it go?"
            >
              {RATINGS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  role="radio"
                  aria-checked={rating === r.value}
                  aria-label={`${r.value}: ${r.label}`}
                  onClick={() => setRating(r.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-2xl border-2 py-2 transition-colors",
                    rating === r.value
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <span className="text-[28px] leading-none" aria-hidden>
                    {r.face}
                  </span>
                  <span className="text-[11px] font-bold text-ink-soft">{r.label}</span>
                </button>
              ))}
            </div>

            <label
              htmlFor="feedback-hard"
              className="mt-4 block text-sm font-extrabold text-primary"
            >
              Was anything confusing or hard?
            </label>
            <textarea
              id="feedback-hard"
              rows={2}
              value={hard}
              maxLength={MAX_ANSWER}
              onChange={(e) => setHard(e.target.value)}
              className="mt-1.5 w-full resize-none rounded-2xl border-2 border-primary/25 bg-card px-3 py-2 text-[15px] font-medium text-ink outline-none focus:border-primary"
            />

            <label
              htmlFor="feedback-enjoyed"
              className="mt-3 block text-sm font-extrabold text-primary"
            >
              What did your child enjoy?
            </label>
            <textarea
              id="feedback-enjoyed"
              rows={2}
              value={enjoyed}
              maxLength={MAX_ANSWER}
              onChange={(e) => setEnjoyed(e.target.value)}
              className="mt-1.5 w-full resize-none rounded-2xl border-2 border-primary/25 bg-card px-3 py-2 text-[15px] font-medium text-ink outline-none focus:border-primary"
            />

            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
                {error}
              </p>
            )}

            <div className="mt-4">
              <TactileButton onClick={handleSend} disabled={rating === null || busy}>
                {busy ? "Sending..." : "Send feedback"}
              </TactileButton>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
