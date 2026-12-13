# Story Village review build

The showcase on this branch explores avatars, rewards and group play outside the existing learning journey. It has no links in production navigation. Visit `/showcase` in the app, or use the separate HTML entry point for a stand-alone review without the app shell.

## Run and verify

- Run `npm run dev` and open `/showcase` for the branch version. The existing app shell, including its demo seed, is unchanged.
- Run `npx vite build --config vite.showcase.config.ts --mode village` to build the independent static experience at `dist/showcase/showcase.html`. Serve that directory with the HTML file as entry point. It needs no Supabase settings. This build selects the bundled picture when a Lovable CDN asset is unavailable outside that environment.
- Run `bun test tests`, `npx tsc --noEmit` and `npm run build` to check the tests, types and production bundle.
- The settings button can add demo coins, reduce motion, mute sounds and reset the local showcase. Individual devices can restrict browser storage and narration.

## A walkthrough for review

On desktop choose Showcase tour. On a phone, tap Watch the 40-second tour on the village screen or open Explore and select Tour. Hold a scene, select any number or try the scene. The tour uses a temporary costume and sample progress.

1. Choose features under My avatar. Try on an outfit in Shop and purchase it. Switch away and re-equip it without being charged twice.
2. Tap a path, use the arrow keys or select a doorway. Try a movement, adopt a companion and visit My room. Drag objects or select one and use the arrow keys to move it.
3. Choose a story. The short demo uses the existing six pages and questions, jumping jacks and frog hops. Resume the current story across reloads. The demo keeps one in-progress story at a time.
4. Finish a story, then play with the toy. Replaying can improve the best rating. The 50-coin demo completion grant is issued only once for each story, even with supported answers. The demo star rating uses the six questions. Actual learning results and balances are separate.
5. Explore Adventure park to try any toy without earning it first. Tap the goal, pop the six bubbles, drag the kite or swap puzzle tiles. The other items demonstrate character and prop animations.
6. Visit Clubhouse and select Group of 8 or Guided play. Try hiding guests and adding flowers to Group garden. These are staged interactions with local characters. Reports, invitations, adult authorization, therapist sessions, moderation and networked play have no live service.

## Reuse and scope

The showcase is an exploratory exception to the archived Phase 8 scope on this feature branch. The existing child journey and public playground remain unchanged. All new interface labels are provisional. No story JSON, copy, current rewards, accounts or saved progress services are edited. The online app resolves artwork through the existing CDN-first service. The shared resolver now also exposes a read-only bundled fallback.

- `src/showcase/model.ts` owns the demo catalog, ownership and equipment, one-time reward rules and local storage key.
- `Stage.tsx` drives tap-to-walk, animation timing, reactions, depth and scene transitions. `paint.ts` and `props.ts` draw the characters and props. `Play.tsx` handles direct toy input.
- `Reader.tsx` supplies the short learning route. `Showcase.tsx` contains the navigation, customization and community controls. `Tour.tsx` sequences the presentation without writing the save.
- See [art notes](src/showcase/ART.md) for the six environment plates and [font license](src/showcase/Lexend-LICENSE.txt) for Lexend.

A production integration would need an approved catalog and labels, child-specific saved equipment, a trusted transaction for spending and ownership, a mapping to real completion events, review of child-facing movement and accessibility, and physical device testing. Multiplayer requires its own consent, privacy, moderation and operations design. The showcase does not transmit demo records or connect children.
