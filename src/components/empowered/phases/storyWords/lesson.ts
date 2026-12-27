import type { SFAFeatures, StoryData, VocabularyWord } from "@/types/story";

// Transparent object illustrations live alongside the story as word-art-<name>.webp.
type ObjectName =
  | "food"
  | "animal"
  | "kit"
  | "eat"
  | "throw"
  | "flyPlane"
  | "coveredCut"
  | "rope"
  | "ball"
  | "pad"
  | "wheel"
  | "leaf"
  | "fishTank"
  | "freezer"
  | "fruit"
  | "toys"
  | "clothing"
  | "toothbrush"
  | "cook"
  | "sheet"
  | "crumpled"
  | "roots"
  | "wings"
  | "teeth"
  | "bathtub"
  | "lunchbox"
  | "field"
  | "colours";

export type Art =
  ObjectName | `${string}.webp` | "angry" | "tired" | "excited" | "crying" | "feelings";
export type Feature = keyof SFAFeatures;

interface Lesson {
  word: string;
  name: string;
  introduction: string;
  features: {
    key: Feature;
    picture: Art;
    cluePicture?: Art;
    sentence: string;
    prompt: string;
    clue: string;
    choices: [Art, Art, Art];
    labels?: [string, string, string];
  }[];
  sentenceClue: string;
}

// Keep the story JSON's answer keys, question positions and sentence artwork.
// These shorter prompts and picture cues are specific to the Paper Cut story.
const lessons: Lesson[] = [
  {
    word: "bandage",
    name: "Bandage",
    introduction: "Dan needed a bandage after he got a paper cut.",
    features: [
      {
        key: "category",
        picture: "vocab-bandage-category.webp",
        sentence: "A bandage is a first aid item.",
        prompt: "What group is a bandage in?",
        clue: "Look inside the first aid kit. What else helps when you get hurt?",
        choices: ["food", "animal", "kit"],
      },
      {
        key: "function",
        picture: "coveredCut",
        cluePicture: "slide-05.webp",
        sentence: "You use a bandage to cover a cut and help stop bleeding.",
        prompt: "What do you do with a bandage?",
        clue: "Dan cut his finger. What could he do with a bandage?",
        choices: ["eat", "throw", "coveredCut"],
      },
      {
        key: "appearance",
        picture: "vocab-bandage.webp",
        sentence: "A bandage looks like a small sticky strip.",
        prompt: "What does a bandage look like?",
        clue: "Look at the shape. It’s short and flat.",
        choices: ["rope", "vocab-bandage.webp", "ball"],
      },
      {
        key: "parts",
        picture: "vocab-bandage.webp",
        sentence: "It has a soft pad and sticky sides.",
        prompt: "Which part is on a bandage?",
        clue: "Look at the soft part in the middle. It goes over the cut.",
        choices: ["pad", "wheel", "leaf"],
      },
      {
        key: "location",
        picture: "vocab-bandage-location.webp",
        sentence: "You can find a bandage in a first aid kit at home or at school.",
        prompt: "Where could you find a bandage?",
        clue: "Look for the box with a cross on it.",
        choices: ["fishTank", "kit", "freezer"],
      },
    ],
    sentenceClue: "Daria’s dad covered Dan’s cut. Listen for someone who got hurt.",
  },
  {
    word: "paper airplane",
    name: "Paper airplane",
    introduction: "Dan was making a paper airplane when he got a paper cut.",
    features: [
      {
        key: "category",
        picture: "toys",
        sentence: "A paper airplane is a toy.",
        prompt: "What group is a paper airplane in?",
        clue: "Think of things you play with, like a ball.",
        choices: ["fruit", "toys", "clothing"],
      },
      {
        key: "function",
        picture: "slide-06.webp",
        sentence: "You throw a paper airplane so it can fly.",
        prompt: "What do you do with a paper airplane?",
        clue: "Look at Dan’s hand. What happens when he lets go?",
        choices: ["flyPlane", "toothbrush", "cook"],
      },
      {
        key: "appearance",
        picture: "vocab-paper-airplane.webp",
        sentence: "A paper airplane looks like folded paper with wings.",
        prompt: "What does a paper airplane look like?",
        clue: "Look for the folds that make the wings.",
        choices: ["vocab-paper-airplane.webp", "sheet", "crumpled"],
      },
      {
        key: "parts",
        picture: "wings",
        sentence: "A paper airplane has two wings, a nose and a fold down the middle.",
        prompt: "Which part helps a paper airplane fly?",
        clue: "Look at the two wide parts on either side of the fold.",
        choices: ["roots", "wings", "teeth"],
      },
      {
        key: "location",
        picture: "slide-06.webp",
        sentence: "Dan and Daria have lots of open space to fly their planes.",
        prompt: "Where is there room to fly a paper airplane?",
        clue: "Look for a place with lots of room to run.",
        choices: ["bathtub", "lunchbox", "field"],
      },
    ],
    sentenceClue: "Remember how Dan folded the paper. What could the airplane do?",
  },
  {
    word: "calm",
    name: "Calm",
    introduction: "Dan took a deep breath to feel calm.",
    features: [
      {
        key: "category",
        picture: "feelings",
        sentence: "Calm is a feeling word.",
        prompt: "What group does 'calm' belong to?",
        clue: "Scared and happy tell us how we feel. Calm does too.",
        choices: ["colours", "feelings", "animal"],
        labels: ["Colours", "Feelings", "Animals"],
      },
      {
        key: "appearance",
        picture: "vocab-calm.webp",
        sentence: "Dan’s face looks relaxed. He’s breathing slowly.",
        prompt: "Which picture shows Dan feeling calm?",
        clue: "Look at Dan’s face as he takes a slow breath.",
        choices: ["vocab-calm.webp", "excited", "crying"],
        labels: ["Relaxed and breathing slowly", "Cheering and shouting", "Crying"],
      },
      {
        key: "synonyms",
        picture: "quiz-calm-q3-b.webp",
        sentence: "Peaceful and relaxed mean almost the same as calm.",
        prompt: "Which word means almost the same as 'calm'?",
        clue: "Dan feels relaxed and at peace. Listen for a word that means that.",
        choices: ["angry", "tired", "vocab-calm.webp"],
      },
    ],
    sentenceClue: "Think about how Dan felt after he took a deep breath.",
  },
];

