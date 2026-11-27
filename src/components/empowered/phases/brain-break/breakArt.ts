const modules = import.meta.glob("../../../../assets/brain-breaks/*.{webp,png,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const byName: Record<string, string> = {};
for (const [path, url] of Object.entries(modules)) {
  const filename = path.split("/").at(-1);
  if (filename) byName[filename] = url;
}

export function resolveBreakArt(name: string): string | null {
  return byName[`${name}.webp`] ?? byName[`${name}.png`] ?? byName[`${name}.jpg`] ?? null;
}

export function listColouringPages(): { name: string; src: string }[] {
  return Object.entries(byName)
    .filter(([filename]) => /^colour-.+\.(webp|png|jpg)$/.test(filename))
    .map(([filename, src]) => ({ name: filename.replace(/\.(webp|png|jpg)$/, ""), src }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
