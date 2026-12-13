/* ─────────────────────────────────────────────
 * Story image resolver
 * Maps a story's JSON image filenames (e.g. "slide-01.png",
 * "vocab-bandage.png") to real asset URLs, loaded per story
 * from src/assets/stories/<storyId>/<filename>.
 *
 * Drop a story's art into src/assets/stories/<story.id>/ and
 * it resolves automatically — no code change. Until then,
 * resolve returns null and screens show their placeholder.
 * ───────────────────────────────────────────── */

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

// Retain the local art for offline previews when a replacement CDN is unavailable.
const bundledByKey = { ...byKey };

export function resolveBundledStoryImage(storyId: string, filename: string): string | null {
  return bundledByKey[`${storyId}/${filename}`] ?? null;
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
