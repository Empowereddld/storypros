# Story Pros private review

The original design is at `56f2bcb5c26115c350c56f5726746acfd776cf9e`. Continue on `design/storypros-flagship-v2` only. Read AGENTS.md and the owner's Story Pros 10/10 Build Plan. The separate website, production, main and the starting branch are out of scope. Use synthetic profiles throughout. Keep the private viewer and recordings outside the deployed application.

## What to open

Open the downloaded Story-Pros-Review.html in desktop Chrome. Start Story follows Ava's ordinary journey. The story selector opens a title. Jump to activity makes a separate practice copy. Screens → Home returns to the main sample. Reloading resets the demo. Compare contains eight screen pairs at 390 × 844, 820 × 1180 and 1280 × 800. Motion contains two silent, continuous runs with normal and reduced motion. Each shows page resume, rotation and an incorrect answer followed by recovery. Narration is available in the interactive reader.

The review harness uses the actual client routes and components with in-memory sessions and bundled media. It substitutes local data for accounts, billing and server calls. Hosted media use local counterparts or the ordinary pose fallback. It cannot validate a real login or a transaction. Keep test inputs fictional.

## Verification checkpoint

The tested application code ends at 22faa3a. The final handoff adds documentation and repeatable checks only. Commit 8e1071b adds the offline harness. Inspect the phase history with the commands below.

| Scope | Observed result |
| --- | --- |
| Automated build | TypeScript, production build, 5 checkpoint tests and 21 assertions passed. The content check counted 11 Level 1 stories, 66 slides, 66 questions, 66 ordering frames, 33 vocabulary targets, 178 vocabulary quiz items, 33 sentence frames, 22 sound items and 655 clips. |
| Chromium 158, 1180 × 820 | Passed all 11 stories through all 20 stages with normal navigation and a separate replay each. First story used a fresh child. Others used a seeded demo. No extra replay coins. |
| Baseline comparison | 22 paired runs matched on persisted outcomes, attempts, completions, badges, ledger, next story, coin events, observed narration inputs and captured accessible names. Visible phase text matched after accounting for the corrected initial balance and temporary reward notices. This checks sampled states, not every possible string. |
| Other engines | WebKit 26.5 passed Dan Joins the Game at 820 × 1180. Firefox 153 passed Daria Asks Again at 1024 × 768. Both traversed 20 stages. |
| Interaction checks | 13 sample sizes from 320 × 568 to 1920 × 1080. Tested keyboard, rotation, retry, page and question resume, reduced motion, enlarged type, late artwork, missing media, offline reader, rapid taps, optional synthetic recording and denial, cancellation, six playground games and both breaks. |
| Family checks | Synthetic free family and sibling, demo, placement, locked route, beta cancel and local unlock, delayed book availability, shop focus and double purchase protection. Active child and account isolation are critical gates. |
| Offline file | Chromium opened the final export with networking off. Verified 22 screen entries, 11 × 20 stage jumps, 24 visual pairs, two video playbacks, an independent resume and no external requests or uncaught exceptions in that run. |
| Lint | Still fails. Baseline 2,338 formatting errors and 15 warnings. Review build 1,710 formatting errors and 13 warnings. No file gained errors. Avoid unrelated mass reformatting. |

## Performance

Five local Chromium loads per condition, 1280 × 720 with a 1.15 second observation window. Median largest contentful paint in milliseconds. These are loopback samples. They do not predict real device speeds.

| Route | Cold before → after | Warm before → after | Cold layout shift | Compressed JS bytes | Fetched media bytes |
| --- | --- | --- | --- | --- | --- |
| / | 724 → 328 | 612 → 192 | 0.007 → 0.001 | 230055 → 232045 | 338038 → 394741 |
| /demo | 500 → 148 | 452 → 108 | 0 → 0 | 216147 → 217163 | 242468 → 169462 |

Compressed CSS rose from 36,594 to 45,780 bytes. Review landing media and shared styles on a constrained device. The longest observed cold task went from 116 ms to 72 ms on the public entry. The demo recorded a 115 ms task compared with 50 ms in the original run. Check responsiveness on a slower physical device before release. Local cold image decode checks took a median of 4 ms for the landing page and 1 ms for the demo. They only measure images already marked complete.