export function hasPaperCutWords(story: StoryData) {
  const words = story.vocabulary_words;
  return (
    story.id === "dan-and-the-paper-cut" &&
    words.length === lessons.length &&
    lessons.every((lesson, i) => {
      const word = words[i];
      return (
        word.word === lesson.word &&
        word.quiz_questions.length === lesson.features.length + 1 &&
        word.quiz_questions.every(
          (q) => q.options.length === 3 && q.options.every((o) => ["a", "b", "c"].includes(o.id)),
        )
      );
    })
  );
}

export const headings: Record<Feature, string> = {
  category: "What group is it in?",
  function: "What it does",
  appearance: "What it looks like",
  parts: "Its parts",
  location: "Where you find it",
  synonyms: "Similar words",
};

export function buildRounds(words: VocabularyWord[]) {
  let start = 0;
  return lessons.map((lesson, wi) => {
    const word = words[wi];
    const offset = start;
    start += word.quiz_questions.length;
    const questions = word.quiz_questions.map((q, qi) => {
      const feature = lesson.features[qi];
      const slug = lesson.word.replaceAll(" ", "-");
      const options = q.options.map((opt) => {
        const index = ["a", "b", "c"].indexOf(opt.id);
        const picture: Art = feature?.choices[index] ?? `quiz-${slug}-q${wi + 1}-${opt.id}.webp`;
        return { ...opt, text: feature?.labels?.[index] ?? opt.text ?? opt.label, picture };
      });
      const answer = options.find((o) => o.correct)!;
      return {
        index: offset + qi,
        options,
        prompt: feature?.prompt ?? q.prompt,
        clue: feature?.clue ?? lesson.sentenceClue,
        example: feature?.cluePicture ?? feature?.picture ?? lesson.features[1].picture,
        meaning: feature?.sentence ?? answer.text,
      };
    });
    return { ...lesson, art: word.image as Art, questions };
  });
}

export type Round = ReturnType<typeof buildRounds>[number];
export type Question = Round["questions"][number];
export type Step = { wi: number; kind: "teach" | "practice" | "sentence"; index: number };

export function stepsFor(rounds: Round[], mode: "rounds" | "review" | "legacy"): Step[] {
  const steps: Step[] = [];
  if (mode !== "review")
    rounds.forEach((round, wi) => {
      if (mode === "rounds") {
        for (let i = 0; i <= round.features.length; i++)
          steps.push({ wi, index: i, kind: "teach" });
      }
      round.features.forEach((_, index) => steps.push({ wi, index, kind: "practice" }));
    });
  if (mode !== "rounds")
    rounds.forEach((round, wi) =>
      steps.push({ wi, index: round.features.length, kind: "sentence" }),
    );
  return steps;
}
