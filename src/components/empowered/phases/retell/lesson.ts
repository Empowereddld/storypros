import type { StoryData } from "@/types/story";
import { elements } from "../storyElementTags";

export const parts = [
  {
    element: "character",
    question: "Did I say who was in the story?",
    hint: "Who went for a walk?",
    starter: "Dan and …",
    detail: "who was in the story",
    alt: "Dan walking with his mom",
  },
  {
    element: "place",
    question: "Did I say where they went?",
    hint: "Where did they go?",
    starter: "They went to …",
    detail: "where they went",
    alt: "Dan and his mom arriving at Daria’s house",
  },
  {
    element: "problem",
    question: "Did I tell what went wrong?",
    hint: "What happened to Dan?",
    starter: "Dan got a …",
    detail: "what went wrong",
    alt: "Dan looking at his paper cut",
  },
  {
    element: "emotion",
    question: "Did I say how Dan felt?",
    hint: "How did Dan feel?",
    starter: "Dan felt …",
    detail: "how Dan felt",
    alt: "Dan looking scared",
  },
  {
    element: "action",
    question: "Did I say what Dan did?",
    hint: "What did Dan ask for?",
    starter: "Dan asked for …",
    detail: "what Dan did",
    alt: "Dan asking Daria’s dad for a bandage",
  },
  {
    element: "result",
    question: "Did I tell how it ended?",
    hint: "What could Dan do now?",
    starter: "Dan could keep …",
    detail: "how the story ended",
    alt: "Dan flying his paper airplane",
  },
] as const;

export function hasPaperCutRetell(story: StoryData) {
  return (
    story.id === "dan-and-the-paper-cut" &&
    story.slides.length === parts.length &&
    parts.every(({ element }, i) => story.slides[i].story_element === element)
  );
}

export type Mark = "open" | "said" | "later" | "added" | "skipped";
export const checked = (mark: Mark) => mark === "said" || mark === "added";

export function marked(marks: Mark[], index: number, value: Mark) {
  return marks.map((m, i) => (i === index ? value : m));
}

// Offer each reminder once, after the remaining pictures. Skipped parts are
// still available by tapping the picture, but never block completion.
export function nextPart(marks: Mark[]) {
  const open = marks.indexOf("open");
  return open < 0 ? marks.indexOf("later") : open;
}

export function label(index: number) {
  return elements[parts[index].element].name;
}
