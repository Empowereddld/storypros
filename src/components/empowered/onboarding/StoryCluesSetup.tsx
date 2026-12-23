import { ArrowRight, Check, Lightbulb } from "lucide-react";
import { getStory } from "@/services/stories";
import { resolveStoryImage } from "@/services/storyImages";
import { cn } from "@/lib/utils";
import { AnswerPicture, StoryArt } from "../reading/StoryArt";
import { guides, PAPER_CUT, phrasesFor } from "../reading/paperCut";
import profile from "./Profile.module.css";
import styles from "./StoryCluesSetup.module.css";

const slide = getStory(PAPER_CUT)?.slides[0];
const image = resolveStoryImage(PAPER_CUT, slide?.image);

export function StoryCluesSetup({
  enabled,
  onChange,
  submitting,
  error,
  onContinue,
  onSkipRetry,
}: {
  enabled: boolean;
  onChange: (checked: boolean) => void;
  submitting: boolean;
  error: string | null;
  onContinue: () => void;
  onSkipRetry?: () => void;
}) {
  return (
    <section
      className={cn(profile.card, styles.setup)}
      aria-labelledby="clues-title"
      aria-busy={submitting}
    >
      <div className={styles.heading}>
        <h1 tabIndex={-1} id="clues-title">
          <Lightbulb aria-hidden="true" fill="#ffce3c" stroke="#8b5201" strokeWidth={1.5} />
          Story Clues
        </h1>
        <button
          type="button"
          role="switch"
          aria-label="Story Clues"
          aria-checked={enabled}
          className={styles.toggle}
          aria-describedby="clues-explanation"
          aria-controls="clues-example"
          onClick={() => onChange(!enabled)}
          disabled={submitting}
        >
          {enabled ? "On" : "Off"}
          <span aria-hidden="true">
            <i>{enabled && <Check strokeWidth={3} />}</i>
          </span>
        </button>
      </div>
      <p id="clues-explanation" className={styles.explain}>
        Show labels in the story and pictures beside the answers.
      </p>
      <div className={styles.example} id="clues-example">
        {slide && image && (
          <div className={styles.reader}>
            <StoryArt image={image} guide={guides[0]} enabled={enabled} preview />
            <p>{phrasesFor(slide.text, guides[0]).join("\n")}</p>
          </div>
        )}
        <div className={styles.question}>
          <p>Who went on a walk?</p>
          <div className={styles.answer}>
            <span>{enabled && <AnswerPicture label="Dan" />}Dan</span>
            and
            <span>{enabled && <AnswerPicture label="Mom" />}Mom</span>
          </div>
        </div>
      </div>
      <p className={styles.note}>You can change this setting at any time.</p>
      {error && (
        <p className={profile.failure} role="alert">
          {error}
        </p>
      )}
      <button className={profile.go} type="button" onClick={onContinue} disabled={submitting}>
        {submitting ? "Saving…" : onSkipRetry ? "Try again" : "Continue"}{" "}
        <ArrowRight className={profile.line} aria-hidden="true" />
      </button>
      {onSkipRetry && (
        <button className={profile.skip} type="button" onClick={onSkipRetry} disabled={submitting}>
          Finish without retrying
        </button>
      )}
    </section>
  );
}
