# StoryPros beta readiness plan

For the build agent working in the StoryPros repo. This gets the app ready for a small beta test with real families (5 to 10 families plus a few SLPs).

Do Parts A, B and C in order, one commit per part, and push to main after each part passes its checks. Part D needs no code.

Billing stays as the mock. Tapping "Upgrade" gives Premium for free during the beta. That is intended. Do not change it.

---

## Rules

- No new npm packages.
- Do not edit or commit `.env`.
- Do not change `PHASE_ORDER`, phase names, `checkpoint.ts`, scoring, coins, or the brain break code.
- Do not apply database migrations or change row-level security policies. This project runs on Lovable Cloud, and schema changes go through Lovable. If something below needs a schema or policy change, stop and report it.
- After each part: run the type check and the production build. Both must pass before you commit.
- If the code does not match this plan, stop and report. Do not guess.
- Copy rules for anything a family will read: no em dashes, warm and plain, no "successfully", no "please" in buttons.

---

## Part A: Legal and privacy fixes

### A1. Fill the legal placeholders

In `src/data/legalConfig.ts`:

| Field | Value |
|---|---|
| `contactEmail` | `hello@empowereddld.com` |
| `province` | `Ontario` |
| `effectiveDate` | `December 2026 (beta)` |

Leave `businessName` and `premiumPrice` as they are. After this, `LEGAL_HAS_PLACEHOLDERS` must be `false`.

### A2. Fix the age range in the privacy policy

In `src/routes/privacy.tsx`, change "children ages 4 to 10" to "children ages 5 to 12". Then search the whole repo for any other "4 to 10" or "4-10" or "4–10" that refers to the child age range and fix those too. The terms page is the most likely place.

### A3. Account deletion for the beta

There is no backend function for deleting a whole account, so for the beta, deletion is by request. Build this in Settings:

1. A new row "Delete my account" in `SettingsScreen.tsx`, in the same section as "Privacy & data". Use the existing row style. It opens a new screen.
2. The screen says, in plain words:
   - "Deleting your account removes your profile, your children's profiles, their progress, and any saved voice recordings."
   - "During the beta, we do this by hand. Send us a request and we will delete everything within 30 days and email you when it is done."
3. One primary button "Email us to delete my account". It opens a `mailto:` link to `LEGAL.contactEmail` with:
   - subject: `Delete my StoryPros account`
   - body: `Please delete my StoryPros account and all of my family's data. Account email: <the signed-in parent's email>`
4. Below it, a secondary button "Delete all voice recordings now". It deletes every retell recording for every child on the account using the existing `getRetellRecordings` and `deleteRetellRecording` in `src/services/retell.ts`. Ask for confirmation first ("Delete all saved recordings? This can't be undone."). Show how many were deleted when it finishes.
5. Hide both buttons in demo mode and show "Not available in demo mode" instead.

Check: the mailto opens with the right subject, body and email. Deleting recordings removes them from the "Tell it again" library.

### A4. Tell parents about voice recordings up front

Retell recordings for signed-in children are uploaded to the cloud. The privacy policy mentions this, but parents need to see it before it happens.

1. Find where a signed-in parent first finishes sign-up or child profile setup (the onboarding flow). Add one short line in the existing consent or summary area: "When your child records themselves retelling a story, the recording is saved to your account so you can listen to it later. You can delete recordings at any time in Settings."
2. On the recording screen itself (`RetellRecorder.tsx`), add a small, quiet line under the record controls, visible only for signed-in children: "Saved for your grown-up to hear." Keep it small. This screen is child-facing.
3. Do not add a toggle or change when recordings save.

Check: the line shows in onboarding and on the recorder for a signed-in child, and not in demo mode.

---

## Part B: Feedback from beta families

The existing `/review` page is an internal tool for the team. Families need something simpler.

### B1. Before building, check where feedback can be stored

Read the migrations for `screen_feedback` (in `supabase/migrations/`). Work out two things:

1. Can a signed-in parent (the `authenticated` role) insert a row?
2. Can someone who is not signed in read rows (an `anon` SELECT policy)?

- If insert works for signed-in parents AND anonymous users cannot read rows: store family feedback in `screen_feedback` as described in B2.
- Otherwise: do not use the table. Add `BETA_FEEDBACK_URL: string | null = null` to a config file and make the feedback button open that URL in a new tab. If the URL is `null`, hide the button. Report which path you took.

Families may write about their children, so this feedback must not be readable by anyone with a link.

### B2. The feedback sheet

A parent-facing sheet with three questions. One screen, no scrolling on a tablet.

1. "How did it go?" Five tappable faces from 1 (hard) to 5 (great). Required.
2. "Was anything confusing or hard?" Text box, optional.
3. "What did your child enjoy?" Text box, optional.

Button: "Send feedback". After sending: "Thank you! This helps us make StoryPros better." and a "Done" button.

If storing in `screen_feedback`:
- `screen_key`: `beta-family-feedback`
- `screen_label`: the story title, or `General` when not opened from a story
- `category`: `Beta families`
- `author`: the parent's display name
- `content`: one block of text with the rating and both answers, labelled
- Add a matching entry to `src/data/screenCatalog.ts` (category "Beta families", one screen "Family feedback", no route) so the team sees it on `/review`.

### B3. Where the sheet opens

1. On the "You did it!" story complete screen, a small text link under the main button: "Grown-ups: how did it go?" It opens the sheet with that story's title. It must not compete with the main button.
2. In Settings, a row "Send beta feedback" that opens the sheet with `General`.
3. Not in demo mode.

Check: submitting from both places works, and the rows show on `/review` under "Beta families" (or the external URL opens, if that path was taken).

