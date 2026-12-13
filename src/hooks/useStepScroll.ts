import { useLayoutEffect, useRef } from "react";

/** Reveal the new prompt after scrolling to an answer. A retry, a selection or
 * a rotation within the same step should leave the child's place intact. */
export function useStepScroll(step: string | number) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [step]);
  return panel;
}
