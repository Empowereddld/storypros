import { useState, type ImgHTMLAttributes } from "react";
import { bundledFallback } from "@/services/storyImages";
import { PaperPlaneIcon } from "./StoryProsUi";
export function StoryArt({ src, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const [bad, setBad] = useState<string[]>([]);
  const current = bad.includes(src) ? bundledFallback(src) : src;
  if (!current || bad.includes(current)) return <PaperPlaneIcon className="size-12 text-primary" />;
  return (
    <img alt="" {...props} src={current} onError={() => setBad((prev) => [...prev, current])} />
  );
}
