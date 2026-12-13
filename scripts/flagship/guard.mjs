// Compare authored text separately from visual wrappers and Tailwind utilities.
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = process.argv[2] || "56f2bcb5c26115c350c56f5726746acfd776cf9e";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
function inventory(file, source) {
  const doc = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const values = [];
  const add = (x) => {
    if (x.trim() && !/^(opacity|transform) [0-9]+ms /.test(x))
      values.push(x.replace(/\s+/g, " ").trim());
  };
  function visit(n) {
    if (ts.isJsxText(n)) add(n.text);
    if (
      ts.isJsxAttribute(n) &&
      /^(alt|aria-label|title|placeholder|aria-description)$/.test(n.name.getText(doc))
    )
      add(n.getText(doc));
    if (
      ts.isCallExpression(n) &&
      /(speak|narrate|toast)(\.(success|error))?$/.test(n.expression.getText(doc))
    )
      add(n.arguments[0]?.getText(doc) || "");
    if (
      ts.isStringLiteralLike(n) &&
      !n.parent.getText(doc).startsWith("cn(") &&
      /[a-zA-Z]+ [a-zA-Z]+/.test(n.text) &&
      !ts.isJsxAttribute(n.parent) &&
      !n.parent.getText(doc).startsWith("className")
    )
      add(n.text);
    ts.forEachChild(n, visit);
  }
  visit(doc);
  return values.sort();
}
// Exact changes reviewed against the redesign. Decorative images now use StoryArt,
// BreakFilm shares its two names across the poster and video, landing alt text
// comes from the same row, and the account links reuse approved app strings.
// The scanner also sees one selector and a changed Tailwind class.
const expectedChanges = [
  ["src/components/empowered/AdventureMapScreen.tsx", 'alt=""', -1],
  ["src/components/empowered/CoinRewards.tsx", "Coins:", 1],
  ["src/components/empowered/ForgotPasswordScreen.tsx", 'aria-label="Email"', 1],
  ["src/components/empowered/HomeDashboardScreen.tsx", 'alt=""', 1],
  ["src/components/empowered/HomeDashboardScreen.tsx", ".scene-picture img", 1],
  ["src/components/empowered/LandingPage.tsx", "alt={PATHWAY_IMAGES[i]?.alt}", -1],
  ["src/components/empowered/LandingPage.tsx", "alt={art.alt}", 1],
  ["src/components/empowered/ParentDashboardScreen.tsx", "Not completed yet", 2],
  ["src/components/empowered/ProfileSelectionScreen.tsx", 'alt=""', -1],
  ["src/components/empowered/SettingsScreen.tsx", "Forgot your password?", 1],
  ["src/components/empowered/SettingsScreen.tsx", "Questions:", 1],
  ["src/components/empowered/SettingsScreen.tsx", "Who's Reading Today?", 1],
  ["src/components/empowered/StoryProsBrand.tsx", "aria-label={id ? undefined : placeholder}", 1],
  [
    "src/components/empowered/phases/SentenceBuilderPhase.tsx",
    "border-primary bg-primary/5 -translate-y-0.5",
    -1,
  ],
  ["src/components/empowered/phases/SentenceBuilderPhase.tsx", "border-primary bg-primary/5", 1],
  ["src/components/empowered/phases/StorySlidesPhase.tsx", 'alt=""', -2],
  [
    "src/components/empowered/phases/brain-break/activities/DanceParty.tsx",
    'aria-label="Daria dancing"',
    -1,
  ],
  [
    "src/components/empowered/phases/brain-break/activities/MovementBreak.tsx",
    'alt={`Ming showing ${move.label.replace(" with Ming", "")}`}',
    -1,
  ],
  [
    "src/components/empowered/phases/brain-break/activities/MovementBreak.tsx",
    'aria-label={`Ming showing ${move.label.replace(" with Ming", "")}`}',
    -1,
  ],
  ["src/components/empowered/phases/brain-break/activities/MovementBreak.tsx", "with Ming", -1],
  ["src/routes/reset-password.tsx", 'aria-label="New password"', 1],
];
const checkShared = (file, fragments) => {
  const src = readFileSync("src/components/empowered/" + file + ".tsx", "utf8");
  for (const fragment of fragments)
    if (!src.includes(fragment)) throw Error(file + " lost " + fragment);
};
checkShared("StoryArt", ['alt=""']);
checkShared("phases/brain-break/BreakFilm", ["alt={label}", "aria-label={label}"]);
checkShared("phases/brain-break/activities/DanceParty", ['label="Daria dancing"']);
checkShared("phases/brain-break/activities/MovementBreak", [
  'label={`Ming showing ${move.label.replace(" with Ming", "")}`}',
]);
let errors = 0,
  total = 0;
for (const f of git("ls-tree", "-r", "--name-only", base, "src")
  .trim()
  .split("\n")
  .filter((f) => /\.tsx?$/.test(f))) {
  const current = readFileSync(f, "utf8");
  const original = git("show", base + ":" + f);
  const a = inventory(f, original);
  total += a.length;
  if (original === current) continue;
  const b = inventory(f, current);
  // Apply only the reviewed count changes. Missing or extra occurrences still fail.
  for (const [path, token, delta] of expectedChanges) {
    if (f !== path) continue;
    for (let i = 0; i < Math.abs(delta); i++) (delta > 0 ? a : b).push(token);
  }
  if (JSON.stringify(a.sort()) !== JSON.stringify(b.sort())) {
    console.error("Unexpected copy or label difference", f);
    errors++;
  }
}
git(
  "diff",
  "--exit-code",
  base,
  "--",
  "content",
  "src/assets",
  "src/data",
  "src/config",
  "src/integrations",
  "supabase",
  "src/services/storySequence.ts",
  "src/services/coins.ts",
  "src/services/subscription.ts",
  "src/services/progress.ts",
  "src/contexts/AuthContext.tsx",
);
console.log({ total, errors });
if (errors) process.exitCode = 1;
