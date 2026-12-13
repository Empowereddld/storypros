import { useLayoutEffect, useRef } from "react";
import { travel, still } from "@/lib/motion";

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
