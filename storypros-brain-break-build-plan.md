# StoryPros build plan: brain breaks and meeting follow-ups

Written for a build agent working in the StoryPros Lovable project. Do the phases in order, one phase per message or commit. Each phase has acceptance checks. Do not start a phase until the one before it passes.

---

## 1. What we are building

Two brain breaks per story. At each one the child chooses to keep going or picks one of three breaks. That makes six break activities in total.

| | Brain break 1 | Brain break 2 |
|---|---|---|
| Where | After "Put It In Order" (phase `brain-break`) | After "Build a Sentence" (phase `brain-break-2`) |
| Game with Dan | Tic-tac-toe | Memory cards |
| Movement with Ming | Jumping jacks | Frog hops |
| Creative with Daria | Dance party | Painting (tap to colour) |

Each break always offers the same three kinds of choice, in the same order: a game with Dan, movement with Ming, something creative with Daria. Keep that order fixed. Predictability lowers the load for children with DLD.

Purpose, from the meeting: a break is fun, and then the child practises coming back. The return step (refocus and pledge) matters as much as the activity. Children should finish a break calmer and ready, not wound up.

### Flow for both breaks

```
song (pop in)  ->  choose  ->  [keep going]  ------------------------->  next phase
                          ->  activity (timed)  ->  refocus + pledge  ->  next phase
```

---

## 2. What already exists (read these first)

- `src/components/empowered/phases/StoryEngine.tsx`
  - `PHASE_ORDER` already has `brain-break` after `sequencing` and `brain-break-2` after `sentence-builder`.
  - Renders `<BrainBreakPhase variant="breaks" />` and `<BrainBreakPhase variant="games" />`.
- `src/components/empowered/phases/BrainBreakPhase.tsx` (one file, about 600 lines)
  - Stage machine: `song -> choose -> activity -> ready`.
  - Six placeholder activities already work: `TicTacToe`, `JumpingJacks`, `DanceParty`, `MemoryGame`, `FrogHops`, `Painting`.
  - `BREAK_SECONDS = 60`, `useCountdown`, `TimerBadge`.
  - `CHECK_IN_SONG_URL` is `null`, so the song stage just waits 2.6 seconds.
- `src/services/storyImages.ts`: the pattern for resolving image files with a safe fallback. Copy this pattern for brain break art.
- `src/services/stories.ts`: `getStoryIds()` gives the story order (needed for movement rotation).
- `DESIGN.md`: colours, type, shapes. Follow it.

### Gaps between the placeholder and what the meeting asked for

| Area | Now | Target |
|---|---|---|
| Timer | Only on jumping jacks, frog hops, dance | Every activity is timed |
| Length | 60s everywhere | 60s for movement, 90s for the other four |
| End of timer | Child must tap "Done" | Activity stops by itself and moves to the refocus screen |
| Coming back | "Great break! Is your brain ready to learn?" | Dan and Daria say the refocus line, then the child says the pledge |
| Keep going | "I want to keep going! My brain is focused." | Same idea, friendlier wording, still the first option |
| Memory | Turn-based against Dan, matched cards stay face up | Solo with Dan cheering, matched pairs disappear, new board when cleared |
| Painting | Free finger drawing | Tap a colour, tap a part of the picture, it fills. Several pictures in a queue |
| Dance | Still image that wiggles | One of the team's songs plus Daria pose frames |
| Movement | Tap a button to count each jump | Follow along with Ming. Move rotates by story |
| Art | Emojis | Character art, with emoji fallback until the art arrives |

---

## 3. Rules for the build agent

1. Do not change `PHASE_ORDER`, the phase names `brain-break` and `brain-break-2`, the `variant` prop, or anything in `checkpoint.ts`.
2. `StoryEngine.tsx` should not need edits. Keep the `BrainBreakPhase` export name and props.
3. Brain breaks never award coins and never record attempts. Keep `attempts: []`.
4. Nothing from a brain break is saved: no drawings, no scores, no audio, no local storage.
5. No new npm packages.
6. All wording lives in one config file, not scattered through components.
7. Every image and audio file is optional. If a file is missing the screen must still work using the fallback (emoji, existing image, or silence).
8. One main thing per screen. No extra buttons, badges, confetti, sounds, or streaks beyond what this plan lists.
9. Calm timer: no red, no flashing, no ticking sound, no alarm. One soft chime at the end is the most that is allowed.
10. Touch targets at least 56px. Respect `prefers-reduced-motion` (stop pose flipping and wiggle; show a still pose).
11. Every instruction a child needs has a speaker button, using the same `AudioButton` and `useListen` pattern the other phases use.

