# Story Village and Story Room preview

Run the app and open `/showcase`, or build the standalone version with `node_modules/.bin/vite build --config vite.showcase.config.ts --mode village`. Open the emitted `dist/showcase/showcase.html` through a static server.

The new entry points are `#village`, `#room`, `#avatar`, and `#shop`. The previous suite is still at `#showcase`. This route uses separate device storage and makes no changes to child profiles, subscriptions or production balances. Story text and titles come directly from the level 1 story service. The hosted review build uses bundled illustrations so it can also be exported as a standalone file.

## Walkthrough

1. Tap the ground and change direction mid-walk. Tap the central arch, or use Story Room in the dock to skip the walk.
2. Turn using the wall arrows or swipe sideways. Choose a dim door to see why it is closed. Choose a glowing door to see the full cover, hear its title if device speech is available and read. Return to the room and open a second story. Both bookmarks should survive a reload.
3. Finish a story. Its best rating is independent of the 50 spendable preview stars awarded once on first completion. On the default Story path, two unfinished stories are available at a time, plus all completed stories. Replaying can improve a score without generating currency. The story path never requires a particular score.
4. Use the settings to compare first-story-only and all-stories access. These are local simulations. The controls are for design review and do not implement entitlements.
5. The taller avatar starts in a white tee and black runners. Open Hair and Face to try 20 hairstyles, six eye shapes, five iris colours, circular glasses and a wheelchair. The zoom button gives a closer look. The avatar stands still by default. Walking starts only when travelling. Moves and dances stop after two cycles or immediately with Stand. The preview’s brain breaks wait for Play.
6. Open the shop. Moves and Dances each have six choices. Select a tile, then tap Play. In Trails, try Bubbles, Rainbow, Stardust, Hearts, Leaves or Music notes. Bubbles is included. A preview spends no stars. Select or buy a favourite in each category. No trail and No extra clear the equipment immediately. The six Extras include headphones and Storykeeper wings.
7. Return to the village or Story Room. Tap the ground to see the trail follow a walk. Stand and Less motion stop the trail. Use the middle action button for the equipped move and the music note for the dance. A reload should keep the two choices, extra and trail.
8. The preview starts with 100 stars. My clothes holds all purchases. Storykeeper wings cost 450 stars, or can be collected free after all 11 stories so spending early never puts the reward out of reach. Saved purchases of retired actions are refunded once. The wider showcase uses its own balance.
9. Test Less motion and sound settings. Device reduced motion takes priority. Navigation controls provide an alternative to walking. Sound effects start muted.

## Before connecting to child accounts

Resolve each door from the signed-in child's actual access and per-story checkpoints. Confirm whether a path is a suggested reading order or an actual restriction before enabling it for families. Map by story ID when persisting across content changes. Route to the full production reader and reuse its completion events. Keep best score, wallet transactions and owned items separate, make awards idempotent per child and story, and enforce purchases and access server-side. Review the preview labels with the content team. Check animation, narration and tap targets on physical phones and tablets with readers before release.
