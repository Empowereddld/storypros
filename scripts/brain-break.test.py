"""Run with python scripts/brain-break.test.py <local port> against a local preview.

Use a disposable preview child. Block all writes and external requests, including
hosted videos. Exercise both check-ins, their activities and the next sections.
"""
import hashlib
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = "dan-and-the-paper-cut"
URL = BASE + "/story/" + STORY
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY}"
SIZES = [(320, 568), (390, 844), (844, 390), (768, 1024), (1024, 768)]
expect.set_options(timeout=15_000)


def local_only(route):
    req = route.request
    if (req.method in ("GET", "HEAD") and req.url.startswith(BASE + "/")
            and not urlsplit(req.url).path.startswith(("/api/", "/_server", "/__l5e/"))):
        return route.continue_()
    route.abort()


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block")
        page.set_default_timeout(15_000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/*", local_only)
        page.add_init_script("""window.awards = []; window.clips = [];
          window.addEventListener("storypros:coin-earned", e => awards.push(e.detail));
          const play = HTMLAudioElement.prototype.play;
          HTMLAudioElement.prototype.play = function(...args) {
            this.addEventListener('ended', () => window.lastEnd = performance.now(), {once: true});
            this.addEventListener('playing', () => {
              window.questionGap = performance.now() - window.lastEnd;
              clips.push(this.currentSrc);
            }, {once: true});
            return play.apply(this, args);
          };""")

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def tap(name):
            button(name).tap()

        def checkpoint():
            return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

        def resume(phase=5):
            page.evaluate("""([key,childId,storyId,phaseIndex]) =>
              localStorage.setItem(key, JSON.stringify({childId,storyId,phaseIndex,
                phaseResults: [], savedAt: new Date().toISOString()}))
            """, [KEY, CHILD, STORY, phase])
            page.goto(URL, wait_until="domcontentloaded")
            tap("Keep going")

        def stage(name, phase=5):
            expect(page.locator(".gb-viewport")).to_have_attribute("data-stage", name)
            assert checkpoint()["phaseIndex"] == phase
            assert page.evaluate("awards") == []

        def fit(*names):
            for width, height in SIZES:
                page.set_viewport_size({"width": width, "height": height})
                for name in names:
                    expect(button(name)).to_be_in_viewport(ratio=1)
                assert page.locator(".gb-viewport").evaluate("el => el.scrollWidth <= el.clientWidth")

        def hear(text, manual=True):
            # Recorded narration is addressed by the spoken text in storyAudio.ts.
            key = hashlib.sha1(text.encode()).hexdigest()[:16]
            if manual:
                tap("Listen: " + text)
            page.wait_for_function("key => clips.some(src => src.includes(key))", arg=key)

        def quiet_time(phase, origin):
            destination = "Story Words" if phase == 5 else "Joke Time"
            cue = f"Take your time. You can look away. We’ll wait. Tap “I’m ready” to go to {destination}."
            if origin == "pick":
                action, back = "Quiet Time", "Back to break choices"
                hear("Quiet Time. Rest here.")
                stage("pick", phase)
            else:
                action, back = "I need more time", "Back to ready check"
            saved = checkpoint()
            count = page.evaluate("clips.length")
            tap(action)
            stage("quiet", phase)
            expect(page.get_by_role("heading", name="Quiet Time", exact=True)).to_be_visible()
            expect(page.get_by_text("You can look away. We’ll wait.", exact=True)).to_be_visible()
            expect(page.get_by_text(f"Up next · {destination}", exact=True)).to_be_visible()
            rest = page.locator(".guided-break")
            expect(rest.get_by_role("progressbar")).to_have_count(0)
            expect(rest.get_by_role("button")).to_have_count(3)
            fit(back, "Listen: " + cue, "I’m ready")
            page.clock.fast_forward(180_000)
            stage("quiet", phase)
            assert page.evaluate("clips.length") == count
            hear(cue)
            assert page.evaluate("clips.length") == count + 1
            tap(back)
            stage(origin, phase)
            assert checkpoint() == saved
            tap(action)
            stage("quiet", phase)

        def story_words(action):
            tap(action)
            expect(page.get_by_role("heading", name="Story Words", exact=True)).to_be_visible()
            expect(page.get_by_text("Let’s learn three words.", exact=True)).to_be_visible()
            for name in ("Listen to Dan", "Hear bandage", "Hear paper airplane", "Hear calm", "Start"):
                expect(button(name)).to_be_visible()
            result = checkpoint()
            assert result["phaseIndex"] == 6
            assert [r["phase"] for r in result["phaseResults"]] == ["brain-break"]
            assert result["phaseResults"][0]["attempts"] == []
            assert page.evaluate("awards") == []

        def jumping_jacks():
            ming = page.locator(".ming-jacks")
            timer = ming.get_by_role("progressbar")
            stage("movement")
            expect(ming).to_have_attribute("data-scene", "hello")
            fit("Watch Ming")
            hear("Let’s do jumping jacks together! Watch me first.", manual=False)
            tap("Watch Ming")
            fit("Show me again", "Start")
            for cue in ("Feet apart. Arms up.", "Feet together. Arms down.",
                        "You can jump, move just your arms, or watch."):
                hear(cue, manual=False)
            # Demonstration and replay must leave the full minute for moving.
            tap("Show me again")
            expect(ming).to_have_attribute("data-scene", "demo")
            expect(timer).to_have_count(0)
            tap("Start")
            expect(ming).to_have_attribute("data-scene", "space")
            hear("Find a little space.", manual=False)
            tap("I’m ready")
            expect(ming).to_have_attribute("data-scene", "move")
            fit("Pause", "I’m done")
            expect(timer).to_have_attribute("aria-valuemax", "60")
            video = ming.locator("video")
            assert urlsplit(video.get_attribute("src")).path.endswith(".mp4")
            assert video.evaluate("v => v.muted && v.loop && v.playsInline")
            tap("Pause")
            expect(ming).to_have_attribute("data-scene", "pause")
            hear("Take your time!", manual=False)
            remaining = timer.get_attribute("aria-valuenow")
            page.clock.fast_forward(61_000)
            expect(ming).to_have_attribute("data-scene", "pause")
            expect(timer).to_have_attribute("aria-valuenow", remaining)
            tap("Resume")
            expect(ming).to_have_attribute("data-scene", "move")
            page.clock.fast_forward(61_000)
            expect(ming).to_have_attribute("data-scene", "breath")
            for cue in ("Let’s slow down. Take a deep breath with me.", "Breathe in.",
                        "Breathe out.", "Nice and easy."):
                hear(cue, manual=False)
            fit("Continue", "One more breath")
            stage("movement")
            tap("One more breath")
            expect(button("Continue")).to_have_count(0)
            tap("Skip this breath")

        def dance_and_freeze():
            daria = page.locator(".daria-dance")
            stage("dance")
            fit("Watch Daria")
            tap("Watch Daria")
            tap("Skip demo")
            fit("Show me again", "Start")
            tap("Show me again")
            expect(daria).to_have_attribute("data-scene", "demo")
            page.clock.fast_forward(16_000)
            expect(daria).to_have_attribute("data-scene", "choice")
            tap("Start")
            fit("Pause", "I’m done")
            video = daria.locator("video")
            assert video.evaluate("v => v.muted && v.loop && v.playsInline && !!v.poster")
            # A playing event alone doesn't prove playback advances. Check actual
            # media time even when the local server lacks HTTP Range support.
            page.wait_for_function("""() => {
                const game = document.querySelector(".daria-dance");
                return game.querySelector("video")?.currentTime > 0.4 &&
                       game.querySelector("audio")?.currentTime > 0.4;
            }""", timeout=6000)
            tap("Pause")
            assert daria.evaluate("el => [...el.querySelectorAll('audio,video')].every(m => m.paused)")
            page.clock.fast_forward(60_000)
            expect(daria).to_have_attribute("data-scene", "round1")
            tap("Resume")
            for number in (1, 2, 3):
                expect(daria).to_have_attribute("data-scene", f"round{number}")
                expect(daria.get_by_text("Dance!", exact=True)).to_be_visible()
                page.clock.fast_forward(9_800)
                expect(daria.get_by_text("Freeze!", exact=True)).to_be_visible()
                page.clock.fast_forward(4_400)
            expect(daria).to_have_attribute("data-scene", "stretch")
            expect(button("Skip stretch")).to_be_visible()
            page.clock.fast_forward(20_000)
            fit("Continue", "Stretch again")
            stage("dance")
            tap("Continue")

        page.goto(BASE + "/login", wait_until="domcontentloaded")
        button("Admin shortcuts").wait_for()
        page.evaluate("""() => {
          localStorage.setItem('storypros_workspace_session', JSON.stringify({role:'parent'}));
          localStorage.setItem('storypros_workspace_seeded_preview-workspace', 'true');
        }""")
        resume()
        stage("check")
        first = [
            "You’ve been working really hard!",
            "Sometimes my brain gets tired, and it gets harder to listen and think.",
            "A little break can help your brain rest and get ready to learn again!",
            "What does your brain need?",
        ]
        for i, prompt in enumerate(first):
            hear(prompt, manual=False)
            expect(page.locator(".gb-check h2")).to_contain_text(prompt)
            assert page.evaluate("clips.length") == i + 1
        assert page.evaluate("questionGap") >= 650
        tap("Listen again")
        expect(page.locator(".gb-check h2")).to_contain_text(first[0])
        tap("Automatic voice prompts")
        count = page.evaluate("clips.length")
        for prompt in first[1:]:
            tap("Next")
            expect(page.locator(".gb-check h2")).to_contain_text(prompt)
        assert page.evaluate("clips.length") == count
        tap("Read again")
        expect(page.locator(".gb-check h2")).to_contain_text(first[0])
        hear("I need a break")
        hear("I’m ready to keep going")
        stage("check")
        fit("I’m ready to keep going", "I need a break")
        tap("I need a break")
        stage("pick")
        assert len(page.evaluate("clips")) == count + 2
        hear("Pick a break")
        games = ["Tic-tac-toe with Dan", "Jumping jacks with Ming", "Dance & Freeze with Daria"]
        fit(*games, "Quiet Time", "Listen: Quiet Time. Rest here.")
        for name in games:
            hear(name)
            stage("pick")
        tap(games[0])
        tap("Back to break choices")
        stage("pick")
        # Two immediate taps at the same position are protected as a double-tap.
        button("Back to check-in").press("Enter")
        stage("check")
        expect(page.locator(".gb-check h2")).to_have_text(first[-1])
        story_words("I’m ready to keep going")

        page.clock.install()
        resume()
        tap("I need a break")
        quiet_time(5, "pick")
        story_words("I’m ready")

        for i, name in enumerate(games):
            resume()
            tap("I need a break")
            tap(name)
            if i == 0:
                fit("Let’s play!")
                hear("Want to play tic-tac-toe with me?", manual=False)
                hear("You’re X. I’m O.", manual=False)
                hear("Get three Xs in a line to win!", manual=False)
                tap("Let’s play!")
                stage("tictactoe")
                fit("I’m done")
                expect(page.locator(".guided-break").get_by_role("progressbar")).to_have_count(0)
                hear("Your turn! Tap an empty square.", manual=False)
                tap("Square 5")
                expect(button("Square 5, X")).to_be_visible()
                expect(button("Square 1")).to_be_disabled()
                circles = page.locator('.ttt-tile[data-mark="O"]')
                expect(circles).to_have_count(0)
                hear("Hmm, my turn!", manual=False)
                expect(circles).to_have_count(1)
                expect(page.locator('.ttt-tile[aria-disabled="false"]')).to_have_count(7)
                tap("I’m done")
            elif i == 1:
                jumping_jacks()
            else:
                dance_and_freeze()
            stage("ready")
            hear("Ready to keep going?", manual=False)
            if i == 0:
                hear("I’m ready")
                hear("I need more time")
                fit("I’m ready", "I need more time")
                quiet_time(5, "ready")
                tap("Back to ready check")
                stage("ready")
                button("Quit story").press("Enter")
                page.wait_for_url(BASE + "/library")
                assert checkpoint()["phaseIndex"] == 5
                page.goto(URL, wait_until="domcontentloaded")
                tap("Keep going")
                stage("check")
                story_words("I’m ready to keep going")
                continue
            if i == 2:
                tap("I need more time")
                stage("quiet")
            story_words("I’m ready")

        def joke(action):
            tap(action)
            expect(page.get_by_role("heading", name="Joke Time", exact=True)).to_be_visible()
            expect(button("Tell me the joke")).to_be_visible()
            result = checkpoint()
            assert result["phaseIndex"] == 12
            assert [r["phase"] for r in result["phaseResults"]] == ["brain-break-2"]
            assert result["phaseResults"][0]["attempts"] == []
            assert page.evaluate("awards") == []

        resume(11)
        stage("check", 11)
        expect(button("Skip song")).to_have_count(0)
        for prompt in ("Let’s check in with your brain again.", "How are you feeling?", "What do you need?"):
            hear(prompt, manual=False)
            expect(page.locator(".gb-check h2")).to_contain_text(prompt)
        fit("I’m ready to keep going", "I need a break")
        joke("I’m ready to keep going")

        def frog_hops():
            ming = page.locator(".ming-frogs")
            timer = ming.get_by_role("progressbar")
            fit("Watch Ming")
            hear("Let’s hop like frogs! Watch me first.", manual=False)
            tap("Watch Ming")
            fit("Show me again", "Next")
            hear("Bend your knees.", manual=False)
            tap("Show me again")
            expect(ming).to_have_attribute("data-scene", "demo")
            tap("Next")
            fit("Hop with me", "Sit and tap", "Just watch")
            tap("Hop with me")
            fit("Start", "Choose again")
            # The demonstration is untimed, and only Start begins the movement.
            page.clock.fast_forward(35_000)
            expect(ming).to_have_attribute("data-scene", "space")
            expect(timer).to_have_count(0)
            tap("Start")
            fit("Pause", "I’m done")
            expect(ming.get_by_role("img", name="Ming hops on a lily pad.")).to_be_visible()
            tap("Pause")
            fit("Resume", "I’m done", "Choose again")
            remaining = timer.get_attribute("aria-valuenow")
            assert 0 < float(remaining) <= 31
            page.clock.fast_forward(35_000)
            expect(ming).to_have_attribute("data-scene", "pause")
            expect(timer).to_have_attribute("aria-valuenow", remaining)
            tap("Resume")
            expect(ming).to_have_attribute("data-scene", "move")
            tap("Pause")
            tap("Choose again")
            tap("Sit and tap")
            expect(ming.get_by_role("img", name="Ming sits and taps his feet.")).to_be_visible()
            tap("Start")
            page.clock.fast_forward(25_000)
            expect(ming).to_have_attribute("data-scene", "move")
            page.clock.fast_forward(6_000)
            expect(ming).to_have_attribute("data-scene", "breath")
            stage("movement", 11)
            page.clock.fast_forward(20_000)
            fit("Continue", "One more breath")
            tap("One more breath")
            expect(button("Skip this breath")).to_be_visible()
            page.clock.fast_forward(20_000)
            tap("Continue")

        def memory_cards():
            game = page.locator(".dan-memory")
            cards = game.locator('button[aria-label^="Card "]')
            up = game.locator('button[aria-label^="Card "][aria-pressed="true"]')
            fit("Watch Dan", "Start")
            tap("Watch Dan")
            tap("Show me again")
            tap("Start")
            fit("Help me", "I’m done")
            expect(game.get_by_role("progressbar", name="Break time left")).to_have_count(0)
            expect(cards).to_have_count(6)
            pairs = {}
            for i, card in enumerate(cards.all()):
                expect(card).to_have_attribute("aria-label", f"Card {i + 1}, face down")
                picture = card.locator("img").get_attribute("src")
                pairs.setdefault(picture, []).append(i)
            assert sorted(map(len, pairs.values())) == [2, 2, 2]

            # Different pictures turn back over, leaving the same board to try again.
            first, second, _ = pairs.values()
            cards.nth(first[0]).tap()
            cards.nth(second[0]).tap()
            expect(up).to_have_count(2)
            expect(up).to_have_count(0)
            expect(game.get_by_text("0 of 3 pairs", exact=True)).to_be_visible()
            for count, (a, b) in enumerate(pairs.values(), 1):
                cards.nth(a).tap()
                if count == 2:
                    # Watch Dan again mid-turn. The match and first card must survive
                    # both the example and a pause longer than the old 90-second timer.
                    tap("Help me")
                    fit("Show me again", "Back to cards")
                    tap("Show me again")
                    tap("Back to cards")
                    page.clock.fast_forward(180_000)
                    stage("memory", 11)
                    expect(game.get_by_text("1 of 3 pairs", exact=True)).to_be_visible()
                    expect(cards.nth(a)).to_have_attribute("aria-pressed", "true")
                    expect(up).to_have_count(3)
                cards.nth(b).tap()
                expect(game.get_by_text(f"{count} of 3 pairs", exact=True)).to_be_visible()
                expect(cards).to_have_count(6)
                expect(up).to_have_count(count * 2)
                for index in (a, b):
                    expect(cards.nth(index)).to_have_attribute("aria-disabled", "true")
            expect(game.get_by_text("You found all 3 pairs!", exact=True)).to_be_visible()
            fit("Play again", "I’m done")
            tap("Play again")
            expect(game.get_by_text("0 of 3 pairs", exact=True)).to_be_visible()
            expect(cards).to_have_count(6)
            expect(up).to_have_count(0)
            tap("I’m done")

        def painting():
            game = page.locator(".daria-paint")
            wing = game.locator('#sheet [data-part="leftWing"]')
            expect(game).to_have_attribute("data-scene", "hello")
            fit("Watch Daria", "Let’s paint!")
            tap("Watch Daria")
            fit("Show me again", "Let’s paint!")
            tap("Show me again")
            # The demo and choosing a page do not use up painting time.
            page.clock.fast_forward(95_000)
            expect(game).to_have_attribute("data-scene", "demo")
            tap("Let’s paint!")
            fit("Big Shapes", "More Details", "Butterfly", "More pictures")
            expect(button("Big Shapes")).to_have_attribute("aria-pressed", "true")
            page.clock.fast_forward(95_000)
            tap("Butterfly")
            expect(game.get_by_role("progressbar")).to_have_count(0)
            fit("Pictures", "Undo", "I’m done")
            expect(button("Undo")).to_be_disabled()
            expect(wing).to_have_attribute("fill", "#fff")
            wing.press("Enter")
            simple_colour = wing.get_attribute("fill")
            assert simple_colour != "#fff"

            # Both butterflies share a part name, but not paint or undo history.
            tap("Pictures")
            tap("More Details")
            tap("Butterfly")
            expect(wing).to_have_attribute("fill", "#fff")
            expect(button("Undo")).to_be_disabled()
            game.locator(".dot").nth(1).tap()
            wing.press("Space")
            detail_colour = wing.get_attribute("fill")
            assert detail_colour not in ("#fff", simple_colour)
            tap("Pictures")
            tap("Big Shapes")
            tap("Butterfly")
            expect(wing).to_have_attribute("fill", simple_colour)
            tap("Undo")
            expect(wing).to_have_attribute("fill", "#fff")
            tap("Pictures")
            tap("More Details")
            tap("Butterfly")
            expect(wing).to_have_attribute("fill", detail_colour)

            # Check in without completing the story phase or losing the drawing.
            page.clock.fast_forward(91_000)
            expect(game).to_have_attribute("data-scene", "check")
            stage("paint", 11)
            fit("Keep painting", "I’m done")
            tap("Keep painting")
            expect(wing).to_have_attribute("fill", detail_colour)
            page.clock.fast_forward(60_000)
            expect(game).to_have_attribute("data-scene", "paint")
            tap("I’m done")
            expect(game).to_have_attribute("data-scene", "end")
            fit("Keep painting", "Save my picture", "I’m finished")
            stage("paint", 11)
            tap("I’m finished")

        activities = {
            "memory": "Memory Cards with Dan",
            "movement": "Frog hops with Ming",
            "paint": "Painting with Daria",
        }
        resume(11)
        tap("I need a break")
        stage("pick", 11)
        fit(*activities.values(), "Quiet Time", "Listen: Quiet Time. Rest here.")
        for name in activities.values():
            expect(button("Listen: " + name)).to_be_visible()
        tap(activities["memory"])
        tap("Back to break choices")
        stage("pick", 11)
        quiet_time(11, "pick")
        joke("I’m ready")

        for activity, name in activities.items():
            resume(11)
            tap("I need a break")
            tap(name)
            stage(activity, 11)
            if activity == "memory":
                memory_cards()
            elif activity == "movement":
                frog_hops()
            else:
                painting()
            stage("ready", 11)
            expect(page.get_by_role("heading", name="Ready for the joke?", exact=True)).to_be_visible()
            expect(button("I said it. Let's go!")).to_have_count(0)
            fit("I’m ready", "I need more time")
            if activity == "paint":
                quiet_time(11, "ready")
            joke("I’m ready")

        assert not errors, errors
        browser.close()
        print("Both Brain Breaks, six activities, quiet time, audio and checkpoints passed.")


if __name__ == "__main__":
    main()
