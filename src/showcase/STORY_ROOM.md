# Story Village and Story Room preview

Run the app and open `/showcase`, or build the standalone version with `node_modules/.bin/vite build --config vite.showcase.config.ts --mode village`. Open the emitted `dist/showcase/showcase.html` through a static server.

The new entry points are `#village`, `#room`, `#avatar`, and `#shop`. The previous suite is still at `#showcase`. This route uses separate device storage and makes no changes to child profiles, subscriptions or production balances. Story text and titles come directly from the level 1 story service. The hosted review build uses bundled illustrations so it can also be exported as a standalone file.

## Walkthrough

1. Tap the ground and change direction mid-walk. Tap the central arch, or use Story Room in the dock to skip the walk.
2. Turn using the wall arrows or swipe sideways. Choose a dim door to see why it is closed. Choose a glowing door to see the full cover, hear its title if device speech is available and read. Return to the room and open a second story. Both bookmarks should survive a reload.
3. Finish a story. Its best rating is independent of the 50 spendable preview stars awarded once on first completion. On the default Story path, two unfinished stories are available at a time, plus all completed stories. Replaying can improve a score without generating currency. The story path never requires a particular score.
4. Use the settings to compare first-story-only and all-stories access. These are local simulations. The controls are for design review and do not implement entitlements.
5. Compare the three builds in motion. Apply a Dan or Daria style, then change hair and face details. These are original procedural characters that borrow proportions and styling cues from the story illustrations. They use the same joint and clothing system in the village, in the shop and during movement breaks.
6. Try clothing or a move. The preview starts with 100 stars. Only Buy & wear deducts stars. Choose My clothes to re-equip owned items. The original suite has its own separate balance.
7. Test Less motion and sound settings. Device reduced motion takes priority. Navigation controls provide an alternative to walking. Sound effects start muted.

## Before connecting to child accounts

Resolve each door from the signed-in child's actual access and per-story checkpoints. Confirm whether a path is a suggested reading order or an actual restriction before enabling it for families. Map by story ID when persisting across content changes. Route to the full production reader and reuse its completion events. Keep best score, wallet transactions and owned items separate, make awards idempotent per child and story, and enforce purchases and access server-side. Review the preview labels with the content team. Check animation, narration and tap targets on physical phones and tablets with readers before release.
