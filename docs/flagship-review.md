# Story Pros combined review

**13 December 2026 · Review only · No production release**

Use `design/storypros-combined-review` for integration. It contains the reader redesign at `56f2bcb5c26115c350c56f5726746acfd776cf9e` and the four Village commits through `664abe80b2ee551d1d6b02de318a4622739338d5`. The inspected main tip was `ae48bfb3f32fb3874e1636cde98a61d61404e304`, already in the history. No existing remote branch is a delivery target.

## Provenance and recovery

The earlier session's local branch `design/storypros-flagship-v2` and reported tip `c572823196380b80615baab8c75c7dd954f99752` were absent from the checkout and remote. The owner supplied the build plan and a working compiled private HTML viewer. We recovered the visual rules, park art and layout intent from those materials and applied them to the available TypeScript source. We retained the reader and Village histories. This is an independent port. It cannot certify equivalence to the 13 missing source commits.

To recover them in the **old** Story Pros clone, run `git worktree list`, `git branch -avv` and `git show -s c572823196380b80615baab8c75c7dd954f99752`. The plan specifies no local folder. If present under the reported name, export just its changes relative to the known base.

```sh
git bundle create StoryPros-recovery.bundle refs/heads/design/storypros-flagship-v2 ^56f2bcb5c26115c350c56f5726746acfd776cf9e
git bundle verify StoryPros-recovery.bundle
```

A bundle omits uncommitted changes. Check `git status --short` and keep any local files safe. If the branch is missing but the SHA resolves, point a new local recovery ref at that SHA and bundle that ref. A session running on a remote machine may have kept its checkout there.

Inspect recovered work in a **separate worktree**. Verify the bundle and import to a unique unused ref. Compare against the common base, examine the original QA scripts and audit each unique change. Port missing fixes in review commits and rerun the comparisons. Avoid a wholesale overwrite, especially for the router, story engine, narration, map, feedback, styles and offline harness. If the recovered history diverges, review each side of the divergence before selecting individual changes. Do not push to main or the original redesign.

## Implementation record

The following commit identifiers refer to the integration history on GitHub. Use `git show --stat <id>` for the exact file inventory.

| Phases | Commit | Work and verification |
| --- | --- | --- |
| 0 | 3261e7f7 | Frozen install, clean redesign build, baseline five tests, offline route harness and text guard. Baseline lint recorded 2,353 findings. |
| 1, 8 | 8dffedf8 | Local Lexend, palette, book, activity and family CSS. Public and account layouts. Reviewed synthetic states on phone and desktop. |
| 2, 3, 8 | 5a5e4067 | Home, shelf, keyboard-accessible illustrated route, active profile and cache hydration, dashboard and native dialogs. Checked stale totals and the map against the synthetic family. |
| 2, 4–7, 9 | 64d26727 | Page-aware progress, question and activity hierarchy, native modal feedback, optional video fallbacks, short receipts, deferred narration lookup and cancellation. |
| 6–8 | 4d5edf42 | Review portals use all 20 stages in a demo. Separate stars, opt-in showcase, release late microphone permissions and tracks. |
| 9, 10 | 3efe641f, cb283bf4 | Restored desktop answer widths, narrow sequencing grid and short-screen quiz fit. Repeated targeted checks at 13 sizes. |
| 10 | 09b45314 | Portable QA, recording and export scripts. Tested application tree before documentation and the additional resume regression script was 924822049826295e199415d2539f2bd65d846598. |

The pale wave is `src/art/flagship/park-53ee77.svg`. It fills the bottom of the background only. The illustrated map `park-9c06ee.svg` uses a 900 by 660 viewBox with no crop. Both are static decorations recovered from the supplied review, excluded from the reading order. Keep them in review until Empowered confirms provenance. The bundled Lexend file uses the existing font license. Character and story assets remain unchanged. The actual resolver still gives hosted overrides precedence. Offline review substitutes bundled images, preview illustrations and local movement poses where hosted media is missing.

## How to run

Use the repo root, Node 24, Bun, Python with Playwright, three installed browser engines and FFmpeg. The standalone harness uses a temporary loopback origin. Only synthetic profiles belong in it. An optional QA_CHROMIUM environment variable selects an existing Chromium executable.

```sh
bun install --frozen-lockfile
npx tsc --noEmit
bun test
node scripts/flagship/guard.mjs
npm run build
node scripts/flagship/build.mjs
python scripts/flagship/screens.py dist/flagship dist/frames matrix
python scripts/flagship/matrix.py dist/flagship chromium dist/actual.json
python scripts/flagship/matrix.py dist/flagship firefox dist/firefox.json dan-joins-the-game
python scripts/flagship/matrix.py dist/flagship webkit dist/webkit.json dan-joins-the-game
python scripts/flagship/interactions.py dist/flagship
python scripts/flagship/resume.py dist/flagship
python scripts/flagship/journey.py dist/flagship dist/films
```

For the baseline use a detached worktree at the exact reader SHA with dependencies installed. From this branch run `node scripts/flagship/build.mjs ../baseline dist/baseline`, run the same matrix with that folder and compare normalized results. Run `python scripts/flagship/bench.py dist/baseline dist/flagship` for the five-load checks. The local HTTP harness does not supply the hosted marketing artwork. For a private export supply the original trusted viewer, generated frames and MP4 versions of both recorded journeys. The packer verifies its template digest, injects a new app and styles, refreshes the after frames, reuses the original before frames and embeds local media. Keep all exports and generated recordings outside Git.

