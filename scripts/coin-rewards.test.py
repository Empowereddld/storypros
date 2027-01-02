"""Run python scripts/coin-rewards.test.py <local port> from the project root.

Use only disposable preview children. Keep all wallet writes in local storage.
"""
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
        errors = []

        def preview(muted=False):
            page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block",
                                    viewport={"width": 390, "height": 844})
            page.route("**/*", local_only)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.set_default_timeout(15_000)
            page.add_init_script("""
              window.awards = []; window.bells = 0;
              window.addEventListener("storypros:coin-earned", e => awards.push(e.detail.amount));
              const start = AudioBufferSourceNode.prototype.start;
              AudioBufferSourceNode.prototype.start = function(...args) {
                window.bells++;
                return start.apply(this, args);
              };
            """)
            page.goto(BASE + "/login", wait_until="domcontentloaded")
            page.get_by_role("button", name="Admin shortcuts").wait_for()
            page.evaluate("""muted => {
              localStorage.setItem("storypros_workspace_session", JSON.stringify({role:"parent"}));
              localStorage.setItem("storypros_workspace_seeded_preview-workspace", "true");
              localStorage.setItem("storypros_village_sound", String(!muted));
            }""", muted)
            return page

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def resume(index):
            page.evaluate("""([key, childId, storyId, phaseIndex]) => {
              localStorage.setItem(key, JSON.stringify({childId, storyId,
                phaseIndex, phaseResults: [], savedAt: new Date().toISOString()}))
            }""", [KEY, CHILD, STORY["id"], index])
            page.goto(URL, wait_until="domcontentloaded")
            button("Keep going").tap()

        def receipt(amount, total=None):
            badge = page.locator("[data-award]")
            expect(page.locator("[data-coin-reward-layer], [data-flying-coin]")).to_have_count(0)
            if not amount:
                expect(badge).to_have_count(0)
                return
            expect(badge).to_have_attribute("data-award", str(amount))
            expect(badge).to_contain_text(f"{total} coins in total.")
            expect(badge).to_be_in_viewport(ratio=1)
            expect(badge).to_have_css("position", "static")

        def answer(index, wrong=False):
            opts = STORY["comprehension_questions"][index]["options"]
            choice = next(option for option in opts if bool(option.get("correct")) != wrong)
            option = page.locator(f'[data-answer-option="{choice["id"]}"] button').first
            check = button("Check my answer")
            expect(check).to_be_disabled()
            expect(check.locator(".lucide-chevron-right")).to_be_visible()
            expect(page.get_by_text("Brain Check", exact=True)).to_have_count(0)
            option.tap()
            expect(option.locator(".lucide-circle-dot")).to_be_visible()
            expect(option.locator(".lucide-check")).to_have_count(0)
            check.tap()
            expect(page.get_by_role("heading", name="Brain Check", exact=True)).to_be_visible()
            expect(option.locator(".lucide-circle-dot")).to_be_visible()
            expect(check).to_have_count(0)
            expect(page.locator("[data-answer-option]")).to_have_count(1)
            receipt(0)
            if index == 0:
                # On small phones the second button can occupy the same spot as Check my answer.
                # Leave time for the accidental double-tap guard.
                page.wait_for_timeout(375)
                button("Change my answer").tap()
                expect(page.locator("[data-answer-option]")).to_have_count(len(opts))
                receipt(0)
                option.tap()
                button("Check my answer").tap()
            page.wait_for_timeout(375)
            button("That’s my answer").tap()
            if wrong:
                expect(option.locator(".lucide-check")).to_have_count(0)
            else:
                expect(option.locator(".lucide-check")).to_be_visible()
                expect(button("Hear praise")).to_be_visible()
                expect(page.get_by_text(STORY["comprehension_questions"][index]["brain_check_correct"],
                                        exact=True)).to_be_visible()

        def quiz_answer(question, wrong=False):
            choice = next(o for o in question["options"] if bool(o.get("correct")) != wrong)
            page.locator(f'[data-answer-option="{choice["id"]}"] button').first.tap()
            button("Check Answer").tap()

        def story_words(replay=False):
            resume(7)
            words = STORY["vocabulary_words"]
            correct = page.locator("[data-feedback='correct']")
            advance = page.locator("[data-words-next]")
            for i, word in enumerate(words):
                button("Explore the Word").tap()
                for _ in range(len(word["sfa"]) - 1):
                    button("Next").tap()
                button("Let’s practise").tap()
                receipt(0 if replay else 2, 5 * i + 2)

                questions = word["quiz_questions"][:-1]
                for j, question in enumerate(questions, 1):
                    last = j == len(questions)
                    if last and i == 0 and not replay:
                        # A retry still earns the full award for finishing this word.
                        quiz_answer(question, wrong=True)
                        expect(button("Try again")).to_be_visible()
                        receipt(0)
                        button("Try again").tap()
                    quiz_answer(question)
                    expect(correct).to_be_visible()
                    receipt(3 if last and not replay else 0, 5 * (i + 1))
                    if replay and i == 0 and last:
                        # Pausing on success must not require another attempt or award.
                        page.reload(wait_until="domcontentloaded")
                        button("Keep going").tap()
                        expect(correct).to_be_visible()
                        receipt(0)
                    advance.tap()

            if replay:
                # Resume from the real checkpoint so the feature attempts survive a reload.
                assert page.evaluate("[awards, bells]") == [[], 0]
                page.reload(wait_until="domcontentloaded")
                button("Keep going").tap()
            for word in words:
                quiz_answer(word["quiz_questions"][-1])
                expect(correct).to_be_visible()
                receipt(0)
                advance.tap()
            expect(page.get_by_role("heading", name="Build a Sentence")).to_be_visible()
            receipt(0 if replay else 5, 20)
            assert page.evaluate("awards") == ([] if replay else [2, 3, 2, 3, 2, 3, 5])
            if replay:
                assert page.evaluate("bells") == 0
            else:
                page.wait_for_function("bells === 1")

            checkpoint = page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)
            result = next(r for r in checkpoint["phaseResults"] if r["phase"] == "vocab-quiz")
            assert result["first_attempt_accuracy"] == (1 if replay else 15 / 16)
            attempts = result["attempts"]
            first = [a["question_index"] for a in attempts if a["attempt_number"] == 1]
            assert sorted(first) == list(range(16))
            # Sentences move to the end in the UI but retain their original reporting indices.
            expected = [next(o["id"] for o in q["options"] if o.get("correct"))
                        for word in words for q in word["quiz_questions"]]
            answers = [(a["question_index"], a["selected_option"]) for a in attempts if a["is_correct"]]
            assert sorted(answers) == list(enumerate(expected))
            retries = [a["question_index"] for a in attempts if a["attempt_number"] > 1]
            assert retries == ([] if replay else [4])

        def sentences(replay=False, retry=False):
            resume(9)
            button("Start").tap()
            line = page.locator(".gs-line p")
            choices = page.locator("[data-choice-id]")
            total = 0
            for i, frame in enumerate(STORY["sentence_frames"]):
                expect(choices).to_have_count(3)
                reflection = page.get_by_role("heading", name="Brain Check", exact=True)
                expect(reflection).to_have_count(0)
                action = button("Check my answer")
                expect(action.locator(".lucide-chevron-right")).to_be_visible()
                expect(action).to_be_disabled()
                if i == 0:
                    choices.first.tap()
                    action.tap()
                    receipt(0)
                    expect(button("That’s my answer")).to_be_visible()
                    page.wait_for_timeout(400)
                    button("Change ending").tap()
                    button("Help me").tap()
                    expect(page.locator("[data-choice-id] img")).to_have_count(2)
                    button("Show me").tap()
                    receipt(0)
                else:
                    if i == 1 and retry:
                        button("he took a slow walk").tap()
                        action.tap()
                        receipt(0)
                        expect(page.get_by_text("A walk can help.", exact=False)).to_be_visible()
                        expect(page.locator("[data-choice-id] img")).to_have_count(2)
                    correct = next(c for c in frame["choices"] if c.get("correct"))
                    button(correct["text"]).tap()

                answer = next(c["text"] for c in frame["choices"] if c.get("correct"))
                expect(line).to_have_text(frame["frame_text"].replace("___", answer))
                for width, height in [(320, 568), (375, 667), (1024, 768), (390, 844)]:
                    page.set_viewport_size({"width": width, "height": height})
                    expect(action).to_be_in_viewport(ratio=1)
                action.tap()
                if i == 0:
                    expect(reflection).to_be_visible()
                    expect(line).to_have_text(frame["frame_text"].replace("___", answer))
                    receipt(0)
                    page.wait_for_timeout(400)
                    button("That’s my answer").tap()
                expect(button("Hear praise")).to_be_visible()
                expect(line).to_be_visible()
                amount = 2 if retry and i == 1 else 3
                total += amount
                receipt(0 if replay else amount, total)
                page.wait_for_timeout(400)
                button("Next").tap()
            receipt(0 if replay else 1, total + 1)
            checkpoint = page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)
            result = next(r for r in checkpoint["phaseResults"] if r["phase"] == "sentence-builder")
            assert result["first_attempt_accuracy"] == (2 / 3 if retry else 1)
            assert len(result["attempts"]) == (4 if retry else 3)
            assert page.evaluate("awards") == ([] if replay else [3, 2 if retry else 3, 3, 1])

        def fit(name):
            for width, height in [(320, 568), (768, 1024), (1024, 768), (390, 844)]:
                page.set_viewport_size({"width": width, "height": height})
                expect(page.locator("[data-award]")).to_be_in_viewport(ratio=1)
                expect(button(name)).to_be_in_viewport(ratio=1)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        page = preview()
        page.goto(URL, wait_until="domcontentloaded")
        for _ in STORY["slides"][:-1]:
            button("Next").tap()
            page.wait_for_timeout(400)  # Separate intentional taps beyond the reader’s double-tap guard.
        button("Done").tap()
        receipt(5, 5)
        expect(page.locator(".story-receipt-label")).to_have_text("Read & Listen")
        expect(page.locator(".question-welcome h1")).to_have_text("Question Time")
        expect(page.locator(".question-welcome aside")).to_contain_text("can show you pictures")
        fit("Start")
        page.wait_for_function("bells === 1")
        button("Start").tap()
        for i in range(6):
            receipt(0)
            answer(i)
            receipt(4, 5 + 4 * (i + 1))
            assert page.evaluate("bells") == 1
            button("Next question" if i < 5 else "Finish").tap()
        # The activity bonus survives the transition, even on an immediate tap.
        receipt(6, 35)
        expect(page.locator(".story-receipt-label")).to_have_text("Question Time")
        fit("Start")
        page.wait_for_function("bells === 2")
        button("Start").tap()
        receipt(0)
        button("Dan felt scared and took a deep breath.").tap()
        button("Check my answer").tap()
        # The activity ignores accidental double taps for 380 ms after opening Brain Check.
        expect(button("That’s my order")).to_be_visible()
        page.wait_for_timeout(400)
        button("That’s my order").tap()
        # Six positions and one completion award share one badge. Daria speaks alone.
        receipt(15, 50)
        fit("Finish")
        assert page.evaluate("awards") == [5, *([4] * 6), 6, *([2] * 6), 3]
        assert page.evaluate("bells") == 2
        button("Finish").tap()
        expect(button("I need a break")).to_be_visible()
        receipt(0)
        # The separate welcome used to be missed by jumping straight to vocabulary.
        button("I’m ready to keep going").tap()
        expect(page.get_by_text("Let’s learn three words.", exact=True)).to_be_visible()
        for name in ("Hear bandage", "Hear paper airplane", "Hear calm", "Start"):
            expect(button(name)).to_be_in_viewport(ratio=1)
        button("Start").tap()
        expect(button("Explore the Word")).to_be_visible()
        receipt(0)

        resume(2)
        answer(0)
        expect(button("Next question")).to_be_visible()
        receipt(0)
        assert page.evaluate("[awards, bells]") == [[], 0]
        page.close()

        page = preview(muted=True)
        page.emulate_media(reduced_motion="reduce")
        resume(2)
        answer(0, wrong=True)
        expect(button("Try again")).to_be_visible()
        receipt(0)
        button("Try again").tap()
        answer(0)
        receipt(3, 3)
        assert page.evaluate("[awards, bells]") == [[3], 0]
        expect(page.locator("[data-award] .story-gold")).to_have_css("animation-name", "none")
        page.emulate_media(reduced_motion="no-preference")
        page.evaluate("localStorage.setItem('storypros_village_reduce_motion', 'true')")
        resume(13)
        button("Dan’s turn").tap()
        button("See the surprise").tap()
        button("Show me why").tap()
        receipt(0)
        button("Keep going").tap()
        receipt(5, 8)
        expect(page.locator("[data-award] .story-gold")).to_have_css("animation-name", "none")
        assert page.evaluate("[awards, bells]") == [[5], 0]
        resume(18)
        page.set_viewport_size({"width": 320, "height": 568})
        button("Start").tap()
        button("Deep breaths").tap()
        button("Finish story").tap()
        summary = page.locator("[data-coin-summary]")
        expect(summary).to_contain_text("Includes 5 coins for finishing the story!")
        expect(summary).to_contain_text("13")
        expect(button("Continue")).to_be_in_viewport(ratio=1)
        assert page.evaluate("[awards, bells]") == [[5], 0]
        page.close()

        page = preview()
        page.set_viewport_size({"width": 1024, "height": 768})
        story_words()
        story_words(replay=True)
        page.close()

        page = preview()
        sentences()
        sentences(replay=True)
        page.close()
        page = preview(muted=True)
        sentences(retry=True)
        assert page.evaluate("bells") == 0
        assert not errors, errors
        browser.close()
        print("Coin awards, balances, feedback, sound, motion and replay passed.")


if __name__ == "__main__":
    main()
