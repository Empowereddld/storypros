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
        games = ["Tic-tac-toe with Dan", "Jumping jacks with Ming", "Dance party with Daria"]
        fit(*games)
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

        for i, name in enumerate(games):
            resume()
            tap("I need a break")
            tap(name)
            start = "Let’s play!" if i == 0 else "Start"
            done = "I’m done" if i == 0 else "I'm done"
            fit(start)
            if i == 0:
                hear("Want to play tic-tac-toe with me?", manual=False)
                hear("You’re X. I’m O.", manual=False)
                hear("Get three Xs in a line to win!", manual=False)
            if i == 1:
                hear("Let's do jumping jacks!")
            tap(start)
            stage(["tictactoe", "movement", "dance"][i])
            fit(done)
            if i == 0:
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
            else:
                video = page.locator(".guided-break video")
                assert video.get_attribute("src").endswith(
                    "ming_jumping_jacks.mp4" if i == 1 else "daria_dancing.mp4")
                assert video.evaluate("v => v.muted && v.loop && !!v.poster")
            if i == 1:
                # Let the real countdown tick past the end of the minute.
                page.evaluate("() => { const now = Date.now; Date.now = () => now() + 61000 }")
            else:
                tap(done)
            stage("ready")
            hear("Ready to keep going?", manual=False)
            if i == 0:
                hear("I’m ready")
                hear("I need more time")
                fit("I’m ready", "I need more time")
                count = page.evaluate("clips.length")
                tap("I need more time")
                stage("quiet")
                page.clock.install()
                page.clock.fast_forward(180_000)
                stage("quiet")
                assert page.evaluate("clips.length") == count
                fit("I’m ready")
                hear("Take your time.")
                tap("Quit story")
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

        activities = {
            "memory": "Memory cards with Dan",
            "movement": "Frog hops with Ming",
            "paint": "Painting with Daria",
        }
        resume(11)
        tap("I need a break")
        stage("pick", 11)
        fit(*activities.values(), "Quiet time")
        for name in (*activities.values(), "Quiet time"):
            expect(button("Listen: " + name)).to_be_visible()
        tap(activities["memory"])
        tap("Back to break choices")
        stage("pick", 11)
        # The whole-story progress bar stays mounted, including during quiet time.
        timer = page.locator(".guided-break").get_by_role("progressbar")
        tap("Quiet time")
        stage("quiet", 11)
        expect(timer).to_have_count(0)
        page.clock.fast_forward(180_000)
        stage("quiet", 11)
        fit("I’m ready")
        joke("I’m ready")

        for activity, name in activities.items():
            resume(11)
            tap("I need a break")
            tap(name)
            stage(activity, 11)
            fit("Start")
            tap("Start")
            expect(timer).to_be_visible()
            fit("I'm done")
            if activity == "memory":
                cards = page.locator('button[aria-label^="Card "]')
                expect(cards).to_have_count(6)
                pairs = {}
                for card in cards.all():
                    picture = card.locator("img").get_attribute("src")
                    pairs.setdefault(picture, []).append(card.get_attribute("aria-label"))
                assert len(pairs) == 3
                for remaining, (a, b) in zip([4, 2, 0], pairs.values()):
                    tap(a)
                    expect(page.locator('button[aria-label^="Card "][aria-pressed="true"]')).to_have_count(1)
                    tap(b)
                    expect(cards).to_have_count(remaining)
                tap("Play again")
                expect(cards).to_have_count(6)
            elif activity == "movement":
                expect(page.locator(".break-play-area video, .break-play-area img")).to_be_visible()
                # Reach the end of the minute even when only Ming's pose is available.
                page.evaluate("() => { const now = Date.now; Date.now = () => now() + 61000 }")
            else:
                expect(page.locator(".guided-break canvas")).to_be_visible()
            if activity != "movement":
                tap("I'm done")
            stage("ready", 11)
            expect(page.get_by_role("heading", name="Ready for the joke?", exact=True)).to_be_visible()
            expect(button("I said it. Let's go!")).to_have_count(0)
            fit("I’m ready", "I need more time")
            if activity == "paint":
                tap("I need more time")
                stage("quiet", 11)
                page.clock.fast_forward(180_000)
                stage("quiet", 11)
            joke("I’m ready")

        assert not errors, errors
        browser.close()
        print("Both Brain Breaks, six activities, quiet time, audio and checkpoints passed.")


if __name__ == "__main__":
    main()
