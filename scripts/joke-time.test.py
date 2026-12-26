"""Exercise both Joke Time paths with a disposable child on a local preview.

Run with python scripts/joke-time.test.py <port>. Only local GET/HEAD requests are allowed.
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
QUESTION = "Did your bandage stick?"
SURPRISE = "So did the stick!"
REPLY = "Yep! " + SURPRISE
SIZES = [(320, 568), (375, 667), (390, 844), (844, 390), (768, 1024), (1024, 768)]


def local_only(route):
    req = route.request
    if (req.method in ("GET", "HEAD") and req.url.startswith(BASE + "/")
            and not urlsplit(req.url).path.startswith(("/api/", "/_server", "/__l5e/"))):
        return route.continue_()
    route.abort()


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        errors = []
        for explain in (True, False):
            page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block")
            page.set_default_timeout(15_000)
            page.route("**/*", local_only)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.add_init_script("""window.awards = []; window.clips = []; window.voices = [];
              window.addEventListener("storypros:coin-earned", e => awards.push(e.detail.amount));
              const play = HTMLAudioElement.prototype.play;
              HTMLAudioElement.prototype.play = function(...args) {
                voices.push(this);
                this.addEventListener("playing", () => clips.push(this.currentSrc), {once: true});
                return play.apply(this, args);
              };""")

            def button(name):
                return page.get_by_role("button", name=name, exact=True)

            def checkpoint():
                return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

            def hear(text, manual=True):
                if manual:
                    # The same button stops an active line before it becomes replay.
                    player = button("Hear " + text)
                    expect(player).to_have_attribute("aria-pressed", "false")
                    player.tap()
                key = hashlib.sha1(text.encode()).hexdigest()[:16]
                page.wait_for_function("key => clips.at(-1)?.includes(key)", arg=key)
                assert page.evaluate("voices.filter(a => !a.paused).length") <= 1

            def fits():
                for width, height in SIZES:
                    page.set_viewport_size({"width": width, "height": height})
                    assert page.locator(".jt-viewport").evaluate(
                        "v => v.scrollWidth <= v.clientWidth && v.scrollHeight <= v.clientHeight"
                    ), (width, height)
                    for btn in page.locator(".joke-time button").all():
                        expect(btn).to_be_in_viewport(ratio=1)

            page.goto(BASE + "/login", wait_until="domcontentloaded")
            button("Admin shortcuts").wait_for()
            page.evaluate("""([key,childId,storyId,enabled]) => {
                localStorage.setItem("storypros_workspace_session", JSON.stringify({role:"parent"}));
                localStorage.setItem("storypros_workspace_seeded_preview-workspace", "true");
                localStorage.setItem("storypros_village_sound", String(enabled));
                localStorage.setItem(key, JSON.stringify({storyId, childId, phaseIndex: 12,
                    phaseResults: [], savedAt: new Date().toISOString()}));
            }""", [KEY, CHILD, STORY, explain])
            page.goto(URL, wait_until="domcontentloaded")
            button("Keep going").tap()
            expect(button("Tell me the joke")).to_be_visible()
            if explain:
                hear("Stick.", manual=False)
                fits()
                hear("A stick is a piece of wood.")
                hear("A bandage can stick to your finger.")
            button("Tell me the joke").tap()
            expect(button("Dan’s turn")).to_be_visible()
            assert checkpoint()["phaseIndex"] == 13
            if explain:
                hear(QUESTION, manual=False)
                button("Quit story").tap()
                page.wait_for_url(BASE + "/library")
                assert page.evaluate("voices.every(a => a.paused)")
                page.goto(URL, wait_until="domcontentloaded")
                button("Keep going").tap()
                hear(QUESTION, manual=False)
                fits()
            expect(page.get_by_text("Yep!", exact=True)).to_have_count(0)
            button("Dan’s turn").tap()
            expect(page.get_by_text("Yep!", exact=True)).to_be_visible()
            expect(button("Keep going")).to_have_count(0)
            expect(page.locator('[data-picture="surprise"]')).to_have_count(0)
            if explain:
                hear("Yep!", manual=False)
                fits()
            button("See the surprise").tap()
            expect(page.locator('[data-picture="surprise"]')).to_be_visible()
            if explain:
                hear(SURPRISE, manual=False)
                fits()
                hear(REPLY)
                button("Hear the joke").tap()
                hear(QUESTION + " " + REPLY, manual=False)
                for scene in ("question", "answer", "surprise"):
                    expect(page.locator(f'[data-picture="{scene}"]')).to_be_visible()
                expect(button("Hear the joke")).to_be_visible()
                button("Show me why").tap()
                fits()
                hear(QUESTION + " Did it stay on your finger?")
                hear(SURPRISE + " The little branch stayed on, too!")
                button("Tell it again").tap()
                expect(button("Show me why")).to_have_count(0)
                button("Dan’s turn").tap()
                button("See the surprise").tap()
                button("Show me why").tap()
            else:
                assert page.evaluate("voices.length") == 0
                hear(QUESTION)
                button("Hear the joke").tap()
                button("Stop").tap()
                assert page.evaluate("voices.every(a => a.paused)")
            assert page.evaluate("awards") == []
            assert checkpoint()["phaseIndex"] == 13
            button("Keep going").tap()
            expect(page.get_by_text("Rhyme Time", exact=True)).to_be_visible()
            expect(page.locator("[data-award]")).to_have_attribute("data-award", "5")
            assert page.evaluate("awards") == [5]
            assert page.evaluate("voices.every(a => a.paused)")
            result = checkpoint()
            assert result["phaseIndex"] == 14
            assert [r["phase"] for r in result["phaseResults"]] == ["intro-jokes", "joke"]
            page.close()
        assert not errors, errors
        browser.close()
        print("Joke Time narration, reveal, replay, explanation, checkpoints and coins passed.")


if __name__ == "__main__":
    main()