---

## 3a. Working in the repo and pushing to main

- One commit per phase, with the phase number in the message ("Brain breaks phase 1: timer, shell, return flow"). That way any phase can be reverted on its own.
- Before every push: run the type check and the production build, and play both brain breaks once in the dev server. Do not push a phase that fails its checks.
- Pull before starting each phase. Lovable can also write to this repo, so main may have moved.
- Do not edit or commit `.env`.
- Do not reformat files you are not changing. Keep diffs limited to the brain break folder plus the small items in section 8.
- If something in this plan does not match what is in the code, stop and report it. Do not guess.

## 4. Target file structure

Keep `BrainBreakPhase.tsx` as the entry file so the import in `StoryEngine.tsx` still works. Move the rest into a folder.

```
src/components/empowered/phases/
  BrainBreakPhase.tsx              entry: stage machine only
  brain-break/
    config.ts                      wording, durations, choice sets, move list, feature flags
    breakArt.ts                    image resolver with fallback
    useBreakTimer.ts               shared timer hook
    BreakShell.tsx                 shared frame for every activity
    SongStage.tsx
    ChooseStage.tsx
    RefocusStage.tsx               refocus line + pledge
    activities/
      TicTacToe.tsx
      MovementBreak.tsx            one component for all movement breaks
      DanceParty.tsx
      MemoryMatch.tsx
      ColouringPage.tsx
src/assets/brain-breaks/           art from ChatGPT batches 13, 14, 15
```

### config.ts (shape)

```ts
export const DURATIONS = { movement: 60, game: 90, creative: 90 } as const;

export const FLAGS = {
  rotateMoves: true,        // movement changes by story
  movementTapCounter: false // follow-along only
};

export const COPY = {
  chooseTitle: "What does your brain need?",
  keepGoingTitle: "I'm on a roll!",
  keepGoingSub: "My brain is focused. Keep going.",
  breakLabel: "Or take a quick brain break",
  timesUp: "Time's up!",
  refocusLine:
    "That was fun! The best part of a brain break is moving your body. Now I can refocus and get back to my work.",
  pledgePrompt: "Say it out loud:",
  pledgeLine: "My brain is ready to learn. Let's go!",
  pledgeButton: "I said it. Let's go!",
};

export type ActivityId = "tictactoe" | "movement" | "dance" | "memory" | "colouring";

export const CHOICE_SETS = {
  breaks: ["tictactoe", "movement", "dance"],
  games:  ["memory", "movement", "colouring"],
} as const;

export const MOVES = [
  { id: "jumping-jacks", label: "Jumping jacks with Ming", emoji: "🤸" },
  { id: "frog-hop",      label: "Frog hops with Ming",     emoji: "🐸" },
  { id: "push-ups",      label: "Push-ups with Ming",      emoji: "💪" },
  { id: "toe-touches",   label: "Toe touches with Ming",   emoji: "🙆" },
  { id: "run-on-spot",   label: "Run on the spot with Ming", emoji: "🏃" },
];
```

### Movement rotation rule

```
storyIndex = getStoryIds(storyData.level).indexOf(storyData.id)
if storyIndex === -1, use 0
break 1 move = MOVES[storyIndex % 5]
break 2 move = MOVES[(storyIndex + 1) % 5]
```

Story 1 gets jumping jacks then frog hops, which matches the original plan. The two breaks in one story are never the same move. If `FLAGS.rotateMoves` is false, always use jumping jacks for break 1 and frog hops for break 2.

### useBreakTimer.ts (contract)

```ts
const { secondsLeft, running, finished, start, stop } = useBreakTimer(totalSeconds);
```

