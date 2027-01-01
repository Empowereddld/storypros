import { useEffect } from "react";
import dan from "@/assets/child-avatar.png";
import daria from "@/assets/daria-solo.png";
import waving from "@/assets/daria-waving.webp";
import pointing from "@/assets/daria-pointing.webp";
import thinking from "@/assets/dan-daria-thinking.webp";
import celebrate from "@/assets/dan-daria-celebrate.webp";
import highFive from "@/assets/dan-daria-highfive.webp";
import { resolveStoryImage } from "@/services/storyImages";
import type { StoryData, StoryPhase } from "@/types/story";
import { PAPER_CUT } from "../reading/paperCut";
import { warmImage } from "../village/roomArt";
import { hasPaperCutRhymes } from "./rhyme-time/lesson";

// Only the first illustration or pair on the next screen. The activity itself
// still owns its narration, progress, and handling of unavailable pictures.
function openingArt(story: StoryData, phase: StoryPhase) {
  const guided = story.id === PAPER_CUT;
  const image = (file?: string) => resolveStoryImage(story.id, file);
  switch (phase) {
    case "intro-questions":
      return [guided ? thinking : dan];
    case "comprehension": {
      const element = story.comprehension_questions[0]?.story_element;
      return [image(story.slides.find((slide) => slide.story_element === element)?.image)];
    }
    case "intro-sequencing":
      return [guided ? waving : daria];
    case "sequencing":
      // Dan's two missing pictures are revealed together as choices.
      return guided
        ? [image(story.slides[3]?.image), image(story.slides[4]?.image)]
        : [image(story.sequencing_frames[0]?.image)];
    case "brain-break":
    case "brain-break-2":
      return [guided ? dan : celebrate];
    case "intro-vocabulary":
      return guided ? [dan, image(story.vocabulary_words[0]?.image)] : [dan];
    case "vocab-intro":
    case "vocab-quiz":
      return [image(story.vocabulary_words[0]?.image)];
    case "intro-sentences":
      return guided ? [pointing, image("vocab-paper-airplane.webp")] : [daria];
    case "sentence-builder":
      return [image(story.sentence_frames[0]?.support?.image)];
    case "intro-jokes":
      return [guided ? image(story.joke.meaning_1.image) : dan];
    case "joke":
      return [image(guided ? "joke-backyard.webp" : story.joke.meaning_1.image)];
    case "phonological":
      return hasPaperCutRhymes(story)
        ? [image("word-art-coveredCut.webp"), image("rhyme-pictures.webp")]
        : [];
    case "intro-retell":
      return hasPaperCutRhymes(story) ? [highFive, dan] : [dan];
    case "delayed-retell":
      return [image(story.slides[0]?.image)];
    case "personal-connection":
      return guided && story.personal_connection.guide ? [image("vocab-calm.webp")] : [];
    case "story-complete":
      return [celebrate];
    default:
      return [];
  }
}

export function useNextActivityArt(story: StoryData, next?: StoryPhase) {
  useEffect(() => {
    if (!next || document.hidden || !navigator.onLine) return;
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    if (connection?.saveData || connection?.effectiveType?.endsWith("2g")) return;
    for (const src of openingArt(story, next)) {
      if (src) warmImage(src, "low");
    }
  }, [story, next]);
}