## Reproduce in an isolated checkout

Use Node 24, Bun and Python Playwright with browser dependencies. Use synthetic local configuration in a checkout without production secrets. The loopback preview listens on port 4170. Run the second block from another shell in the same checkout.

```bash
git log --reverse --oneline 56f2bcb..HEAD
git diff --check 56f2bcb HEAD
export SUPABASE_URL=http://127.0.0.1:58999 VITE_SUPABASE_URL=http://127.0.0.1:58999
export SUPABASE_PROJECT_ID=local VITE_SUPABASE_PROJECT_ID=local
export SUPABASE_PUBLISHABLE_KEY=synthetic VITE_SUPABASE_PUBLISHABLE_KEY=synthetic WRANGLER_SEND_METRICS=false
bun install --frozen-lockfile
node_modules/.bin/tsc --noEmit
bun test tests/checkpoint.test.ts
node scripts/guard-review.mjs
npm run build
node scripts/local-preview.mjs
```

```bash
export RUN_DIR="$(mktemp -d)"
python3 tests/journey.py --replay
python3 tests/compact.py
python3 tests/repeat_entry.py
python3 tests/shop.py
python3 tests/continuity.py
python3 tests/surfaces.py --perf
```

To build an interactive file alone run `node scripts/private-review/build.mjs /tmp/Story-Pros-Review.html` with a new output filename. To include Compare and Motion, pass a second argument pointing to a capture directory with before/ and after/ from tests/visual_review.py against the two local builds and motion/full.mp4 and motion/reduced.mp4 from the two sample runs. Run `python3 tests/private_review.py /tmp/Story-Pros-Review.html --all` on a complete export.

## Remaining review

Owner sign-off is pending. The weighted design assessment follows below. Check physical iPhone and iPad Safari, Android Chrome, screen readers, keyboard navigation, audio interruptions, microphone denial, local deletion and performance on real devices. The browser matrix only samples those behaviours. Validate hosted art, break clips and song availability in an authorized private environment. No approved word timing tracks or rigged character artwork were supplied. Keep the existing sentence emphasis and approved stills unless new assets are approved.

Retain the original branch. For rollback, start a separate branch at the experimental tip, revert only the affected commit, then repeat the relevant checks. Do not reset, force push, merge, deploy or touch real records.


## Final checks on December 13, 2026

The primary acceptance run used Chromium 158 at 1180 × 820. Each story used a fresh test context. The first started at zero and the other ten at 55 coins with two existing sample completions. The script listened independently, corrected the first response, finished and replayed after a reload. Replays preserved the ending balance. These are synthetic engineering results, not evidence of a learning outcome.

| Story | Quiz prompts | Attempts on first run | Coins earned | Balance after replay | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| Dan and the Paper Cut | 16 | 29 | 126 | 126 | Pass |
| Daria's Carnival Ticket | 16 | 29 | 126 | 181 | Pass |
| Dan Joins the Game | 16 | 29 | 126 | 181 | Pass |
| Daria and the Puzzle Piece | 16 | 29 | 126 | 181 | Pass |
| Dan and Daria's Treasure Hunt | 16 | 29 | 126 | 181 | Pass |
| The Kite in the Tree | 16 | 29 | 126 | 181 | Pass |
| The Sandcastle and the Wave | 16 | 29 | 126 | 181 | Pass |
| Dan Talks About Recess | 17 | 30 | 128 | 183 | Pass |
| Daria Asks for the Next Step | 17 | 30 | 128 | 183 | Pass |
| Dan's Lunchroom Moment | 16 | 29 | 126 | 181 | Pass |
| Daria Asks Again | 16 | 29 | 126 | 181 | Pass |