- Count from a deadline timestamp (`Date.now()`), not by subtracting 1 each second, so it cannot drift.
- Pause when the tab or app is hidden (`visibilitychange`), resume when visible.
- `finished` becomes true once and stays true.
- Clean up on unmount.

### BreakShell.tsx (contract)

Shared frame so all six activities look and behave the same.

Props: `title`, `titleAudioText`, `buddy` (`"dan" | "ming" | "daria"`), `buddyImage?`, `layout` (`"side"` or `"centre"`), `seconds`, `onDone`, `children` (render prop that receives `{ running, finished, secondsLeft, cheer }`). See section 5.0 for the layout and the `cheer` behaviour.

Behaviour:
1. Before start: title, speaker button, buddy picture, one **Start** button. Nothing else.
2. Running: timer badge at the top, the activity in the middle, a small quiet "I'm done" link at the bottom.
3. Timer hits 0: activity freezes (no more input), shows "Time's up!" for about 1.2 seconds with an optional soft chime, then calls `onDone()` by itself.
4. "I'm done" calls `onDone()` right away.

`onDone` always goes to the refocus stage, never straight to the next phase.

---

## 5. Screen specs

### 5.0 The play window (applies to all six activities)

Approved direction: a brain break must not look like another lesson screen. It should feel like stepping into a small game window with a buddy in it, and it must be properly interactive and polished, not a placeholder.

**Layout (this is what `BreakShell` renders):**

```
+--------------------------------------------------------------+
|  Title  (speaker)                               [ 90s ]      |
|                                                              |
|  +-----------+   +--------------------------------------+    |
|  |           |   |                                      |    |
|  |   BUDDY   |   |             PLAY AREA                |    |
|  |  (large)  |   |   board / cards / picture / Ming     |    |
|  |           |   |                                      |    |
|  | speech    |   |                                      |    |
|  | bubble    |   +--------------------------------------+    |
|  | counter   |                                               |
|  +-----------+                 I'm done                      |
+--------------------------------------------------------------+
```

- Buddy panel on the left, about one quarter of the width. Play area on the right.
- On narrow screens the buddy panel moves above the play area as a short strip (small buddy, bubble beside it).
- For the movement and dance breaks the buddy IS the play area: Ming or Daria fills the centre at large size and the side panel is dropped.

**How it differs from lesson screens:**
- Lesson screens use the cream or white background. The play window sits on a `secondary` (golden yellow) tinted backdrop with the play area as a large white rounded card (24px radius). Use the existing tokens. No new colours.
- No `ProgressHeader`, no question bar, no "Check Answer" button. Those belong to lessons.
- The window enters with the existing `animate-pop-in` and the buddy enters with `animate-bounce-in`.

**The buddy is alive, not a sticker:**
- Idle: gentle float (existing `animate-float` or `animate-bob`).
- React: on a good moment (pair found, round won, area coloured, halfway point) the buddy does one short bounce and the speech bubble changes to a short line. Lines come from `config.ts`, 3 or 4 per activity, picked in rotation so the same line does not repeat twice in a row.
- The speech bubble has a small speaker button. Lines do not auto-play during the activity (it would talk over the child).
- Expose this from `BreakShell` as a `cheer(line?)` function passed to the activity through the render prop, so every activity triggers reactions the same way.

**Polish that every activity must have:**
- Every tap gives a visible response within 100ms (press scale, flip, pop, fill).
- Cards flip with a real 3D flip (CSS `rotateY`, about 250ms), not an instant swap.
- Good moments get a small burst of 4 to 6 stars near where it happened, using the existing `Star` component and `animate-sparkle`. Short and quiet. No full-screen confetti.
- No sound effects other than the optional end chime and the dance song.
- With reduced motion on: no flips, floats or bursts. State changes are instant.

**Checks for the play window:**
- Put a lesson screen and a break screen side by side. They must be obviously different at a glance.
- The buddy visibly reacts in every one of the six activities.
- Nothing on screen is a bare emoji once the art is in place.

### 5.1 Song stage

No behaviour change. Keep `CHECK_IN_SONG_URL` and the "Skip song" link. When the team supplies the check-in song, only the URL constant changes.

### 5.2 Choose stage

