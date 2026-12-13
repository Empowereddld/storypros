import { useLayoutEffect, useReducer } from "react";

// Progress, ownership and access arrive independently. Re-read the existing
// caches when any finish. This hook never changes the selected child or writes.
const events = [
  "storypros:progress-updated",
  "storypros:subscriptions-updated",
  "storypros:collectibles-updated",
];

export function useFamilyRefresh() {
  const [, refresh] = useReducer((revision: number) => revision + 1, 0);
  useLayoutEffect(() => {
    const update = () => refresh();
    for (const event of events) window.addEventListener(event, update);
    update();
    return () => {
      for (const event of events) window.removeEventListener(event, update);
    };
  }, []);
}
