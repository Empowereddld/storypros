// Replace the developer overlay in this export only. A direct jump uses a
// separate disposable copy of the demo data. Ordinary journeys are untouched.
import { useLayoutEffect } from "react";
export function DevNavProvider({ children }) {
  return children;
}
export function useDevSubSteps() {}
export function DevPhaseNav({ phases, index, onChange }) {
  useLayoutEffect(() => {
    const target = window.requestedPhase;
    if (target) {
      window.requestedPhase = null;
      const jump = phases.indexOf(target);
      if (jump >= 0 && jump !== index) {
        onChange(jump);
        return;
      }
    }
    parent.review.onPhase(window, phases[index]);
    return () => parent.review.onPhase(window, "");
  }, [index, phases, onChange]);
  return null;
}
