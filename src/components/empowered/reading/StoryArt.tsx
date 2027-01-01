import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { resolveStoryImage } from "@/services/storyImages";
import { cn } from "@/lib/utils";
import { PaperPlaneIcon } from "../StoryProsUi";
import { PAPER_CUT, type PageGuide } from "./paperCut";
import styles from "./StoryArt.module.css";

// A fresh image element per page prevents the browser from holding the previous
// picture under new labels. Keep the frame in place if the image is unavailable.
export function SlidePicture({
  image,
  alt,
  className,
  children,
}: {
  image: string | null;
  alt: string;
  className?: string;
  children?: ReactNode;
}) {
  const picture = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => {
    const img = picture.current;
    if (img?.complete && img.naturalWidth) setLoaded(true);
  }, []);
  return (
    <>
      {image && (
        <img
          ref={picture}
          src={image}
          alt={alt}
          draggable={false}
          className={className}
          style={loaded ? undefined : { visibility: "hidden" }}
          onLoad={() => setLoaded(true)}
        />
      )}
      {loaded ? (
        children
      ) : (
        <div
          className={cn(
            "absolute inset-0 grid place-items-center",
            alt ? "text-secondary" : "text-primary",
          )}
        >
          <PaperPlaneIcon className="h-16 w-16" />
          {alt && <span className="sr-only">{alt}</span>}
        </div>
      )}
    </>
  );
}

export function StoryArt({
  image,
  guide,
  enabled,
}: {
  image: string;
  guide: PageGuide;
  enabled: boolean;
}) {
  return (
    <div
      className={styles.frame}
      style={{ "--phone-ratio": guide.phoneRatio ?? 1.2 } as CSSProperties}
    >
      <div className={styles.art}>
        <SlidePicture key={image} image={image} alt={guide.alt}>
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
        </SlidePicture>
      </div>
    </div>
  );
}

// Give every option a picture, regardless of which answer is correct.
const mom = ["slide-01.webp", "536% auto", "59.2% 2%"] as const;
const askingForHelp = ["slide-05.webp", "cover", "28% center"] as const;
const pictures: Record<string, readonly [string, string?, string?]> = {
  Dan: ["slide-01.webp", "555% auto", "39% 10%"],
  Mom: mom,
  "His mom": mom,
  "Dan's mom": mom,
  "A bandage": ["vocab-bandage.webp"],
  "Daria's house": ["slide-02.webp", "cover"],
  "A paper airplane": ["vocab-paper-airplane.webp"],
  "He felt calm": ["vocab-calm.webp"],
  Calm: ["vocab-calm.webp", "cover", "center 20%"],
  Scared: ["slide-04.webp", "264% auto", "54% 0%"],
  Excited: ["slide-06.webp", "428% auto", "37% 0%"],
  "He folded paper": ["vocab-paper-airplane.webp"],
  "He walked with his mom": ["slide-01.webp", "cover"],
  "Keep making paper airplanes": ["vocab-paper-airplane.webp"],
  "Walk to Daria's house": ["slide-02.webp", "cover"],
  "Take a deep breath": ["after-breath.webp", "178% auto", "55% center"],
  "He asked for help": askingForHelp,
  "He got a paper cut": ["slide-03.webp", "235% auto", "10% 15%"],
  "Daria's dad": ["slide-05.webp", "310% auto", "55% 0%"],
  "He asked for a bandage": askingForHelp,
  "Daria's dad put on a bandage": ["slide-05.webp", "514% auto", "43.7% 66.4%"],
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
