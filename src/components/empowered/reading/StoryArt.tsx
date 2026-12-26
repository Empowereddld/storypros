import type { CSSProperties } from "react";
import { resolveStoryImage } from "@/services/storyImages";
import { cn } from "@/lib/utils";
import { PAPER_CUT, type PageGuide } from "./paperCut";
import styles from "./StoryArt.module.css";

export function StoryArt({
  image,
  guide,
  enabled,
  preview = false,
}: {
  image: string;
  guide: PageGuide;
  enabled: boolean;
  preview?: boolean;
}) {
  return (
    <div
      className={cn(styles.frame, preview && styles.preview)}
      style={{ "--phone-ratio": guide.phoneRatio ?? 1.2 } as CSSProperties}
    >
      <div className={styles.art}>
        <img src={image} alt={guide.alt} draggable={false} />
        {enabled &&
          guide.labels.map(([text, x, y, side]) => (
            <span
              key={text}
              className={cn(styles.tag, styles[side])}
              style={{ left: x + "%", top: y + "%" }}
            >
              {text}
            </span>
          ))}
      </div>
    </div>
  );
}

// Give every option a picture, regardless of which answer is correct.
const mom = ["slide-01.webp", "535% auto", "61.6% 7%"] as const;
const pictures: Record<string, readonly [string, string?, string?]> = {
  Dan: ["slide-01.webp", "535% auto", "40.9% 12%"],
  Mom: mom,
  "His mom": mom,
  "Dan's mom": mom,
  "A bandage": ["vocab-bandage.webp"],
  "Daria's house": ["slide-02.webp", "cover"],
  "A paper airplane": ["vocab-paper-airplane.webp"],
  "He felt calm": ["vocab-calm.webp"],
  Calm: ["vocab-calm.webp", "cover", "center 20%"],
  Scared: ["slide-04.webp", "300% auto", "58% 11%"],
  Excited: ["slide-06.webp", "354% auto", "31% 10%"],
  "He folded paper": ["vocab-paper-airplane.webp"],
  "He walked with his mom": ["slide-01.webp", "cover"],
  "Keep making paper airplanes": ["vocab-paper-airplane.webp"],
  "Walk to Daria's house": ["slide-02.webp", "cover"],
  "Take a deep breath": ["after-breath.webp", "155% auto", "59% 25%"],
  "He asked for help": ["slide-05.webp", "cover"],
  "He got a paper cut": ["slide-03.webp", "230% auto", "39% 54%"],
  "Daria's dad": ["slide-05.webp", "345% auto", "56% 6%"],
  "He asked for a bandage": ["slide-05.webp", "cover"],
  "Daria's dad put on a bandage": ["slide-05.webp", "200% auto", "48% 64%"],
};

export function AnswerPicture({ label }: { label: string }) {
  const picture = pictures[label.replaceAll("’", "'")];
  if (!picture) return null;
  const [filename, backgroundSize = "contain", backgroundPosition = "center"] = picture;
  const image = resolveStoryImage(PAPER_CUT, filename);
  if (!image) return null;
  return (
    <span
      aria-hidden="true"
      className={styles.picture}
      style={{ backgroundImage: 'url("' + image + '")', backgroundSize, backgroundPosition }}
    />
  );
}
