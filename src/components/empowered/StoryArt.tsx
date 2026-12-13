import { useLayoutEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { bundledFallback } from "@/services/storyImages";
import { travel, still } from "@/lib/motion";
import { PaperPlaneIcon } from "./StoryProsUi";
let origin: { src: string; rect: DOMRect; time: number } | undefined;
export function liftCover(img: HTMLImageElement | null) {
  origin =
    img?.complete && img.naturalWidth && !still()
      ? { src: img.src, rect: img.getBoundingClientRect(), time: performance.now() }
      : undefined;
}
export function useCover(src: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const start = origin;
    origin = undefined;
    if (
      !start ||
      !src ||
      performance.now() - start.time > 850 ||
      !ref.current ||
      new URL(src, location.href).href !== start.src
    )
      return;
    return travel(start.src, start.rect, ref.current, 340);
  }, [src]);
  return ref;
}
export function StoryArt({ src, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const [bad, setBad] = useState<string[]>([]);
  const current = bad.includes(src) ? bundledFallback(src) : src;
  if (!current || bad.includes(current)) return <PaperPlaneIcon className="size-12 text-primary" />;
  return (
    <img alt="" {...props} src={current} onError={() => setBad((prev) => [...prev, current])} />
  );
}
