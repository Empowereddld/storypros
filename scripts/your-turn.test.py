"""Run python scripts/your-turn.test.py <port> against a local Story Pros build."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = "dan-and-the-paper-cut"
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY}"
MODELS = {
    "A hug": "A hug helps me feel calm.",
    "Deep breaths": "Taking deep breaths helps me feel calm.",
    "My favourite toy": "Holding my favourite toy helps me feel calm.",
}


def run(browser, path):
    page = browser.new_page(has_touch=True, is_mobile=True, service_workers="block",
                            viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def local_only(route):
        req = route.request
        if (req.method in ("GET", "HEAD") and req.url.startswith(BASE + "/")
                and not urlsplit(req.url).path.startswith(("/api/", "/_server", "/__l5e/"))
                and req.resource_type != "media"):
            return route.continue_()
        route.abort()

    page.route("**/*", local_only)
    # Only a disposable local checkpoint. Simulate the Web Speech fallback so
    # read-aloud assertions need neither a voice installed nor a remote clip.
    page.add_init_script("""(() => {
      if (location.origin !== "%s") return;
      const childId = "%s", storyId = "%s";
      localStorage.setItem("storypros_workspace_session", JSON.stringify({role:"parent"}));
      localStorage.setItem("storypros_workspace_seeded_preview-workspace", "true");
      localStorage.setItem("storypros_village_sound", "%s");
      localStorage.setItem("storypros_progress_"+childId, JSON.stringify({
        completions:[], attempts:[], paperPlanes:95, currentLevel:1, streak:0, playedDates:[]
      }));
      localStorage.setItem("%s", JSON.stringify({childId, storyId, phaseIndex:18,
        phaseResults:[], savedAt:new Date().toISOString()}));
      window.said = [];
      window.awards = [];
      window.mics = 0;
      navigator.mediaDevices.getUserMedia = async () => { mics++; throw Error("Unexpected mic"); };
      speechSynthesis.speak = u => { said.push(u.text); queueMicrotask(() => u.onend()); };
      window.addEventListener("storypros:coin-earned", ({detail:d}) =>
        awards.push([d.activity, d.amount, d.total]));
    })()""" % (BASE, CHILD, STORY, "true" if path == "pictures" else "false", KEY))

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap(timeout=12000)

    def heard(line):
        page.wait_for_function("line => said.join(' ').includes(line)", arg=line, timeout=5000)
        page.evaluate("said.length = 0")

    def fit(*names):
        for width, height in [(320, 568), (568, 320), (768, 1024), (1024, 768), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            for name in names:
                expect(button(name)).to_be_in_viewport(ratio=.99)

    page.goto(BASE + "/story/" + STORY, wait_until="domcontentloaded")
    button("Keep going").tap(timeout=60000)
    expect(page.get_by_text("Your Turn", exact=True)).to_be_visible()
    if button("Hide dev phase nav").count():
        tap("Hide dev phase nav")
    if path == "pictures":
        heard("Now let’s think about what helps you.")
        fit("Start", "Hear Dan")
    if path == "skip":
        # On a phone the Start and Skip controls share a location. A stray
        # second tap should leave the child on the pictures with no award.
        box = button("Start").bounding_box()
        for _ in range(2):
            page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.wait_for_timeout(400)
        expect(button("Skip and finish")).to_be_visible()
    else:
        tap("Start")
    expect(page.get_by_text("Tap one picture.", exact=True)).to_be_visible()
    expect(button("Finish story")).to_have_count(0)
    if path == "pictures":
        heard("What helps you feel calm? Tap one picture.")
        fit(*MODELS, "Something else", "Skip and finish")
        for name, sentence in MODELS.items():
            tap("Hear " + name)
            heard(name)
            expect(button("Skip and finish")).to_be_visible()
            tap(name)
            expect(page.get_by_text(sentence, exact=True)).to_be_visible()
            heard("When you’re ready, tap Finish story.")
            tap("Hear the sentence")
            heard(sentence)
            if name != "My favourite toy":
                tap("All choices")
    elif path == "own":
        tap("Something else")
        expect(page.get_by_text("You can say it or just think it.", exact=True)).to_be_visible()
        fit("Show me an example", "All choices", "Finish story")
        tap("Show me an example")
        expect(page.get_by_text("I feel calm when I paint.", exact=True)).to_be_visible()
        page.wait_for_timeout(400)  # These controls overlap, just like Start and Skip.
        tap("My own idea")
        expect(page.get_by_text("I feel calm when I …", exact=True)).to_be_visible()
        assert page.evaluate("said") == []

    assert page.evaluate("awards") == []
    tap("Skip and finish" if path == "skip" else "Finish story")
    expect(page.get_by_role("heading", name="You did it!")).to_be_visible()
    expect(page.locator("[data-coin-summary]")).to_contain_text("100 coins in total")
    expect(button("Continue")).to_be_in_viewport(ratio=.99)
    if path == "pictures":
        heard("You did it! You finished Dan and the Paper Cut!")
    assert page.evaluate("awards") == [["story-complete", 5, 100]]
    assert page.evaluate("mics") == 0
    assert page.evaluate("key => localStorage.getItem(key)", KEY) is None
    progress = page.evaluate("id => JSON.parse(localStorage.getItem('storypros_progress_'+id))", CHILD)
    assert progress["attempts"] == [] and len(progress["completions"]) == 1
    days = progress.get("practice", {}).values()
    turns = sum(day.get("personal-connection", 0) for day in days)
    assert turns == (0 if path == "skip" else 1)
    assert not errors, errors
    page.context.close()
    print("Your Turn passed:", path, flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for path in ("pictures", "own", "skip"):
            run(browser, path)
        browser.close()
