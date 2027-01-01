/* ─────────────────────────────────────────────
 * Story image resolver
 * Maps a story's JSON image filenames (e.g. "slide-01.webp",
 * "vocab-bandage.webp") to real asset URLs, loaded per story
 * from src/assets/stories/<storyId>/<filename>.
 *
 * Drop a story's art into src/assets/stories/<story.id>/ and
 * it resolves automatically — no code change. Until then,
 * resolve returns null and screens show their placeholder.
 * ───────────────────────────────────────────── */

import type { StoryData } from "@/types/story";

const modules = import.meta.glob("../assets/stories/**/*.{png,webp,jpg,jpeg}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

// CDN pointers take precedence over older bundled artwork with the same name.
const assetPointers = import.meta.glob<{ url: string }>("../assets/stories/**/*.asset.json", {
  eager: true,
  import: "default",
});

// Key by "<storyId>/<filename>"
const byKey: Record<string, string> = {};
const MARKER = "/stories/";
for (const [path, url] of Object.entries(modules)) {
  const i = path.indexOf(MARKER);
  if (i === -1) continue;
  byKey[path.slice(i + MARKER.length)] = url;
}

for (const [path, asset] of Object.entries(assetPointers)) {
  const i = path.indexOf(MARKER);
  if (i === -1) continue;
  byKey[path.slice(i + MARKER.length).replace(/\.asset\.json$/, "")] = asset.url;
}

/** Resolve a story image URL, or null if it hasn't been added yet. */
export function resolveStoryImage(storyId: string, filename?: string | null): string | null {
  if (!filename) return null;
  return byKey[`${storyId}/${filename}`] ?? null;
}

// The portal arch and square thumbnails crop the sides of each landscape scene.
// Use the second scene for two stories where the opening crops out a character.
const covers: Record<string, { x: number; scene?: number }> = {
  "darias-carnival-ticket": { x: 16 },
  "dan-joins-the-game": { x: 14 },
  "daria-and-the-puzzle-piece": { x: 50, scene: 2 },
  "dan-and-darias-treasure-hunt": { x: 50, scene: 2 },
  "the-kite-in-the-tree": { x: 43 },
  "the-sandcastle-and-the-wave": { x: 44 },
  "dan-talks-about-recess": { x: 100 },
  "daria-asks-for-the-next-step": { x: 7 },
  "daria-asks-again": { x: 14 },
};

export function storyCoverPosition(id: string) {
  return `${covers[id]?.x ?? 50}% 39%`;
}

export function resolveStoryCover(story: Pick<StoryData, "id" | "slides">) {
  const scene = covers[story.id]?.scene ?? 1;
  const opening = story.slides[0]?.image ?? "slide-01.webp";
  if (scene === 1) return resolveStoryImage(story.id, opening);
  return (
    resolveStoryImage(story.id, story.slides[scene - 1]?.image) ??
    resolveStoryImage(story.id, opening)
  );
}
