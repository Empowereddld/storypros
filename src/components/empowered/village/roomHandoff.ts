// Only wait for pictures prepared by the screen that's still mounted.
// Direct visits and background route preloads must work independently.
const prepared = new Map<string, HTMLImageElement[]>();

export function prepareHandoff(path: string, ...pictures: HTMLImageElement[]) {
  prepared.set(path, pictures);
  return () => {
    if (prepared.get(path) === pictures) prepared.delete(path);
  };
}

export function waitForHandoff({
  preload,
  location,
  abortController,
}: {
  preload: boolean;
  location: { pathname: string };
  abortController: AbortController;
}) {
  if (preload || abortController.signal.aborted) return;
  const pictures = prepared.get(location.pathname)?.filter((image) => !image.complete);
  if (!pictures?.length) return;
  return new Promise<void>((resolve) => {
    // If an image stalls, let the destination handle its own fallback.
    const limit = window.setTimeout(done, 1800);
    function done() {
      window.clearTimeout(limit);
      abortController.signal.removeEventListener("abort", done);
      resolve();
    }
    abortController.signal.addEventListener("abort", done, { once: true });
    void Promise.allSettled(pictures.map((image) => image.decode?.())).then(done);
  });
}
