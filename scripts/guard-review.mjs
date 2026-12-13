// Compare text nodes, narration inputs and programmatic names against the reviewed revision.
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const base = process.argv[2] || "56f2bcb5c26115c350c56f5726746acfd776cf9e";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 8000000 }).trimEnd();
const fixed = [
  "content",
  "src/assets",
  "src/config/features.ts",
  "src/services/scoring.ts",
  "src/services/coins.ts",
  "src/services/coinEconomy.ts",
  "src/services/progress.ts",
  "src/services/storySequence.ts",
  "src/services/checkpoint.ts",
  "src/contexts",
  "supabase",
  "drizzle",
  "package.json",
  "bun.lock",
  "bun.lockb",
  "package-lock.json",
];
assert.equal(git("diff", "--name-only", base, "--", ...fixed), "");
const assets = JSON.parse(readFileSync("docs/artwork/approved-batches-2026-11-29.json")).assets;
for (const a of assets)
  assert.equal(createHash("sha256").update(readFileSync(a.path)).digest("hex"), a.sha256, a.path);
const stories = readdirSync("content")
  .filter((s) => s.startsWith("story-"))
  .map((s) => JSON.parse(readFileSync("content/" + s)));
console.log({
  stories: stories.length,
  ...Object.fromEntries(
    [
      "slides",
      "comprehension_questions",
      "sequencing_frames",
      "vocabulary_words",
      "sentence_frames",
      "phonological_items",
    ].map((key) => [key, stories.flatMap((s) => s[key]).length]),
  ),
  quizzes: stories.flatMap((s) => s.vocabulary_words.flatMap((v) => v.quiz_questions)).length,
  audio: readdirSync("src/assets/audio").filter((x) => x.endsWith(".mp3")).length,
  verified: assets.length,
});
function collect(name, source) {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
  const out = [];
  function scan(n) {
    if (ts.isJsxText(n)) out.push(n.text.replace(/\s+/g, " ").trim());
    else if (
      ts.isJsxAttribute(n) &&
      /^(aria-label|ariaLabel|alt|placeholder|title|label|description|text|content)$/.test(
        n.name.text,
      )
    )
      out.push(n.initializer?.getText(file));
    else if (
      ts.isCallExpression(n) &&
      /^(speak|toggle|playWithTrack|speakText)$/.test(n.expression.getText(file))
    )
      out.push(n.arguments[0]?.getText(file));
    else if (
      (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) &&
      /[A-Za-z][ ,.!?]/.test(n.getText(file)) &&
      !/(className|style|data-)/.test(n.parent.getText(file).slice(0, 18)) &&
      !/\b(bg-|text-|flex|grid|inline|px-|gap-|relative|absolute|rounded-|var\(|\.[a-z]+-|translate|:|[0-9]px)/.test(
        n.getText(file),
      )
    )
      out.push(n.getText(file));
    ts.forEachChild(n, scan);
  }
  scan(file);
  return out.filter(Boolean).sort();
}
let changes = 0,
  total = 0;
for (const f of git("ls-tree", "-r", "--name-only", base, "src")
  .split("\n")
  .filter((s) => /\.tsx?$/.test(s))) {
  const old = collect(f, git("show", base + ":" + f));
  const current = collect(f, readFileSync(f, "utf8"));
  total += old.length;
  const removed = old.filter((v) => !current.includes(v));
  const added = current.filter((v) => !old.includes(v));
  if (removed.length || added.length) {
    changes++;
    console.log(f, { removed, added });
  }
}
console.log({ total, filesToInspect: changes });
