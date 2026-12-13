# Story Pros combined review

**13 December 2026 · Ready for owner review · Hold production**

The review branch is [design/storypros-combined-review](https://github.com/Empowereddld/storypros/tree/design/storypros-combined-review). [Compare with the original reader](https://github.com/Empowereddld/storypros/compare/56f2bcb5c26115c350c56f5726746acfd776cf9e...design/storypros-combined-review) or [inspect the commits](https://github.com/Empowereddld/storypros/commits/design/storypros-combined-review/). No deployment, merge to main, database migration or billing operation is part of this review.

## Which work is here

The original reader is `56f2bcb`. The previous combined review at `5ec77f6` includes the Village through `664abe8`. The main tip checked for this review was `ae48bfb`. Confirm the current main tip before any release work.

The supplied Git bundle verified against that reader base. Its 15 commits include the initial 13 through `c572823`, the small-screen and rotation fixes at `22faa3a` and the verification work at `985b934`. The recovered source supersedes the provisional reimplementation. The integration keeps the existing Village and connects the Story Room to the recovered 20-stage lesson engine. The portal shows the saved position for the sample child. Leaving early preserves the bookmark. Completing the lesson and continuing returns to the room. Stars stay separate from lesson coins. The demo now waits for initial session restoration before allowing entry.

| Area | Where to inspect |
| --- | --- |
| Reader, homepage, activities, navigation, parent surfaces, feedback and narration | `src/components/empowered`, `src/edition`, `src/services` |
| Village, avatar, wardrobe, trails, actions and doors | `src/showcase`, `tests/village.test.ts`, `tests/doorways.test.ts` |
| Viewer and checks | `scripts/private-review`, `scripts/flagship`, `tests` |

The public repository carries a source mirror of the recovered changes. Its commit IDs differ from the archive. Six synthetic JPEG captures and two optimized WebPs are confined to the private edition. The public build uses the project's existing hosted image references with local character fallback, plus the existing logo and chest PNGs. Verify the hosted gallery and branding on staging. Private screenshots, session data, movies and the offline viewer are excluded from GitHub.

The private archive preserves the original commit IDs and all eight media files. In a full clone containing the reader base, use a fresh local branch to inspect it. Never force this branch over the public mirror.

```sh
git bundle verify /path/to/Story-Pros-Integrated.bundle
git fetch /path/to/Story-Pros-Integrated.bundle refs/heads/design/storypros-combined-review:refs/heads/review/archive-local
git merge-base --is-ancestor 985b934c4bd91422c8e8802f2650877df8a00b63 review/archive-local
git merge-base --is-ancestor 5ec77f6391a29bf9ceef3bcce7bd80880cc24269 review/archive-local
git log --oneline --graph 56f2bcb..review/archive-local
```

## Try it privately

Download the offline HTML and open it in desktop Chrome. Begin on Home or choose **Screens → Village → Story Room**. Pick a glowing door, read two pages, quit and return to the same door. Check the lock state of the next door. Open My avatar and the Star shop. Try the trails, moves, dances and extras. Standing is the default. A move or dance settles after two cycles.

Use **Compare** for eight surfaces at three sizes. **Motion** has three silent recordings covering the Village and standard and reduced-motion reader journeys. Device controls resize the viewport. Sample profiles and the review wallet are temporary. Hosted media can be replaced by local images and poses. Use synthetic data only.

## Verification record

All runs used synthetic accounts, local storage or mocked services. The public and private builds share the same learning engine. Browser tests used a mixture of intermediate integrated builds and the final candidate. The last public changes concerned the gallery fallback and tests. The private export was tested from the archival edition.

| Check | Result and limits |
| --- | --- |
| Source and build | Frozen dependencies, production build, TypeScript and 21 unit tests passed. The 106 changed JS/TS paths produced zero lint errors, five hook or fast-refresh warnings and two JSX files outside ESLint configuration. Repository-wide lint debt remains. |
| Content | 138 protected hashes and 1,841 inventoried text and label entries checked against the base with reviewed exceptions for shared labels, wrappers and reused account text. Broader string scan flagged 11 files for inspection. Story JSON, 655 recordings, source assets, auth context, scoring, coin and progress services, subscription logic and backend tree remained unchanged. Artwork delivery and speech playback helpers did change. |
| Chromium | Ran all 11 first completions and all 11 replays on the base and integrated builds. All 22 outcomes, awards, narration lookups and 440 phase comparisons passed. Compared visible wording and accessible labels, allowing restored initial balances and validating temporary notices against the ledger. The paired run used programmatic activation of visible controls. Separate pointer tests exercised the lessons and compact layouts. |
| Timing | A fast advance could cancel the 300 ms retell prompt before the test observed it. The test now waits for the narration lookup. One comparison captured “Hear it again” on one side and the active speaker on the other. Repeating story 2 and its replay captured both buttons in the idle state. The strict comparison passed without changing its rules. These snapshots verify interface state and narration requests only. |
| Retell speech | The story-check explanation has no matching MP3 in either version. It falls back to device speech. Headless Chromium exposed zero voices. The native speech request reached the browser and the child could advance, but the playback indicator did not appear. The optional active-playback assertion failed. A separate test simulated speech start and failure and verified replay, interruption and advancement. Confirm audible playback on real devices and obtain an approved recording if consistent offline narration is required. |
| Smaller screens | All 178 vocabulary questions in 11 stories passed compact and rotated checks. Captured 192 views at 320×568, 390×844, 844×390, 820×1180, 1024×768 and 1440×900. The map's decorative plane extends beyond the third marker. Recheck the map on physical devices. |
| Additional engines | WebKit at 820×1180 completed and replayed Dan Joins the Game. Firefox at 1024×768 completed and replayed Daria Asks Again. Browser emulation only. |
| Family and access | Synthetic profile switching, free and beta routes, entitlement refresh, shop double-tap, cancellation, focus return, password controls, delayed hydration and interrupted checkpoint recovery passed. An early cold-start failure led to the demo-entry fix. Twelve repeated cold entries passed on the candidate and the normal build kept the Village gate closed. |
| Media and movement | Six games, both breaks, denied, unsupported and late microphone grants, local record, play and delete, stale narration, unavailable images, reduced motion, rotation and 12 cancellation cycles were exercised. No live uploads. |
| Village | A locked door stayed locked. Early exit kept the balance and resumed on page two. Completing the same sample lesson twice gave 100 → 150 → 150 stars and 55 → 181 → 181 lesson coins. This only demonstrates the local review economies. |
| Offline acceptance | 26 screen links, 220 direct story and activity entries, 24 before/after pairs and three silent movies passed. Chromium observed no external requests or uncaught errors during the test. This is a separate distribution for private review only. |

## Performance and design assessment

Five isolated Chromium samples per route and cache state, 1280×720 on loopback, hosted requests blocked. The numbers are median largest contentful paint in milliseconds. Both builds ran in the same shared environment, sequentially. Runs overlapping other browser tests varied substantially. Do not use these figures as a production forecast.

| Route | Reader cold | Combined cold | Reader warm | Combined warm |
| --- | ---: | ---: | ---: | ---: |
| Landing | 1,312 | 1,444 | 1,052 | 960 |
| Demo | 732 | 824 | 640 | 404 |

The first paint of the largest element took 132 ms longer on landing and 92 ms longer on the demo with an empty cache. Repeat visits were quicker. Median cold landing layout shift dropped from 0.007 to 0.001. Demo layout shift remained zero. Compressed global CSS rose from 36.29 to 45.49 kB and the largest index chunk from 211.00 to 212.27 kB. Profile initial image bytes and route-specific styling on mobile. The private HTML embeds its own media and should never be served as the live site.

| Dimension | Weight | Score | Evidence and reservations |
| --- | ---: | ---: | --- |
| Learning clarity and accessibility | 25% | 9.0 | Reader hierarchy and replay controls work in the tested flows. Assistive technology and child observation remain open. |
| Art direction and visual craft | 20% | 8.7 | Illustrated destinations and large lesson frames are cohesive. The public gallery needs live asset review. |
| Responsive composition | 15% | 8.9 | Compact prompts and rotation passed. Verify the short landscape layout, real browser chrome and split view. |
| Motion and input feedback | 15% | 8.3 | Stable resting pose, limited loops and reduced-motion paths. Assess frame pacing, attention and motor effort in person. |
| Correctness and continuity | 15% | 9.0 | First plays, replays and local recovery agree. Production accounts and server synchronization remain unverified. |
| Performance and resilience | 10% | 7.6 | Fallbacks and warm loads work. Cold-load regressions and real-device memory require follow-up. |

**Weighted assessment 8.68/10.** This is a review of the working sample. The release gates below apply independently of that score.

## Reproduce the checks

Use a full clone, Node 24, Bun, Python with Playwright and Chromium, Firefox and WebKit installed. Keep captures outside the repository. Use an isolated local environment with synthetic accounts. Leave the private Village flag unset for the production check.

```sh
git status --short --branch
git log --graph --oneline 56f2bcb..HEAD
git diff --check 56f2bcb HEAD
bun install --frozen-lockfile
./node_modules/.bin/tsc --noEmit
bun test
node scripts/guard-review.mjs
node scripts/flagship/guard.mjs
npm run build
node scripts/local-preview.mjs
```

In a second terminal run the tests from the review checkout against the local build. Keep the reader base in a separate worktree, install and build it separately. For a baseline run, serve its build from that directory on port 4171 using the review checkout's absolute path to `scripts/local-preview.mjs`. Keep both ports bound to loopback.

```sh
export STORY_URL=http://127.0.0.1:4170
export RUN_DIR=/tmp/storypros-review/current
python tests/demo_entry.py
python tests/family.py
python tests/continuity.py
python tests/discovery.py
python tests/compact.py
python tests/retell.py
python tests/retell_speech.py
python tests/media.py
python tests/breaks.py
python tests/resilience.py
python tests/repeat_entry.py
python tests/shop.py
python tests/surfaces.py --perf
RUN_DIR=/tmp/storypros-review/webkit python tests/journey.py 3 --browser webkit --size 820x1180 --replay
RUN_DIR=/tmp/storypros-review/firefox python tests/journey.py 11 --browser firefox --size 1024x768 --replay
STORY_URL=http://127.0.0.1:4171 RUN_DIR=/tmp/storypros-review/base python tests/journey.py --replay
python tests/journey.py --replay
python tests/compare_runs.py /tmp/storypros-review/base /tmp/storypros-review/current
```

The checked-in journey uses Playwright pointer clicks. Run `REQUIRE_RETELL_PLAYBACK=1 python tests/retell_speech.py` on a system with native speech voices for the additional playback assertion. The same option on `tests/journey.py` waits for the active speaker label at story check. Verify the audible words and timing separately. A speech request or simulated event alone does not establish audibility.

For the offline viewer, capture both builds at the same three sizes. Place the private walkthroughs in `motion/full.mp4`, `motion/reduced.mp4` and `motion/village.mp4` under the capture directory. Use the private archive to reproduce all local landing assets. Supply a new output filename on each run.

```sh
export CAPTURES=/tmp/storypros-review/captures
STORY_URL=http://127.0.0.1:4171 RUN_DIR="$CAPTURES/before" python tests/visual_review.py
RUN_DIR="$CAPTURES/after" python tests/visual_review.py
node scripts/private-review/build.mjs /tmp/Story-Pros.html "$CAPTURES"
python tests/private_review.py /tmp/Story-Pros.html --all
```

## Owner decision before a live transition

1. **Choose scope.** The reader can go through staging with the Village gate closed. To include the Village, first define adult controls, per-child inventory, eligibility for doors, purchase limits, one-time awards, offline recovery, reset policy and the relationship between stars and coins. Implement persistence and enforce the rules on the server. Exercise repeated purchases, reconnects, sibling isolation and simultaneous devices. Never import the sample wallet or unlocks.
2. **Verify staging with Empowered.** Confirm the hosting project, domain, environment variables and production branch. Test sign-in, email recovery, an existing family, sibling switching, cross-device save and resume, parent access, free and beta boundaries, subscriptions in test mode, media rights and the actual CDN. Check clips, story pictures, gallery, captions, video fallbacks and audio interruptions. Confirm missing song sources with the owner. No live transactions or real child information are needed.
3. **Test physical hardware and accessibility.** Use an iPhone, Android phone and iPad in both orientations and split view. Check safe areas, 200% text, VoiceOver, TalkBack, keyboard flow, reduced motion, Bluetooth, microphone permission recovery, backgrounding and low bandwidth. Measure input latency, memory and animation pacing during repeated lessons. Have families and a speech-language pathologist evaluate comprehension, independence and distraction. This design score cannot establish clinical outcomes.
4. **Authorize a release separately.** Recheck main and review all intervening changes. Freeze a tested release commit, record the previous deployment and verify backup restoration. Agree on an owner and monitoring for login, saves, entitlements, playback, duplicate awards and recording privacy. Any failure in these flows, unapproved wording or cross-profile leakage blocks release. If a later cutover fails, restore the previous deployment and keep the Village gate closed. Investigate on a separate branch and reconcile writes before retrying. No production rollback is needed for this review.
