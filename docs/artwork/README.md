# Story Pros illustration guide

## Dan and Daria at 11

Use the approved illustrations from **The Sandcastle and the Wave** as the source for future stories and activities. Open the actual reference images alongside each new scene.

- [Walking on the beach](../../src/assets/stories/the-sandcastle-and-the-wave/slide-01.webp) shows both children from head to toe. Match their relative heights, longer legs, head size and build. Keep Dan’s swept brown hair and dark square glasses, and Daria’s rounded, shoulder-length curls.
- [The broken sandcastle](../../src/assets/stories/the-sandcastle-and-the-wave/slide-04.webp) shows both faces up close. Change the expression with the story while keeping their features, skin tones and age consistent.
- [Choosing a new spot](../../src/assets/stories/the-sandcastle-and-the-wave/slide-05.webp) shows their standing proportions and how a gesture can explain an idea. Dan wears a white T-shirt and brown trousers. Daria wears a yellow T-shirt and dark jeans. Both wear white trainers.

Read all six lines in the current story JSON before illustrating. Keep the important object, action and emotion easy to see at thumbnail size. Check that hands, props and any visible clues stay consistent between pages. Keep words and answer cues out of the art.

## Expressions and comprehension

Read the pictures once with the words covered. Can you tell what changed, how the child might feel and what they do next? Check the face, posture and the object they’re looking at together. A child can show a feeling in more than one way.

- Follow the timing of the sentence. Daria is still worried when she asks for help with her wet ticket. Dan explicitly smiles when he asks to join the soccer game.
- Use context to distinguish feelings. Dan looks up at the stuck kite and grips the string in frustration. At lunch he lowers his gaze towards the tray when he feels embarrassed.
- Check the supporting characters too. One child laughs at recess. In the lunchroom a child explains that a seat is saved. Keep these events distinct in the quiz pictures and example sentences.
- Check the small answer pictures as well as the full pages. Leave the eyes, eyebrows and hands visible when Story Clues are on. Keep feeling words intact beside their pictures.

## Review in the app

Verify the reader, sequencing strip and retell pictures together. Inspect Story Clues and the answer crops for **Dan and the Paper Cut** on a narrow phone and a tablet. Keep each activity sheet’s original grid and cell order, including Rhyme Time, Your Turn and Tic-tac-toe. Check the separate pose images for Dance & Freeze with video playback unavailable.

Story artwork resolves through `src/services/storyImages.ts`. A matching `.asset.json` takes precedence over a bundled file. The six old carnival pointers were retired so the reader, sequencing and retell all receive the updated WebPs. Brain-break illustrations use `breakArt.ts`.

Check narrow covers in the Story Portal and the progress view. The `covers` map in the same service controls framing in both places. The puzzle and treasure hunt use scene two for the cover to keep both faces visible. This does not change the reading order.

## Historical installation record

The user approved all completed artwork batches for installation on November 29, 2026. The adjacent `approved-batches-2026-11-29.json` records the 138 installed files, SHA-256 checksums, dimensions, and exact source mappings.

### Installed artwork on November 29

| Area | Images | Location |
| --- | ---: | --- |
| Vocabulary Quiz sentence choices, Batches 9–19 | 99 | `src/assets/stories/<story.id>/quiz-*.webp` |
| Brain breaks, final Batch 8 asset package | 35 | `src/assets/brain-breaks/` |
| Approved joke replacements | 4 | Existing story joke filenames |

The brain-break package contains 27 activity/character images and eight colouring pages. The Batch 7 and Batch 8 archives contain identical artwork; the final Batch 8 package was installed once.

The four joke replacements are the two field meanings in **Dan Joins the Game**, the empty-seat meaning in **Dan’s Lunchroom Moment**, and the instruction-step meaning in **Daria Asks Again**. The other existing joke illustrations remain in place.

### Vocabulary Quiz integration

`VocabularyQuizPhase.tsx` resolves artwork only for the existing “Which sentence…” questions. The filename convention is:

```text
quiz-<word-slug>-q<vocabulary-index>-<option-id>.webp
```

The vocabulary index is one-based (q1, q2, q3). It is not the question’s position within the word’s quiz. The manifest records both values and the exact answer text/correctness. All three choices receive artwork. Missing files or failed image requests keep the existing emoji or letter cue. The image is decorative to assistive technology because the adjacent answer text already names the choice.

### Scope and verification of the November installation

Story wording, answer order, correct-answer flags, audio controls, scoring, Sentence Builder, brain-break timing, and phase order were not changed. No song audio was added; that remains a separate approved-audio task.

Installation checks verified all 33 sentence questions and 99 choices against the approved packages; all 138 installed image hashes and formats; 27 brain-break image stems plus eight colouring pages; and the four joke meanings. TypeScript validation and the production build passed. Dependencies were installed using the existing Bun lockfile with `--frozen-lockfile`; no dependency or lockfile changes are part of this update.

Publishing the live app is a separate step through the existing Lovable project linked in the repository’s main README. Review the synced commit there before publishing and checking the live screens.