- Run `python3 tests/compare_runs.py BEFORE AFTER` against separate directories from the two replay suites. All 22 outcomes and 440 phase snapshots matched with two documented presentation differences. The opening balance was restored promptly in 20 entries. 209 sampled phases included temporary reward notices. Each displayed total and increment matched a progression of real award events.
- All 178 vocabulary items were measured at 320 × 568 and 667 × 375 on entry and after two animation frames. The scanner checked text overflow, picture and audio separation, available width, prompt position and primary action size. All 11 compact runs returned the same saved outcomes. The story headings and profile images were visually checked separately.
- The wider sample exercised 320 × 568, 360 × 740, 390 × 844, 430 × 932, 667 × 375, 844 × 390, 768 × 1024, 820 × 1180, 1024 × 768, 1180 × 820, 1280 × 720, 1440 × 900 and 1920 × 1080. The 390-wide sample used Paper Cut. The others used Dan Joins the Game. Normal and reduced motion were captured separately at 1024 × 768.
- After a warm-up, 12 repeated client-side entries with mouse clicks and narration left no playing audio or outstanding object URLs on exit. Chromium reported 655 DOM nodes and 254 event listeners after cycles 3, 6, 9 and 12 with forced collection. Earlier selector instrumentation retained references. A second in-document click test independently returned stable counts after warm-up.
- The accessibility review included 74 automated axe-core 4.14.1 checks across family and entry screens, activity steps and feedback. No remaining automated contrast findings in those samples. The visible-label check still flagged the six game durations, three numbered map stops and six empty order positions. Chromium's accessibility tree exposes the correct original names with separate time or position descriptions. Check real voice control with VoiceOver, TalkBack and a hardware keyboard. Automated checks cannot certify accessibility. Inline legal links and checkbox glyphs can be below 44 pixels. The latter sit in larger labelled rows.
- The signed-out development smoke test passed all six games. Vite still reports existing server function deprecation warnings. Whole-project lint remains red. All 1,710 remaining formatting errors were outside changed files. There are 13 Fast Refresh warnings across the project, including an existing one in ListenButton.tsx.
- The source guard checked 138 approved hashes. No differences in story data, original artwork, recorded clips, feature flags, profile context, database code, package files or locks. The service changes are a deferred recording lookup with interruptible playback in tts.ts and local fallbacks after failed hosted art in storyImages.ts. Both maintain the original lookup priorities. The 11 flagged text-extraction differences include asset references, layout details, identifiers, existing phrases reused in previously empty states and accessible fallbacks. No editorial rewrites were introduced. Hidden routes, real cloud accounts and every possible error branch were not independently exercised.

## Weighted design assessment

| Area | Weight | Score | Evidence and limits |
| --- | ---: | ---: | --- |
| Learning clarity and accessibility | 25% | 9.0 | Stable illustrations, separate listen and select actions, larger targets and repaired narrow wrapping. Voice control still needs a device test. |
| Art direction | 20% | 8.8 | Consistent reading spreads, map and existing character artwork. Layered scenes require source illustrations. |
| Responsive composition | 15% | 9.1 | All 13 sample sizes and every compact vocabulary prompt passed. Longer activities can scroll vertically. |
| Motion and feedback | 15% | 8.2 | Interruptible narration, steady reduced-motion layout and grouped awards. Hosted animation remains unverified. |
| Correctness and continuity | 15% | 9.3 | Full completion and replay parity in Chromium and representative journeys in two more engines. No production services used. |
| Performance and resilience | 10% | 8.4 | Faster local startup, stable listener count and fallbacks. Larger CSS and a long demo task are open performance checks. |

Weighted result **8.84 / 10**. Private design review only. No clinical efficacy, accessibility conformance or release claim.

## Visual assets

Source art comes from the existing project. The new derivatives and screenshots are review candidates pending owner acceptance. Each filename identifies the asset in src/edition unless its path starts with src/assets. Bounds for raster artwork are the nontransparent rectangle in pixels from the top left. Keep the entire rectangle, with no cropping of a face, teaching cue or control. Display stills without deformation. The bundled still itself is the fallback for an interrupted entrance. Use the existing art resolver for story scenes.