- Title "What does your brain need?" with a speaker button.
- First and largest option: keep going (`keepGoingTitle`, `keepGoingSub`). Tapping it completes the phase immediately. No refocus screen, because the child did not take a break.
- Label "Or take a quick brain break".
- Three cards in fixed order: Dan, Ming, Daria. Each card has the character picture (emoji fallback), a short label, and a small speaker button that reads the label.
- Card labels:
  - Break 1: "Tic-tac-toe with Dan", the current move label, "Dance party with Daria"
  - Break 2: "Memory cards with Dan", the current move label, "Painting with Daria"
- Do not show the number of seconds on the cards.

### 5.3 Refocus stage (after every activity)

One screen, two beats.

1. Dan and Daria picture (`break-refocus-dan-daria`, fallback to the existing `dan-daria-celebrate.webp`). The refocus line appears in a speech card with a speaker button and plays automatically once.
2. When the audio ends (or after 3 seconds if audio is unavailable), the pledge card appears below: "Say it out loud:" then the pledge line in large type with its own speaker button, and one button: "I said it. Let's go!"

The button completes the phase. The app does not check that the child spoke. No microphone in this version.

Stretch, only if asked for later: the "Tell It Again" screen already has record, listen, re-record and delete with nothing saved. The same recorder could be reused here for the pledge. Do not build this now.

### 5.4 Tic-tac-toe with Dan (90s)

Keep the current board and win logic. Changes:
- Wrap in `BreakShell`. Dan picture beside the board.
- Make Dan beatable: he takes a winning move when he has one, but only blocks the child about half the time. Otherwise random.
- When a round ends, show the result for 1.5 seconds, then clear the board by itself so the child keeps playing until the timer ends.
- Small tally under the board: "You 2 · Dan 1". Resets every time. Not saved.
- Remove the "Play again" button (rounds restart on their own).

### 5.5 Movement with Ming (60s)

One component, `MovementBreak`, that takes a move from `MOVES`.
- Title: "Let's do jumping jacks!" (uses the move name).
- Ming shows the move by flipping between the two pose images (`move-<id>-1`, `move-<id>-2`) about every 600ms while the timer runs. Fallback: the move emoji with the existing bounce animation.
- No tap counter. The child should be moving, not reaching for the screen. (If `FLAGS.movementTapCounter` is turned on later, show the existing big count button under Ming.)
- Encouragement line that changes at the halfway point: "Keep going!" then "Almost there!". Text only, no audio.

Delete the separate `JumpingJacks` and `FrogHops` components once this works.

### 5.6 Dance party with Daria (90s)

- `DANCE_SONG_URL: string | null` in config, same pattern as `CHECK_IN_SONG_URL`. The team will supply one of their songs.
- On Start: play the song (if set) and cycle the four Daria poses (`dance-daria-1` to `4`) about every 500ms. Fallback: existing `daria-solo.png` with the wiggle animation.
- On timer end, "I'm done", or unmount: fade the audio out over about 600ms and stop it. Audio must never keep playing on the next screen.
- If audio fails to play, carry on silently with the poses.

### 5.7 Memory cards with Dan (90s)

Rewrite as a solo matching game. Dan is the host, not an opponent. Waiting for a pretend turn wastes most of a 90 second break and adds something extra to track.

- 12 cards, 6 pairs, 4 columns by 3 rows. Pictures: `memory-apple`, `banana`, `strawberry`, `carrot`, `broccoli`, `corn`. Fallback to emojis 🍎 🍌 🍓 🥕 🥦 🌽.
- Tap a card to flip it. Tap a second card.
  - Match: both cards do a small pop, then fade out. Their spaces stay empty so the other cards do not move. Pair counter goes up by 1.
  - No match: both flip back after 900ms.
- Ignore taps while two cards are showing.
- When all 6 pairs are gone, deal a fresh shuffled board after a short pause and keep going until the timer ends.
- Above the grid: "Pairs: 4". One short line from Dan that changes on a match ("You found a pair!"). No losing state, no penalty for misses.
- Each card needs an `aria-label` ("Card 3, face down" or "Card 3, apple").

### 5.8 Painting with Daria: tap to colour (90s)