---

## Part C: Content fixes (approved wording only)

Apply only the items Camesha has marked approved in this file. If a section still says DRAFT, skip it and report that it was skipped.

### C1. "Get the joke?" notes for stories 2 to 11 (APPROVED)

Story 1 has a `joke.explanation` array of three lines. Add the same to stories 2 to 11. Where a new joke is listed, also replace `joke_text`. Do not change `word`, `meaning_1`, `meaning_2` or the images.

| Story | Joke (new wording in bold where changed) | Explanation, three lines |
|---|---|---|
| 2 Ticket | Why did the car go to the carnival? Because it already had a ticket! | A ticket is a paper you show to get into a place. / But a ticket is also a note a police officer gives a driver who breaks a rule. / The joke uses two meanings of the word ticket! |
| 3 Field | Why did the soccer player bring a tractor? Because they heard it was a great field! | A field is a place to play sports like soccer. / But a field is also land on a farm where crops grow. / The joke uses two meanings of the word field! |
| 4 Piece | Why did the puzzle go to the party? Because it wanted a piece of cake! | A piece is one part of a puzzle. / But a piece of cake is one slice of cake. / The joke uses two meanings of the word piece! |
| 5 Light | Why did the flashlight like the feather? Because it was so light! | Light is what helps you see, like a flashlight. / But light also means not heavy, like a feather. / The joke uses two meanings of the word light! |
| 6 Fly | What did the kite say when the bug landed on it? Let's fly, Fly! | To fly means to move through the air, like a kite. / But a fly is also a small bug with wings. / The joke uses two meanings of the word fly! |
| 7 Wave | **What did Dan do when he saw the ocean? He waved at the waves!** | A wave is ocean water moving toward the shore. / But to wave means to move your hand to say hello. / The joke uses two meanings of the word wave! |
| 8 Court | Why did the basketball go to see the judge? Because it was already at court! | A court is a place to play basketball. / But a court is also the place where a judge works. / The joke uses two meanings of the word court! |
| 9 Table | **Why did the math book sit at the table? Because it wanted to practise its times tables!** | A table is furniture where you sit, eat or work. / But a times table is a chart that helps you learn math. / The joke uses two meanings of the word table! |
| 10 Spot | **Why didn't the dalmatian need to find a spot? Because it already had lots of spots!** | A spot is a place to sit or stand. / But spots are also the dots on a dalmatian's fur. / The joke uses two meanings of the word spot! |
| 11 Step | Why did the instructions go for a walk? Because they had so many steps! | A step is one part of instructions, what to do next. / But a step is also moving your foot when you walk. / The joke uses two meanings of the word step! |

Notes for review:
- Story 9: the old joke ("sit on the furniture... needed a table") was hard to follow. The new one uses "times tables", which matches meaning 2 (a chart). If the joke 2 picture shows a data chart, not a times table, check it still fits.
- Story 10: the old joke did not land (needing a spot). The new one uses spot as a place versus spots on fur.
- Story 7: shorter and clearer, same meanings.
- Stories 2 and 8 rely on meanings young children may not know (a traffic ticket, a judge's court). They work as written, but swap them if they fall flat with testers.

### C2. Sentence Builder wrong answers that are too close (APPROVED)

A wrong answer should be clearly not the reason in the story, not a believable reason from the same scene. Replace only the `text` of the listed wrong choices. Keep ids, order and the correct answers.

| Story | Sentence | Replace | With |
|---|---|---|---|
| 2 | Daria felt worried because ___ | she lost her favorite hat | she saw a funny clown |
| 4 | Daria let her friend use the piece because ___ | the piece was broken | she was sleepy |
| 4 | Daria let her friend use the piece because ___ | she found a better one | she wanted to go outside |
| 6 | Dan felt frustrated because ___ | the kite was too fast | it was time for lunch |
| 6 | Dan felt frustrated because ___ | the kite was too colorful | his shoes were too big |
| 6 | Daria asked a grown up for a ladder because ___ | she needed to climb onto the roof | she wanted to play a game |
| 7 | Daria said they should move because ___ | the sand was too hot | she lost her pencil |
| 7 | Daria said they should move because ___ | she wanted to find shells | she was sleepy |
| 9 | Daria knew what to do next because ___ | she guessed correctly | she found a cookie |
| 10 | Dan sat by himself because ___ | he liked sitting alone | the chair was painted red |

After changing any choice that has artwork, check whether a `quiz-*` image is mapped to it (see `docs/artwork/README.md`). Sentence Builder choices should not have images, but confirm. If one does, report it.

Story 10 note: "he liked sitting alone" is also worth removing because it could suggest that being left out was Dan's choice.

### C3. Update the roadmap

In `roadmap.md`, tick the jokes and Sentence Builder items if they were applied, and add a line for the beta feedback sheet and the delete-account request flow.

---

## Part D: Vocabulary teaching pictures (no code)

The per-screen vocabulary pictures (`vocab-<word>-<feature>`) are not in the repo yet. `VocabularyIntroPhase.tsx` already looks for them and falls back to the word's single picture. When the images arrive, they go in `src/assets/stories/<story-id>/` with the exact filenames from the image batch file. No code change is needed.

When adding them later: convert to WebP, keep the filenames, copy the shared feeling words into both story folders (worried: stories 2 and 5; embarrassed: 8 and 10; confused: 9 and 11), and record them in `docs/artwork` like the earlier batches.

---

## Final report

- What was done in each part, with commit names.
- Which feedback storage path was taken in B1, and why.
- Which content sections were applied and which were skipped as DRAFT.
- Anything that needs a Lovable change (schema, policies, publishing).
