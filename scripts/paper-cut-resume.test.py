"""Run python scripts/paper-cut-resume.test.py <local port> against a local preview."""
import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = json.loads(Path("content/story-01-dan-and-the-paper-cut.json").read_text())
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY['id']}"
URL = BASE + "/story/" + STORY["id"]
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
        page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block",
                                viewport={"width": 390, "height": 844})
        page.route("**/*", local_only)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(15_000)
        page.add_init_script("""
          window.awards = []; window.spoken = [];
          window.addEventListener('storypros:coin-earned', e => awards.push(e.detail.amount));
          speechSynthesis.speak = u => {
            spoken.push(u.text);
            queueMicrotask(() => u.onend?.());
          };
        """)

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def saved():
            return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

        def resume(index=None, **fields):
            if index is not None:
                page.evaluate("""([key, save]) => localStorage.setItem(key,
                  JSON.stringify({...save, savedAt: new Date().toISOString()}))""",
                              [KEY, dict(childId=CHILD, storyId=STORY["id"], phaseIndex=index,
                                         phaseResults=[], **fields)])
            page.goto(URL, wait_until="domcontentloaded")
            button("Keep going").tap()

        def answer(index, correct=True):
            options = STORY["comprehension_questions"][index]["options"]
            opt = next(o for o in options if bool(o.get("correct")) == correct)
            page.locator(f'[data-answer-option="{opt["id"]}"] button').first.tap()
            button("Check my answer").tap()
            page.wait_for_timeout(400)  # Respect the accidental double-tap guard.
            button("That’s my answer").tap()
            expect(button("Hear praise" if correct else "Try again")).to_be_visible()

        page.goto(BASE + "/login", wait_until="domcontentloaded")
        button("Admin shortcuts").wait_for()
        page.evaluate("""() => {
          localStorage.setItem("storypros_workspace_session", JSON.stringify({role:"parent"}));
          localStorage.setItem("storypros_workspace_seeded_preview-workspace", "true");
          localStorage.setItem("storypros_village_sound", "true");
        }""")
        page.goto(URL, wait_until="domcontentloaded")
        for _ in range(5):
            button("Next").tap()
            page.wait_for_timeout(400)  # Separate intentional taps beyond the reader’s double-tap guard.
        button("Done").tap()
        button("Start").tap()
        for i in range(4):
            answer(i)
            page.wait_for_timeout(400)
            button("Next question").tap()
        assert saved()["earnedSoFar"] == 21
        button("Quit story").tap()
        page.wait_for_url(BASE + "/library")
        page.get_by_role("button", name=re.compile("Dan and the Paper Cut")).tap()
        expect(page.get_by_text("You’re on question 5 of 6.")).to_be_visible()
        page.wait_for_function("spoken.some(s => s.includes('question 5 of 6'))")
        button("Start over").tap()
        expect(button("Back to page 1")).to_be_visible()
        button("Keep going").tap()
        expect(page.get_by_text(STORY["comprehension_questions"][4]["prompt"])).to_be_visible()
        assert saved()["earnedSoFar"] == 21
        answer(4, False)
        assert saved()["itemProgress"]["attempts"][-1]["is_correct"] is False
        resume()
        answer(4)
        assert saved()["itemProgress"]["attempts"][-1]["attempt_number"] == 2
        resume()
        button("Next question").tap()
        assert page.evaluate("awards") == []
        answer(5)
        page.wait_for_timeout(400)
        button("Finish").tap()
        expect(button("Start")).to_be_visible()
        result = saved()["phaseResults"][-1]
        assert len(result["attempts"]) == 7 and result["first_attempt_accuracy"] == 5 / 6

        # Existing saves without an item and stale indices default to the first item.
        resume(10, itemProgress={"phase": "sentence-builder", "index": 99, "attempts": []})
        button("he saw blood on his finger").tap()
        button("Check my answer").tap()
        page.wait_for_timeout(400)
        button("That’s my answer").tap()
        button("Next").tap()
        button("he took a slow walk").tap()
        button("Check my answer").tap()
        resume()
        expect(page.get_by_text("A walk can help.", exact=False)).to_be_visible()
        button("he took a deep breath").tap()
        button("Check my answer").tap()
        assert saved()["itemProgress"]["attempts"][-1]["attempt_number"] == 2
        resume()
        button("Next").tap()
        expect(button("he was looking for his shoes")).to_be_visible()
        assert page.evaluate("awards") == []

        resume(13)
        button("Dan’s turn").tap()
        expect(button("See the surprise")).to_be_visible()
        resume()
        expect(button("See the surprise")).to_be_visible()
        resume(14)
        button("nut").tap()
        button("Check answer").tap()
        button("Next question").tap()
        resume()
        button("sad").tap()
        button("Check answer").tap()
        expect(button("Finish")).to_be_visible()
        assert [a["question_index"] for a in saved()["itemProgress"]["attempts"]] == [0, 1]

        resume(18, earnedSoFar=87)
        button("Start").tap()
        button("A hug").tap()
        assert saved()["itemProgress"] == {"phase": "personal-connection", "index": 1}
        resume()
        button("Deep breaths").tap()
        button("Finish story").tap()
        expect(page.locator("[data-coin-summary]")).to_contain_text("92")
        assert saved() is None and page.evaluate("awards") == [5]
        assert not errors, errors
        browser.close()
        print("Question, sentence, joke, rhyme, personal connection and subtotal resume passed.")


if __name__ == "__main__":
    main()
