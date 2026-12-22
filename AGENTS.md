# Architecture rules

- Editor dashboard shortcuts use a preview-host-gated local workspace session, never real account credentials or cloud authorization; this supports no-login editing without weakening published account protection.

- The public playground reuses the story brain-break activities without story phases or progress tracking; this keeps game controls consistent and allows signed-out play.

- Resolve story artwork through `src/services/storyImages.ts`, with CDN asset pointers overriding matching bundled filenames so replacements propagate to reading, sequencing, and retelling together.- Keep brain-break movements fixed per break (break 1 jumping jacks, break 2 frog hops) rather than rotating by story; the user named those activities for every story.
- Brain-break movement and dance screens play the looping character videos (CDN asset pointers in src/assets/brain-breaks/videos), falling back to pose pictures; videos are muted so the break's own audio stays in control.
