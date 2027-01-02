"""Run from the project root with python scripts/put-in-order.test.py <local port>.

Uses a disposable, local-only preview child. No external access or server writes.
"""
import json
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
            and not urlsplit(req.url).path.startswith(("/api/", "/_server"))):
        return route.continue_()
    route.abort()


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block",
                                viewport={"width": 1024, "height": 768})
        errors = []
        page.route("**/*", local_only)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""window.earned = 0;
          window.said = [];
          speechSynthesis.speak = u => {
            said.push(u.text);
            queueMicrotask(() => u.onend?.());
          };
          window.addEventListener("storypros:coin-earned", ({detail}) => {
            if (detail.activity === "sequencing") window.earned += detail.amount;
          });""")
        page.set_default_timeout(15_000)

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def tap(name):
            button(name).tap()

        def checkpoint():
            return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

        def resume(index):
            page.evaluate("""([key, childId, storyId, phaseIndex]) => {
              localStorage.setItem(key, JSON.stringify({childId, storyId,
                phaseIndex, phaseResults: [], savedAt: new Date().toISOString()}))
            }""", [KEY, CHILD, STORY["id"], index])
            page.goto(URL, wait_until="domcontentloaded")
            tap("Keep going")

        def check_order(expected):
            assert page.locator(".ps-strip li").evaluate_all(
                'items => items.map(item => item.firstElementChild.dataset.index || "-")'
            ) == ["character", "place", "problem", *expected, "result"]

        def finish():
            tap("Finish")
            expect(page.locator(".paper-cut-order")).to_have_count(0)
            saved = checkpoint()
            assert saved["phaseIndex"] == 5  # First Brain Break.
            phases = [r for r in saved["phaseResults"] if r["phase"] == "sequencing"]
            assert len(phases) == 1 and phases[0]["completed"]
            return phases[0]

        page.goto(BASE + "/login", wait_until="domcontentloaded")
        button("Admin shortcuts").wait_for()
        page.evaluate("""() => {
          localStorage.setItem('storypros_workspace_session', JSON.stringify({role:'parent'}));
          localStorage.setItem('storypros_workspace_seeded_preview-workspace', 'true');
        }""")
        resume(3)
        check_order(["-", "-"])
        tap("Start")
        assert checkpoint()["phaseIndex"] == 4
        expect(button("Check my answer")).to_be_disabled()
        expect(button("Check my answer").locator(".lucide-chevron-right")).to_be_visible()
        review = page.get_by_role("heading", name="Brain Check", exact=True)
        expect(review).to_have_count(0)
        tap("Dan asked for a bandage.")
        check_order(["action", "emotion"])
        tap("Check my answer")
        expect(review).to_be_visible()
        expect(button("Check my answer")).to_have_count(0)
        expect(page.get_by_text("Does my order match the story?")).to_be_visible()
        assert page.evaluate("earned") == 0
        tap("That’s my order")
        check_order(["-", "-"])
        expect(button("Show me")).to_be_visible()
        assert page.evaluate("earned") == 0
        page.reload(wait_until="domcontentloaded")
        tap("Keep going")
        expect(button("Show me")).to_be_visible()
        check_order(["-", "-"])
        tap("Dan asked for a bandage.")
        tap("Check my answer")
        tap("Swap pictures")
        check_order(["emotion", "action"])
        tap("That’s my order")
        expect(page.locator(".ps-strip .ps-label")).to_have_text(
            ["Character", "Place", "Problem", "Feeling", "Action", "Result"])
        assert page.evaluate("earned") == 15
        expect(page.locator(".ps-earned [data-award]")).to_have_attribute("data-award", "15")
        praise = "You checked again and fixed the order!"
        expect(page.get_by_text(praise, exact=True)).to_be_visible()
        page.wait_for_function("text => said.includes(text)", arg=praise)
        tap("Hear the story")
        tap("Pause")
        tap("Resume")
        page.locator(".ps-strip button").last.tap()
        expect(page.locator(".ps-line")).to_have_text(STORY["slides"][-1]["text"])
        page.wait_for_function("text => said.includes(text)", arg=STORY["slides"][-1]["text"])
        tap("Back")
        page.reload(wait_until="domcontentloaded")
        tap("Keep going")
        expect(page.get_by_text(praise, exact=True)).to_be_visible()
        expect(page.locator(".ps-earned")).to_have_count(0)
        assert page.evaluate("earned") == 0
        result = finish()
        assert result["first_attempt_accuracy"] == 0
        assert [a["attempt_number"] for a in result["attempts"]] == [1, 2]
        assert [a["selected_option"] for a in result["attempts"]] == ["1,2,3,5,4,6", "1,2,3,4,5,6"]

        # Resume straight into the activity. Help should never submit an answer.
        resume(4)
        tap("Automatic voice prompts")
        tap("Help me")
        tap("Show me")
        check_order(["emotion", "action"])
        tap("Check my answer")
        tap("Help me")
        for width, height in [(320, 568), (390, 844), (768, 1024), (1024, 768)]:
            page.set_viewport_size({"width": width, "height": height})
            for name in ("Swap pictures", "That’s my order", "Show me"):
                expect(button(name)).to_be_in_viewport(ratio=1)
            assert page.locator(".ps-app").evaluate("el => el.scrollWidth <= el.clientWidth")
        tap("Show me")
        tap("That’s my order")
        expect(button("Finish")).to_be_visible()
        assert page.evaluate("earned") == 0  # Already awarded on the first run.
        result = finish()
        assert len(result["attempts"]) == 1 and result["first_attempt_accuracy"] == 1

        # Compare two fresh wallets with the self-corrected award above.
        for use_model in [True, False]:
            page.evaluate("key => localStorage.removeItem(key)", f"storypros_coin_awards_{CHILD}")
            resume(4)
            if use_model:
                tap("Help me")
                tap("Show me")
            else:
                tap("Dan felt scared and took a deep breath.")
            assert page.evaluate("earned") == 0
            tap("Check my answer")
            tap("That’s my order")
            expect(button("Finish")).to_be_visible()
            assert page.evaluate("earned") == 15
            assert finish()["first_attempt_accuracy"] == 1
        assert not errors, errors
        browser.close()
        print("Put It In Order passed on tablet and phone.")


if __name__ == "__main__":
    main()
