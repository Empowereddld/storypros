/** From the repository root after the standard build:
 * node scripts/private-review/build.mjs /absolute/output.html
 * Optional second argument: folder with before/, after/ and motion/ captures.
 * No network, server functions, environment files or hosted accounts.
 */
import { build } from "vite";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { resolve, basename, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const target = process.argv[2];
if (!target || !target.endsWith(".html") || existsSync(target))
  throw Error("Choose a new .html output path.");
const assets = resolve(".output/public/assets");
const built = readdirSync(assets);
// The private Village has a route-specific stylesheet in the production build.
const styles = ["styles-", "showcase-"].map((prefix) => {
  const name = built.find((s) => s.startsWith(prefix) && s.endsWith(".css"));
  if (!name) throw Error("Run the standard application build first. Missing " + prefix);
  return readFileSync(resolve(assets, name), "utf8");
});
const css = styles
  .join("\n")
  .replace(
    /url\(\/assets\/([^)]+)\)/g,
    (_, name) =>
      'url("data:' +
      mime(name) +
      ";base64," +
      readFileSync(resolve(assets, name)).toString("base64") +
      '")',
  );
const { output } = await build({
  configFile: false,
  mode: "private-review",
  envDir: false,
  define: { "import.meta.env.VITE_PRIVATE_VILLAGE": '"enabled"' },
  publicDir: false,
  logLevel: "warn",
  resolve: {
    alias: [
      {
        find: /^@\/(integrations\/(supabase\/client|lovable)|lib\/privileged\.functions)$/,
        replacement: resolve(here, "local.js"),
      },
      { find: /^\.\/DevPhaseNav$/, replacement: resolve(here, "stepper.jsx") },
      { find: "@", replacement: resolve("src") },
    ],
  },
  esbuild: { jsx: "automatic" },
  plugins: [
    {
      name: "local-media",
      enforce: "pre",
      load(id) {
        if (id.endsWith("/styles.css?url")) return "export default ''";
        if (id.endsWith("/demoSeed.ts")) return "export function seedDemoAccount() {}";
        if (id.endsWith(".asset.json")) {
          // The hosted override is unavailable offline. Use the exact local
          // counterpart when it exists, or the component's ordinary fallback.
          const local = id.slice(0, -".asset.json".length);
          const url = local.endsWith(".mp4") ? "" : "data:,";
          return JSON.stringify({ url });
        }
        if (/\.server\.[jt]s$/.test(id)) throw Error("Server import in private client");
      },
      transform(code, id) {
        if (id.endsWith("/services/storyImages.ts")) {
          // Local review has no CDN. Keep the original resolver and use the
          // same set of bundled alternatives as a failed CDN request.
          return code.replace("Object.entries(assetPointers)", "Object.entries({})");
        }
      },
    },
  ],
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    modulePreload: false,
    target: "es2022",
    rollupOptions: {
      input: resolve(here, "client.jsx"),
      output: { format: "iife", inlineDynamicImports: true },
    },
  },
});
const chunk = output.find((x) => x.type === "chunk");
const unused = new Set(output.filter((x) => x.type === "asset").map((x) => x.fileName));
const media = [];
const ids = new Map();
function mime(file) {
  const type = {
    ".mp3": "audio/mpeg",
    ".webp": "image/webp",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".woff2": "font/woff2",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
  }[extname(file)];
  if (!type) throw Error("Unsupported " + file);
  return type;
}
function embed(file, data) {
  const hash = createHash("sha256").update(data).digest("hex");
  if (!ids.has(hash)) {
    const i = media.length;
    ids.set(hash, i);
    media.push(
      '<script type="application/octet-stream" id="media' +
        i +
        '" data-type="' +
        mime(file) +
        '">' +
        Buffer.from(data).toString("base64") +
        "</script>",
    );
  }
  return ids.get(hash);
}
const files = new Map(output.filter((x) => x.type === "asset").map((x) => [x.fileName, x.source]));
let code = chunk.code.replace(/"\/(assets\/[^"]+)"/g, (_, file) => {
  if (!files.has(file)) throw Error("Missing file " + file);
  unused.delete(file);
  return "parent.review.media(" + embed(file, files.get(file)) + ")";
});
if (/https?:\/\/[^ ]{1,90}\.supabase\.co|VITE_SUPABASE|client\.server|service_role/.test(code))
  throw Error("Unexpected server reference");
if (/["']\/assets\//.test(code)) throw Error("Unresolved media");
const meta = {};
const stories = readdirSync("content")
  .sort()
  .filter((x) => /^story-.*\.json$/.test(x))
  .map((name) => {
    const { id, title } = JSON.parse(readFileSync(resolve("content", name), "utf8"));
    return { id, title };
  });
const phases = [
  ...readFileSync("src/services/storySequence.ts", "utf8")
    .split("= [")[1]
    .split("];")[0]
    .matchAll(/"([a-z0-9-]+)"/g),
].map((m) => m[1]);
if (phases.length !== 20 || stories.length !== 11)
  throw Error("Verify changes to the story catalogue.");
if (process.argv[3]) {
  for (const dir of ["before", "after", "motion"]) {
    const folder = resolve(process.argv[3], dir);
    for (const name of readdirSync(folder).filter((s) => /\.(jpg|mp4|webm)$/.test(s))) {
      meta[dir + "/" + basename(name, extname(name))] = embed(
        name,
        readFileSync(resolve(folder, name)),
      );
    }
  }
}
const preview = readFileSync(resolve(here, "viewer.html"), "utf8")
  .replace("/*APP_DATA*/", () =>
    JSON.stringify({ stories, phases, meta }).replaceAll("<", "\\u003c"),
  )
  .replace("/*APP_STYLE*/", () => css)
  .replace("/*APP_CODE*/", () => code.replace(/<\/script/gi, "<\\/script"))
  .replace("<!--ASSETS-->", () => media.join("\n"))
  .replace("/*FONT*/", () => readFileSync("src/edition/lexend.woff2").toString("base64"))
  .replace(
    "<!--LICENSE-->",
    () => "<!--" + readFileSync("src/edition/Lexend-OFL.txt", "utf8").replaceAll("--", "—") + "-->",
  );
writeFileSync(target, preview, { flag: "wx" });
console.log({
  stories: stories.length,
  phases: phases.length,
  embedded: media.length,
  captures: Object.keys(meta).length,
  bytes: Buffer.byteLength(preview),
  unused: unused.size,
});
