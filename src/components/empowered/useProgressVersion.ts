import { useEffect, useReducer } from "react";

// Recompute cached display data when cloud hydration finishes on an open screen.
export function useProgressVersion() {
  const [version, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const keys = ["storypros:progress-updated", "storypros:subscriptions-updated"];
    for (const key of keys) window.addEventListener(key, refresh);
    refresh();
    return () => {
      for (const key of keys) window.removeEventListener(key, refresh);
    };
  }, []);
  return version;
}
