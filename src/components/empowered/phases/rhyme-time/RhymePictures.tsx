import { resolveStoryImage } from "@/services/storyImages";

// Tight artwork bounds [left, top, right, bottom, display square] in the 1254px sheet.
// Keep each picture at the same visual scale in the question, choices and feedback.
const tiles: Record<string, number[]> = {
  nut: [9, 60, 402, 404, 424],
  hat: [426, 9, 805, 410, 437],
  bed: [845, 45, 1242, 402, 424],
  cup: [26, 460, 410, 796, 398],
  bell: [451, 425, 756, 828, 440],
  sad: [870, 420, 1221, 832, 440],
  cat: [37, 835, 374, 1247, 434],
  bat: [395, 867, 833, 1170, 450],
  dad: [835, 834, 1253, 1245, 425],
};
const sheet = 1254;
const art = (file: string) => 'url("' + resolveStoryImage("dan-and-the-paper-cut", file) + '")';

export function RhymePicture({ word }: { word: string }) {
  if (word === "cut") {
    return (
      <span
        className="illustration cut"
        aria-hidden
        style={{ backgroundImage: art("word-art-coveredCut.webp") }}
      />
    );
  }
  const [x, y, right, bottom, size] = tiles[word];
  const w = right - x;
  const h = bottom - y;
  return (
    <span className={"illustration " + word} aria-hidden>
      <span
        className="tile"
        style={{
          width: (100 * w) / size + "%",
          height: (100 * h) / size + "%",
          backgroundImage: art("rhyme-pictures.webp"),
          backgroundSize: (100 * sheet) / w + "% " + (100 * sheet) / h + "%",
          backgroundPosition: (100 * x) / (sheet - w) + "% " + (100 * y) / (sheet - h) + "%",
        }}
      />
    </span>
  );
}
