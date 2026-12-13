# Story Pros private review

The original design is at `56f2bcb5c26115c350c56f5726746acfd776cf9e`. Continue on `design/storypros-flagship-v2` only. Read AGENTS.md and the owner's Story Pros 10/10 Build Plan. The separate website, production, main and the starting branch are out of scope. Use synthetic profiles throughout. Keep the private viewer and recordings outside the deployed application.

## What to open

Open the downloaded Story-Pros.html in desktop Chrome. Start Story follows Ava's ordinary journey. The story selector opens a title. Jump to activity makes a separate practice copy. Screens → Home returns to the main sample. Reloading resets the demo. Compare contains eight screen pairs at 390 × 844, 820 × 1180 and 1280 × 800. Motion contains two silent, continuous runs with normal and reduced motion. Each shows page resume, rotation and an incorrect answer followed by recovery. Narration is available in the interactive reader.

The review harness uses the actual client routes and components with in-memory sessions and bundled media. It substitutes local data for accounts, billing and server calls. Hosted media use local counterparts or the ordinary pose fallback. It cannot validate a real login or a transaction. Keep test inputs fictional.

## Verification checkpoint

The tested application code ends at c95a77b. Commit 8e1071b adds the offline harness and checks. Inspect the phase history with the commands below.

| Scope | Observed result |
| --- | --- |
| Automated build | TypeScript, production build, 5 checkpoint tests and 21 assertions passed. The content check counted 11 Level 1 stories, 66 slides, 66 questions, 66 ordering frames, 33 vocabulary targets, 178 vocabulary quiz items, 33 sentence frames, 22 sound items and 655 clips. |
| Chromium 158, 1180 × 820 | Passed all 11 stories through all 20 stages with normal navigation and a separate replay each. First story used a fresh child. Others used a seeded demo. No extra replay coins. |
| Baseline comparison | 22 paired runs matched on persisted outcomes, attempts, completions, badges, ledger, next story, coin events, observed narration inputs and captured accessible names. Visible phase text matched after accounting for the corrected initial balance and temporary reward notices. This checks sampled states, not every possible string. |
| Other engines | WebKit 26.5 passed Dan Joins the Game at 820 × 1180. Firefox 153 passed Daria Asks Again at 1024 × 768. Both traversed 20 stages. |
| Interaction checks | 13 sample sizes from 320 × 568 to 1920 × 1080. Tested keyboard, rotation, retry, page and question resume, reduced motion, enlarged type, late artwork, missing media, offline reader, rapid taps, optional synthetic recording and denial, cancellation, six playground games and both breaks. |
| Family checks | Synthetic free family and sibling, demo, placement, locked route, beta cancel and local unlock, delayed book availability, shop focus and double purchase protection. Active child and account isolation are critical gates. |
| Offline file | Chromium opened the final export with networking off. Verified 22 screen entries, 11 × 20 stage jumps, 24 visual pairs, two video playbacks, an independent resume and no external requests or uncaught exceptions in that run. |
| Lint | Still fails. Baseline 2,338 formatting errors and 15 warnings. Review build 1,712 formatting errors and 13 warnings. No file gained errors. Avoid unrelated mass reformatting. |

## Performance

Five local Chromium loads per condition, 1280 × 720 with a 1.15 second observation window. Median largest contentful paint in milliseconds. These are loopback samples. They do not predict real device speeds.

| Route | Cold before → after | Warm before → after | Cold layout shift | Compressed JS bytes | Fetched media bytes |
| --- | --- | --- | --- | --- | --- |
| / | 724 → 252 | 612 → 156 | 0.007 → 0.001 | 230055 → 232066 | 338038 → 394741 |
| /demo | 500 → 124 | 452 → 80 | 0 → 0 | 216147 → 217173 | 242468 → 169462 |

Compressed CSS rose from 36,594 to 45,268 bytes. Review landing media and shared styles on a constrained device. The longest observed cold task went from 116 ms to 54 ms on the public entry. No demo task above 50 ms was observed on the revised run.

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
python3 tests/shop.py
python3 tests/continuity.py
python3 tests/surfaces.py --perf
```

To build an interactive file alone run `node scripts/private-review/build.mjs /tmp/Story-Pros.html` with a new output filename. To include Compare and Motion, pass a second argument pointing to a capture directory with before/ and after/ from tests/visual_review.py against the two local builds and motion/full.mp4 and motion/reduced.mp4 from the two sample runs. Run `python3 tests/private_review.py /tmp/Story-Pros.html --all` on a complete export.

## Remaining review

Complete the final design assessment and owner sign-off against sections 10 and 11 of the original plan. Check physical iPhone and iPad Safari, Android Chrome, screen readers, keyboard navigation, audio interruptions, microphone denial, local deletion and performance on real devices. The browser matrix only samples those behaviours. Validate hosted art, break clips and song availability in an authorized private environment. No approved word timing tracks or rigged character artwork were supplied. Keep the existing sentence emphasis and approved stills unless new assets are approved.

Retain the original branch. For rollback, start a separate branch at the experimental tip, revert only the affected commit, then repeat the relevant checks. Do not reset, force push, merge, deploy or touch real records.
