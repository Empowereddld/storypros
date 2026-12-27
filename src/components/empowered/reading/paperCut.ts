export const PAPER_CUT = "dan-and-the-paper-cut";

// Positions are percentages of the uncropped illustration. Times refer to
// the recorded narration, so changing playback speed keeps the cues in sync.
export interface PageGuide {
  alt: string;
  phrases: [firstWord: number, seconds: number][];
  labels: [text: string, x: number, y: number, direction: "left" | "right" | "above" | "below"][];
  phoneRatio?: number;
}

export const guides: PageGuide[] = [
  {
    alt: "Dan walks beside his mom on a sunny sidewalk.",
    phrases: [
      [0, 0],
      [2, 0.865],
      [6, 1.78],
    ],
    labels: [
      ["Dan", 36.9, 40, "left"],
      ["Mom", 66.4, 38, "right"],
    ],
  },
  {
    alt: "Daria and her dad welcome Dan and his mom at the door.",
    phrases: [
      [0, 0],
      [5, 0.946],
    ],
    labels: [["Daria’s house", 52, 73, "below"]],
    phoneRatio: 1.52,
  },
  {
    alt: "Dan looks at his cut finger. Daria sits with him at a table with paper airplanes.",
    phrases: [
      [0, 0],
      [7, 2.19],
      [12, 3.32],
    ],
    labels: [["Paper cut", 46, 51.6, "right"]],
  },
  {
    alt: "Dan looks scared as he looks at his cut finger and starts a deep breath.",
    phrases: [
      [0, 0],
      [8, 2.3],
      [14, 3.62],
    ],
    labels: [["Deep breath", 60, 71, "above"]],
  },
  {
    alt: "Daria’s dad helps Dan with a bandage from a first aid kit.",
    phrases: [
      [0, 0],
      [4, 1.3],
    ],
    labels: [
      ["Daria’s dad", 55.8, 37.8, "below"],
      ["Bandage", 44.8, 65.4, "below"],
    ],
    phoneRatio: 1.71,
  },
  {
    alt: "Dan smiles and holds his paper airplane up. Daria stands nearby.",
    phrases: [
      [0, 0],
      // The revised page uses device speech, which follows the word boundary at “Now”.
      [8, 2.06],
    ],
    labels: [
      ["Dan", 32, 42, "left"],
      ["Daria", 73, 44, "right"],
    ],
    phoneRatio: 1.725,
  },
];

export function phrasesFor(text: string, guide: PageGuide) {
  const words = text.split(" ");
  return guide.phrases.map(([start], index) =>
    words.slice(start, guide.phrases[index + 1]?.[0]).join(" "),
  );
}