| File | Dimensions | Bounds | Bytes | Source, focal point and use |
| --- | --- | --- | ---: | --- |
| park.svg | 900 × 660 | View box | 5836 | Original vector map. Keep paths and milestones aligned. Load on map entry. The trail may reveal once. |
| horizon.svg | 1440 × 380 | View box | 761 | Original vector waves. Decorative edges may extend to the viewport. Static background on home and reading surfaces. |
| chest.webp | 192 × 192 | 9, 15, 181, 182 | 38818 | Existing reward chest. Centre on reward panel. Load with the panel. |
| lockup.webp | 440 × 159 | 0, 0, 440, 159 | 57670 | Existing brand logo. Entire wordmark. High priority on navigation. |
| previews/ask.jpg | 1024 × 768 | 0, 0, 1024, 768 | 101372 | Synthetic app capture. Show the full frame when this preview is displayed. |
| previews/connect.jpg | 1024 × 768 | 0, 0, 1024, 768 | 54744 | Synthetic app capture. Show the full frame when this preview is displayed. |
| previews/dashboard.jpg | 1024 × 1397 | 0, 0, 1024, 1397 | 139388 | Synthetic app capture. Show the full frame when this preview is displayed. |
| previews/order.jpg | 1024 × 768 | 0, 0, 1024, 768 | 165351 | Synthetic app capture. Show the full frame when this preview is displayed. |
| previews/read.jpg | 1024 × 768 | 0, 0, 1024, 768 | 100749 | Synthetic app capture. Show the full frame when this preview is displayed. |
| previews/words.jpg | 1024 × 768 | 0, 0, 1024, 768 | 56086 | Synthetic app capture. Show the full frame when this preview is displayed. |
| src/assets/dan-daria-reading.webp | 1007 × 953 | 0, 0, 1007, 953 | 93770 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/dan-daria-thinking.webp | 719 × 1100 | 0, 0, 719, 1100 | 69228 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/dan-daria-highfive.webp | 998 × 1100 | 0, 0, 998, 1100 | 79352 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/dan-daria-celebrate.webp | 758 × 1100 | 0, 0, 758, 1100 | 68448 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/dan-daria-thumbsup.webp | 796 × 1100 | 0, 0, 796, 1100 | 80220 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/daria-solo.png | 426 × 1100 | 0, 0, 426, 1100 | 479307 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |
| src/assets/child-avatar.png | 462 × 1100 | 0, 0, 462, 1100 | 412846 | Existing project still. Centre on the character or pair. Load on its cue, with a single optional entrance. |


The offline build uses the six local Carnival scenes and pose alternatives to the three movement video pointers. Both song URLs are unset. No unapproved soundtrack was supplied. Local Lexend is distributed with its OFL notice. The review and its media are separate from the production bundle.

## History and recovery

The code remains on a local experimental branch. The incremental Git bundle requires the original redesign commit. In a matching repository use `git bundle verify /path/to/Story-Pros-Changes.bundle`, then fetch the included ref into a new, unused local branch. For example, `git fetch /path/to/Story-Pros-Changes.bundle refs/heads/design/storypros-flagship-v2:refs/heads/review/storypros-recovered`. This leaves the current working tree and remote branches unchanged. Use `git show --stat HASH` for each change below. The subsequent handoff commit contains the comparison and resource tests plus this record.

- `3e633b7` capture baseline and guard approved content
- `0531a49` reserve real navigation space and scope progress before first paint
- `5590c78` connect the cover, reader and questions in a single illustrated book
- `cfa21c5` synchronize decoded scenes, character cues and interruptible narration
- `a2fe2f8` draw a story park and connect saved destinations to the library
- `b055d01` adapt sequencing, vocabulary, sentences and sound activities
- `b00202b` refine brain breaks and signed-out play
- `cb448b8` finish local retelling, reflection and reward feedback
- `62a0d3d` unify public, onboarding and adult experiences
- `7899c53` defer the clip index and distant images, reduce logo and reward bytes
- `c95a77b` refresh late family data, preserve cue order and contain reward feedback
- `8e1071b` package private offline review and verify story, activity and device controls
- `c572823` record private review results, reproduction steps and outstanding device checks
- `22faa3a` keep story prompts and six retell pictures readable on small screens and rotation
