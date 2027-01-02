"""Check the carnival ending and quitting a multi-line joke on a local preview.

Run from the project root with python scripts/carnival-ticket.test.py <port>.
"""
import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = json.loads(Path("content/story-02-darias-carnival-ticket.json").read_text())
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY['id']}"


def check_ending():
    result = next(s for s in STORY["slides"] if s["story_element"] == "result")
    sequence = next(s for s in STORY["sequencing_frames"] if s["image"] == result["image"])
    assert sequence["caption"] == result["text"]
    action, outcome = result["text"].rstrip(".").split(" so ")
    assert action == "Her dad dried off the ticket"

    questions = STORY["comprehension_questions"]
    question = next(q for q in questions if q["story_element"] == "result")
    assert [o["label"] for o in question["options"] if o.get("correct")] == [result["text"].rstrip(".")]
    frame = STORY["sentence_frames"][-1]
    sentences = [frame["frame_text"].replace("___", c["text"]) for c in frame["choices"] if c.get("correct")]
    assert sentences == [f"{outcome.capitalize()} because {action.lower()}"]
    assert "new ticket" not in json.dumps(STORY).lower()


def local_only(route):
    req = route.request
    if (req.method in ("GET", "HEAD") and req.url.startswith(BASE + "/")
            and not urlsplit(req.url).path.startswith(("/api/", "/_server", "/__l5e/"))):
        return route.continue_()
    route.abort()


def check_joke_exit(page):
    page.route("**/*", local_only)
    page.add_init_script("""window.voices = [];
      const play = HTMLAudioElement.prototype.play;
      HTMLAudioElement.prototype.play = function(...args) {
        voices.push(this);
        return play.apply(this, args);
      };
      // Observe the same click after the app's handler, before waiting for navigation.
      window.addEventListener("click", event => {
        if (event.target.closest('[aria-label="Quit story"]')) {
          window.pausedAtQuit = voices.every(a => a.paused);
          window.countAtQuit = voices.length;
        }
      });""")

    def tap(name):
        page.get_by_role("button", name=name, exact=True).tap()

    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.get_by_role("button", name="Admin shortcuts").wait_for()
    page.evaluate("""([key, childId, storyId]) => {
      localStorage.setItem("storypros_workspace_session", JSON.stringify({role:"parent"}));
      localStorage.setItem("storypros_workspace_seeded_preview-workspace", "true");
      localStorage.setItem("storypros_subscriptions", JSON.stringify({
        children:{[childId]:{childId, tier:"premium"}}
      }));
      localStorage.setItem(key, JSON.stringify({childId, storyId, phaseIndex:13,
        phaseResults:[], savedAt:new Date().toISOString()}));
    }""", [KEY, CHILD, STORY["id"]])
    page.goto(BASE + "/story/" + STORY["id"], wait_until="domcontentloaded")
    tap("Keep going")
    for _ in range(3):
        tap("Next")
    page.get_by_role("button", name=re.compile("Tap to see the answer")).tap()
    tap("Hear why the joke is funny")
    page.wait_for_function("voices.some(a => !a.paused && a.currentTime > 0)")
    tap("Quit story")
    assert page.evaluate("window.pausedAtQuit")
    page.wait_for_url(BASE + "/library")
    expect(page.locator(".mainDoor")).to_be_visible()
    assert page.evaluate("voices.length === countAtQuit && voices.every(a => a.paused)")
    assert page.evaluate("key => JSON.parse(localStorage.getItem(key)).phaseIndex", KEY) == 13


if __name__ == "__main__":
    check_ending()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"))
        for width, height in [(390, 844), (1024, 768)]:
            page = browser.new_page(viewport={"width": width, "height": height},
                                    has_touch=True, is_mobile=True, service_workers="block")
            check_joke_exit(page)
            page.close()
        browser.close()
    print("Carnival ending, immediate stop, queued narration and saved position passed.")
