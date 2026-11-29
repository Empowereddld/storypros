# Approved StoryPros artwork

The user approved all completed artwork batches for installation on November 29, 2026. The adjacent `approved-batches-2026-11-29.json` records the 138 installed files, SHA-256 checksums, dimensions, and exact source mappings.

## Installed artwork

| Area | Images | Location |
| --- | ---: | --- |
| Vocabulary Quiz sentence choices, Batches 9–19 | 99 | `src/assets/stories/<story.id>/quiz-*.webp` |
| Brain breaks, final Batch 8 asset package | 35 | `src/assets/brain-breaks/` |
| Approved joke replacements | 4 | Existing story joke filenames |

The brain-break package contains 27 activity/character images and eight colouring pages. The Batch 7 and Batch 8 archives contain identical artwork; the final Batch 8 package was installed once.

The four joke replacements are the two field meanings in **Dan Joins the Game**, the empty-seat meaning in **Dan’s Lunchroom Moment**, and the instruction-step meaning in **Daria Asks Again**. The other existing joke illustrations remain in place.

## Vocabulary Quiz integration

`VocabularyQuizPhase.tsx` resolves artwork only for the existing “Which sentence…” questions. The filename convention is:

```text
quiz-<word-slug>-q<vocabulary-index>-<option-id>.webp
```

The vocabulary index is one-based (q1, q2, q3). It is not the question’s position within the word’s quiz. The manifest records both values and the exact answer text/correctness. All three choices receive artwork. Missing files or failed image requests keep the existing emoji or letter cue. The image is decorative to assistive technology because the adjacent answer text already names the choice.

Story artwork continues through `src/services/storyImages.ts`. Existing CDN asset pointers retain precedence over bundled images, including all six carnival slide overrides. Brain-break images live directly in the flat `src/assets/brain-breaks/` folder used by `breakArt.ts`.

## Scope and verification

Story wording, answer order, correct-answer flags, audio controls, scoring, Sentence Builder, brain-break timing, and phase order were not changed. No song audio was added; that remains a separate approved-audio task.

Installation checks verified all 33 sentence questions and 99 choices against the approved packages; all 138 installed image hashes and formats; 27 brain-break image stems plus eight colouring pages; and the four joke meanings. TypeScript validation and the production build passed. Dependencies were installed using the existing Bun lockfile with `--frozen-lockfile`; no dependency or lockfile changes are part of this update.

Publishing the live app is a separate step through the existing Lovable project linked in the repository’s main README. Review the synced commit there before publishing and checking the live screens.
