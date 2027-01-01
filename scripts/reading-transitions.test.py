"""Exercise real reader page turns with local artwork and a disposable editor child.

Run with python scripts/reading-transitions.test.py <loopback Vite port> and dummy
Supabase settings. Block all writes and all requests outside the local app.
"""
import json
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = json.loads(Path("content/story-01-dan-and-the-paper-cut.json").read_text())
CHECKPOINT = "storypros_checkpoint_preview-workspace-child_" + STORY["id"]
expect.set_options(timeout=15_000)


def main():
    assets, slides = {}, {}
    for number, slide in enumerate(STORY["slides"], 1):
        file = Path("src/assets/stories") / STORY["id"] / slide["image"]
        pointer = Path(str(file) + ".asset.json")
        if pointer.exists():
            url = urlsplit(json.loads(pointer.read_text())["url"]).path
            assets[url] = file
        else:
            url = "/" + str(file)
        slides[url] = number

    delayed, failed = {2, 3}, set()
    held, errors, writes = {}, [], []

    def local_only(route):
        request = route.request
        path = urlsplit(request.url).path
        if request.method not in {"GET", "HEAD"}:
            writes.append((request.method, path))
            return route.abort()
        if not request.url.startswith(BASE + "/") or path.startswith(("/api/", "/_server")):
            return route.abort()
        if request.resource_type == "image":
            number = slides.get(path)
            if number in delayed:
                held.setdefault(number, []).append(route)
                return
            if number in failed:
                return route.abort()
            if path in assets:
                return route.fulfill(path=assets[path])
        route.continue_()

    def release(number):
        delayed.remove(number)
        for route in held.pop(number):
            path = urlsplit(route.request.url).path
            if path in assets:
                route.fulfill(path=assets[path])
            else:
                route.continue_()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 844},
                                reduced_motion="reduce", service_workers="block")
        page.route("**/*", local_only)
        page.on("pageerror", lambda error: errors.append(str(error)))
        # The dev server loads hundreds of modules before the first image.
        page.add_init_script("performance.setResourceTimingBufferSize(10000)")
        page.goto(BASE + "/login", wait_until="domcontentloaded")
        page.evaluate("""() => {
            localStorage.storypros_workspace_session = JSON.stringify({role:"parent"});
            localStorage["storypros_workspace_seeded_preview-workspace"] = "true";
            localStorage.storypros_village_sound = "false";
        }""")
        page.goto(BASE + "/library", wait_until="domcontentloaded")
        door = page.locator(".story-portal:not([inert]) .mainDoor")
        reader = page.locator("[data-read-along]")
        next_page = reader.get_by_role("button", name="Next", exact=True)
        picture = reader.locator("main img")

        def check(number, clue=None):
            expect(reader.locator("main p")).to_have_text(STORY["slides"][number - 1]["text"])
            expect(reader.get_by_text(f"{number} of 6", exact=True)).to_be_visible()
            saved = page.evaluate("key => JSON.parse(localStorage.getItem(key))", CHECKPOINT)
            if number == 1:
                assert saved is None, saved
            else:
                assert (saved["phaseIndex"], saved["slideIndex"]) == (0, number - 1), saved
            if clue:
                expect(picture).to_be_visible()
                assert picture.evaluate("img => img.complete && img.naturalWidth > 0")
                expect(reader.get_by_text(clue, exact=True)).to_be_visible()

        door.click()
        check(1, "Mom")
        next_page.dblclick()
        expect(next_page).to_have_attribute("aria-busy", "true")
        check(1, "Mom")
        expect(reader.get_by_text("Daria’s house", exact=True)).to_have_count(0)
        release(2)
        check(2, "Daria’s house")
        expect(next_page).to_have_attribute("aria-busy", "false")
        print("PASS  Double tap waits for page two with the first picture, words and progress intact")

        next_page.click()
        expect(next_page).to_have_attribute("aria-busy", "true")
        reader.get_by_role("button", name="Quit story").click()
        expect(door.locator(".go")).to_have_text("Continue Story")
        release(3)
        page.wait_for_function("""paths => performance.getEntriesByType('resource').some(
            entry => entry.initiatorType === 'img' && paths.includes(new URL(entry.name).pathname)
        )""", arg=[path for path, number in slides.items() if number == 3])
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        assert page.evaluate("key => JSON.parse(localStorage.getItem(key)).slideIndex", CHECKPOINT) == 1
        print("PASS  Quitting during a turn prevents late artwork from advancing the saved page")

        # A fresh document clears the image pool. The portal should now prepare
        # the saved page before the child taps Continue Story.
        failed.add(3)
        with page.expect_request(lambda req: req.resource_type == "image" and
                                 slides.get(urlsplit(req.url).path) == 2):
            page.reload(wait_until="domcontentloaded")
        expect(door.locator(".go")).to_have_text("Continue Story")
        door.click()
        check(2, "Daria’s house")
        next_page.click()
        check(3)
        expect(picture).to_be_hidden()
        for clue in ("Daria’s house", "Paper cut"):
            expect(reader.get_by_text(clue, exact=True)).to_have_count(0)
        expect(reader.get_by_role("button", name="Listen")).to_be_enabled()
        reader.get_by_role("button", name="Previous page").dblclick()
        check(2, "Daria’s house")
        print("PASS  Resume warms page two, failed art stays readable and a fast double tap goes back once")
        assert not errors, errors
        assert not writes, writes
        browser.close()


if __name__ == "__main__":
    main()