Replace free drawing with colouring pages.

**Screen:** Daria picture small at the side, one colouring page large in the middle, a row of 8 big colour swatches under it, and a "Next picture" button. The chosen swatch has a clear ring. Instruction with speaker: "Pick a colour. Then tap the picture."

**Pages:** `colour-*.png` from `src/assets/brain-breaks/`. Shuffle the list when the activity starts. "Next picture" moves to the next page. Wrap around at the end.

**How the fill works (canvas flood fill):**
1. Draw the page onto a canvas with a fixed internal size of 900 x 600. Scale it with CSS to fit the screen.
2. On load, clean the art: read the pixels and turn each one pure black or pure white (dark if luminance is under 128). Keep a copy of this as the **line mask**.
3. On tap: convert the pointer position to canvas coordinates (use `getBoundingClientRect` and the 900 x 600 scale). If the tapped pixel is a line in the mask, do nothing.
4. Otherwise run a scanline flood fill from that pixel. A pixel is a boundary if it is a line in the mask. Fill with the chosen colour. Refilling an already coloured area with a new colour must work (compare against the starting pixel's colour, not against white).
5. After filling, grow the fill by 1 pixel under the lines, or redraw the line mask on top, so there is no white fringe along the outlines.
6. Keep the last 5 canvas states in memory for an **Undo** button. Clear them when the page changes.

Use an iterative scanline fill with a stack. Do not use recursion. 540,000 pixels is fine on a tablet.

**Fallback:** if no `colour-*` pages are found, show the existing free-drawing canvas so the break still works.

**If raster fill looks rough with the real art** (gaps in outlines letting colour leak, fuzzy edges), stop and report it instead of patching page by page. The alternative is to build the pages as SVGs with one `<path>` per area and change `fill` on tap, which is exact but means redrawing the pages as vectors.

Nothing is saved or exported. Leaving the screen discards the picture.

---

## 6. Art and audio files

All from the ChatGPT batch file (`storypros-chatgpt-image-batches.md`), batches 13 to 15. Put them in `src/assets/brain-breaks/`. PNG or WebP both need to resolve.

| Used by | Files |
|---|---|
| Choice cards | `break-dan-tictactoe`, `break-ming-jumping-jacks`, `break-daria-dance`, `break-dan-memory`, `break-ming-frog-hop`, `break-daria-paint` |
| Refocus | `break-refocus-dan-daria` |
| Movement | `move-<id>-1`, `move-<id>-2` for each of the five moves |
| Dance | `dance-daria-1` to `dance-daria-4` |
| Memory | `memory-apple`, `banana`, `strawberry`, `carrot`, `broccoli`, `corn` |
| Colouring | `colour-sun-clouds`, `rainbow`, `flower`, `butterfly`, `fish`, `house`, `kite`, `paper-airplane` |

`breakArt.ts` exposes `resolveBreakArt(name): string | null`. It looks for `name.webp`, then `.png`, then `.jpg`, using the same glob approach as `storyImages.ts`. Components always handle `null`.

For the Ming choice card, when the move is not jumping jacks or frog hops, use `move-<id>-2` as the card picture.

Still to come from the team: the check-in song and the dance song. Both are URL constants that default to `null`.

New spoken lines (choose title, card labels, refocus line, pledge line, activity titles) use the device voice through the existing listen hook for now. Recording them in the app voice is a later pass with the existing audio script.

---

## 7. Build phases

### Phase 0: Split the file, change nothing
Move the code into the folder structure in section 4. Same behaviour, same look.
- Check: play both brain breaks in Story 1. All six placeholder activities and "keep going" work exactly as before. `StoryEngine.tsx` has no changes.

### Phase 1: Timer, shell and the return flow
Add `config.ts`, `useBreakTimer`, `BreakShell`, `RefocusStage`. Wrap all six existing activities in `BreakShell` with the right durations. Update the choose stage wording.
- Check: every activity has Start, a visible timer, and "I'm done".
- Check: movement breaks run 60 seconds, the other four run 90.
- Check: at 0 the activity freezes and moves to refocus by itself.
- Check: refocus line plays once, pledge appears after it, button moves to the next phase.
- Check: "keep going" skips straight to the next phase.
- Check: switching tabs pauses the timer.
- Check: closing the story mid-break and reopening resumes at the start of the same brain break (existing checkpoint behaviour, unchanged).

### Phase 2: Art resolver and choice cards
Add `breakArt.ts`. Choice cards and refocus screen use images with fallbacks. Add speaker buttons to cards.
- Check: with an empty `brain-breaks` folder, everything still renders with emojis and existing images.
- Check: dropping a correctly named file in makes it appear with no code change.

### Phase 3: Movement with Ming
Build `MovementBreak`, the `MOVES` list and the rotation rule. Remove `JumpingJacks` and `FrogHops`.
- Check: Story 1 shows jumping jacks at break 1 and frog hops at break 2. Story 2 shows frog hops and push-ups. Story 5 shows run on the spot and jumping jacks.
- Check: card label and activity title always match the move.
- Check: with reduced motion on, Ming shows one still pose.

### Phase 4: Tic-tac-toe and dance
Apply 5.4 and 5.6.
- Check: a child can win tic-tac-toe fairly often. Board resets on its own. Tally shows.
- Check: with no song URL, dance runs silently with no errors. With a test URL, audio stops on timer end, on "I'm done", and when leaving the story.

### Phase 5: Memory cards
Apply 5.7.
- Check: 12 cards in 4 by 3. Matched pairs disappear without the grid shifting. Board re-deals after the sixth pair. Fast tapping cannot open a third card.

### Phase 6: Tap to colour
Apply 5.8.
- Check: tapping an area fills only that area. Tapping a line does nothing. Refilling with another colour works. Undo works. "Next picture" works. No white fringe along lines.
- Check: taps land in the right place on a tablet in both orientations and on a phone.
- Check: with no colouring pages, the free-draw fallback shows.

### Phase 7: Full pass
- Play Stories 1, 2 and 5 from start to finish on a tablet-sized screen and a phone-sized screen.
- Confirm no coins are awarded in brain breaks and the coin total is unchanged by them.
- Confirm nothing from a break is written to storage.
- Confirm the dev phase navigator still jumps to both brain breaks.

---

## 8. Other meeting items (small, separate from the brain breaks)

1. **Vocabulary intro pictures (batches 1 to 11).** No component change expected. `VocabularyIntroPhase` already looks for `vocab-<word>-<feature>` and falls back to the word picture. Add the files to `src/assets/stories/<story-id>/`. Check that `storyImages.ts` picks up `.png`; if it only globs `.webp`, convert the files to WebP instead of changing the resolver. Copy the three shared feeling words into both of their story folders (worried: stories 2 and 5; embarrassed: 8 and 10; confused: 9 and 11).
2. **Story 2 without Dan's mom (batch 12).** Replace the slide files in `src/assets/stories/darias-carnival-ticket/` using the same filenames. No code or JSON change. Sequencing reuses the same files, so it updates too.
3. **First aid picture cue.** In `src/data/optionPictureCues.ts`, the first aid group is `🩹💊🌡️`. Replace the pill with `🧴` so the group reads bandage, cream, thermometer.
4. **Story 5 "worried" sentence.** In `content/story-05-dan-and-darias-treasure-hunt.json`, the correct quiz sentence is about Story 2's ticket. Change it to "Dan and Daria felt worried when the flashlight would not turn on."
5. **Parked by the meeting, do not build:** joke pictures, pictures for the "which sentence" quiz question (trial images only), and the paper airplane activity (saved for rewards).

---

## 9. Decisions to confirm before Phase 3

These are the calls this plan makes where the meeting left things open. Each one is a flag or a small change, so they are cheap to reverse.

| Decision | This plan | Alternative |
|---|---|---|
| Memory game | Solo, Dan cheers | Keep taking turns against Dan |
| Movement | Follow along with Ming, no counting | Keep the tap-to-count button |
| Pledge | Say it out loud, tap the button | Record and play back (nothing saved) |
| Movement rotation | On, five moves by story | Off: always jumping jacks and frog hops |
| Break lengths | 60s movement, 90s the rest | 60s for all |
