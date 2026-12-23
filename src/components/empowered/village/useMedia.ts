import { useLayoutEffect, useState } from "react";

export function useMedia(query: string) {
  const [matches, set] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useLayoutEffect(() => {
    const media = window.matchMedia(query);
    const sync = () => set(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [query]);
  return matches;
}
