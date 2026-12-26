import type { StoryData } from "@/types/story";

export const pairs = [
  { target: "cut", match: "nut", choices: ["nut", "hat", "bed"], praise: "Great listening!" },
  { target: "dad", match: "sad", choices: ["cup", "bell", "sad"], praise: "You got it!" },
];

// Only use these recorded prompts and illustrations for their matching lesson.
export function hasPaperCutRhymes(story: StoryData) {
  return (
    story.id === "dan-and-the-paper-cut" &&
    story.phonological_items.length === pairs.length &&
    story.phonological_items.every(({ type, prompt, options }, i) => {
      const { target, match, choices } = pairs[i];
      return (
        type === "rhyme" &&
        prompt === "Which word rhymes with " + target + "?" &&
        options.length === choices.length &&
        choices.every((word) =>
          options.some(
            (o) => (o.text ?? o.label) === word && Boolean(o.correct) === (word === match),
          ),
        )
      );
    })
  );
}
