// Compare authored text separately from visual wrappers and Tailwind utilities.
import ts from "typescript";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const base = process.argv[2] || "56f2bcb5c26115c350c56f5726746acfd776cf9e";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
function inventory(file, source) {
  const doc = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const values = [];
  // Additional equivalent names are allowed only on these explicit controls.
  const equivalents = new Map([
    ["src/components/empowered/AdventureMapScreen.tsx", "aria-label={stop.title}"],
    ["src/components/empowered/HomeDashboardScreen.tsx", 'alt=""'],
    [
      "src/components/empowered/phases/brain-break/activities/DanceParty.tsx",
      'alt="Daria dancing"',
    ],
  ]);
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
  if (equivalents.has(file) && source !== git("show", base + ":" + file)) {
    const idx = values.indexOf(equivalents.get(file));
    if (idx >= 0) values.splice(idx, 1);
  }
  return values.sort();
}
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
  const missing = (a, b) =>
    a.filter(
      (v, i) =>
        a.indexOf(v) === i && b.filter((x) => x === v).length < a.filter((x) => x === v).length,
    );
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.error(f, missing(a, b), missing(b, a));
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