```sh
for film in full reduced; do
  ffmpeg -i "dist/films/$film.webm" -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart "dist/films/$film.mp4"
done
python scripts/flagship/pack.py ../Story-Pros.html dist/flagship dist/frames dist/films ../Story-Pros-Combined.html
```

## Evidence and limits

- The final production build, TypeScript, 21 Bun tests and changed-file lint passed. Vite still warns about the existing server-function validator API and bundle size. The AST check compares 1,841 entries and accounts for new duplicate accessible equivalents. The story and audio trees match the pinned hashes. No changes to the auth provider, protected data, scoring, billing, database or subscription services. This check cannot certify every runtime or spoken string.
- Chromium ran every story twice, with a corrected answer and end-to-end phase progression. Stored results, next title, badge/award records and balances matched the equivalent baseline after excluding variable times. Nine demo runs ended at 181 coins and two at 183. Replays added completion history and no duplicate coins. Firefox and WebKit each ran Dan Joins the Game twice on the integrated candidate. The expanded Chromium pass includes the final answer-width fix.
- All 220 direct activity entries rendered on the local review build. Inspected contact sheets and key frames across narrow phone, landscape, tablet and desktop. The three problem layouts passed all 13 targeted sizes from 320 × 568 through 1920 × 1080 after correction. The direct activity jumps use isolated sample progress and are separate from full journeys.
- All six signed-out games started, finished early and returned. Keyboard page turn, rotation, exit, resume, start over, checkpoint boundary, wrong submission and successful reveal were exercised. Synthetic recorder playback, delete, mic denial and delayed permission cleanup passed. A locked Village door stayed closed and an open door led to a full lesson. Two passes gave a separate Village balance of 150 both times, starting at 100. Learning coins reached 181 both times. Village door states are independent samples. They can differ from the seeded learning history.
- The private HTML passed navigation, 24 pairs, both video decodes and a Village-to-reader round trip with zero observed external requests. Local review runs with mock service boundaries and an in-memory profile. Loading a direct completion shortcut can show zero earned coins. Screen recordings are silent. The private file includes the full media set and can be heavy on a phone.
- Five-run medians for the local production-mode review harness in Chromium showed cold Home LCP of 760 ms baseline and 880 ms combined, warm 420 and 564 ms. Playground was 444 and 552 ms cold, 248 and 272 ms warm. Candidate median CLS was at most 0.007. No MP3 fetched at entry. Some main-thread tasks exceeded 50 ms. The app build's largest index JS gzip increased from 211.19 to 211.45 kB. The main CSS grew from roughly 36 to 48 kB gzip. This is synthetic lab evidence. Test the actual hosted build before inferring product performance.

## Decision and outstanding work

**8.2/10 weighted design and engineering review. Keep private.** Clarity and accessibility 8.3 at 25%, visual craft 8.6 at 20%, responsive composition 8.4 at 15%, motion 8.0 at 15%, continuity 8.2 at 15% and performance 7.1 at 10%. This is a design judgment. Learning outcomes and clinical suitability require real evaluation.

1. Recover and reconcile the unpushed source. Recheck fresh main and reader tips. Have the owners verify all text and accessible equivalents, including the legacy omission of a false property on some incorrect attempts.
2. Verify production CDN images and movies, auth recovery, child switching, delayed and failed cloud hydration, cross-device expectations, beta access, records, privacy and existing subscription boundaries in a controlled staging environment with synthetic families. Never purchase or send feedback in a test.
3. Decide whether Village ships. The private gate, independent door model and sample wallet cannot serve as live account entitlements. Define per-child ownership, first-completion awards, replay idempotency and recovery with the owner. Keep the production gate closed until implemented and verified.
4. Test iPhone and iPad Safari, Android Chrome, split-screen, Bluetooth and hardware keyboards, screen readers, 200% zoom, contrast, interruptions, audio speed, silent mode, blocked autoplay, recorder cleanup and orientation under device constraints. Measure INP, 60 Hz frame pacing, media decode and memory on representative hardware. Profile the extra CSS and offline media cost. No physical-device or clinical sign-off was obtained.
5. Have families and a speech-language pathologist evaluate independent use, cognitive load and distraction. Confirm art permissions and available timing data before any word-level synchronization. Review current backups, dependencies, build settings, failure alerts and rollback ownership before a separately authorized cutover. To back out of this experiment leave deployment on its current branch. Revert individual commits only in a separate review branch. No production migration or publication was performed.

## Final verification addendum

Commit 15e8089d adds the reload test and technical notes. The last source cleanup renames a callback binding in the legacy showcase reader so lint can distinguish it from a React hook and makes unchanged loop values constant. It makes no visible or scoring changes. Lint across all 78 changed JavaScript and TypeScript files relative to the original redesign returned zero errors and four warnings in Village (effect dependencies and fast refresh). The repository-wide check still has inherited formatting debt outside the changed set. Avoid sweeping unrelated files into this branch.

The recorded walkthroughs and packaged review were captured on the release candidate before the final callback, dependency and lint cleanup. The interactive archive uses the same lesson and portal flows. It is a private demo bundle, not a deployed build. For exact branch and tree IDs run the commands below in a checkout of the published experimental ref.

```sh
git log -1 --format="%H %T"
git log --oneline 56f2bcb5c26115c350c56f5726746acfd776cf9e..HEAD
git diff --exit-code 56f2bcb5c26115c350c56f5726746acfd776cf9e HEAD -- content src/assets src/config src/data src/integrations src/contexts supabase
```
