"""Local Playwright check for the Story Pros family setup screen.

Run with the dev server on loopback and the Supabase environment pointing at a
dummy local URL. Pass the dev server's port as the first argument if not 8080.
The editor workspace uses sample data. Block all network writes and off-site reads.
"""

import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
PROFILE = BASE + "/onboarding/profile"
expect.set_options(timeout=15_000)


def main():
    writes, errors = [], []

    def local_only(route):
        request = route.request
        path = urlsplit(request.url).path
        if request.method not in {"GET", "HEAD"}:
            writes.append((request.method, path))
        elif request.url.startswith(BASE + "/") and not path.startswith(("/api/", "/_server")):
            return route.continue_()
        route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, executable_path=shutil.which("chromium"))
        page = browser.new_page(
            viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block"
        )
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", local_only)
        initial = page.goto(PROFILE, wait_until="domcontentloaded").text()
        assert "Getting the form ready" in initial
        assert 'id="nickname"' not in initial and "data-room-loading" not in initial
        expect(page).to_have_url(BASE + "/login")
        print("PASS  Signed-out visitors cannot open child setup")

        page.evaluate("""localStorage.setItem("storypros_workspace_session",
            JSON.stringify({role: "parent", onboarding: true}))""")
        page.emulate_media(reduced_motion="no-preference")
        page.goto(BASE + "/intro", wait_until="domcontentloaded")
        welcome = page.locator("main[data-phase]")
        expect(welcome).to_have_attribute("data-phase", "playing")
        assert welcome.locator("button").count() == 1
        page.mouse.click(350, 35)
        page.mouse.click(195, 422)
        page.keyboard.press("Escape")
        assert welcome.get_attribute("data-phase") == "playing"
        expect(welcome).to_have_attribute("data-phase", "ready")
        expect(welcome.get_by_role("button", name="Set up my child’s profile")).to_be_enabled()
        print("PASS  The first welcome plays through without a Skip button, tap or Escape shortcut")

        page.emulate_media(reduced_motion="reduce")
        page.goto(BASE + "/intro", wait_until="domcontentloaded")
        start = page.get_by_role("button", name="Set up my child’s profile", exact=True)
        expect(start).to_be_enabled()
        expect(page.locator("main[data-phase=ready]")).to_be_visible()
        page.wait_for_function("""performance.getEntriesByType('resource').some(
            entry => entry.initiatorType === 'img' && entry.name.includes('dan-daria-tablet'))""")
        page.evaluate("""() => {
            window.setupFrames = [];
            function frame() {
                const view = document.querySelector('#nickname') ? 'form' :
                    document.querySelector('main[data-phase=ready]') ? 'welcome' : 'other';
                setupFrames.push(view);
                if (view !== 'form') requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        }""")
        history_length = page.evaluate("history.length")
        start.evaluate("button => { button.click(); button.click(); }")
        expect(page).to_have_url(PROFILE)
        expect(page.locator("#heading")).to_be_focused()
        page.wait_for_function("setupFrames.includes('form')")
        assert "other" not in page.evaluate("setupFrames")
        assert page.evaluate("history.length") == history_length + 1
        print("PASS  Profile art preloaded, double tap opens once without a loader or keyboard focus")
        name = page.locator("#nickname")
        country = page.locator("#country")
        choose = page.locator("#choose")
        submit = page.get_by_role("button", name="Share & continue", exact=True)
        toggle_clues = page.get_by_role("switch", name="Story Clues")
        expect(page.get_by_text("We save them with your child’s age, without names.", exact=False)).to_be_visible()
        expect(page.locator("#choose-hint")).to_be_visible()
        expect(page.locator("#handoff")).to_contain_text("Next, it’s your child’s turn.")
        expect(page.get_by_role("button", name="Continue without sharing")).to_have_count(0)
        expect(name).to_be_visible()
        name.fill("Jamie")
        country.select_option("CA")
        page.get_by_role("button", name="Back to the welcome screen").click()
        expect(page).to_have_url(BASE + "/intro")
        start.click()
        expect(page).to_have_url(PROFILE)
        expect(name).to_have_value("Jamie")
        expect(country).to_have_value("CA")
        country.select_option("")
        print("PASS  Welcome, child setup and back navigation with the draft intact")

        for width, height in [(320, 568), (820, 1180), (1440, 900), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_function("w => innerWidth === w", arg=width)
            page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            assert page.evaluate("document.body.scrollWidth <= innerWidth"), (width, height)
        ages = page.locator('input[name="age"]')
        assert ages.evaluate_all("items => items.map(i => +i.value)") == list(range(5, 13))
        name.fill("   ")
        submit.click()
        expect(page.get_by_role("alert")).to_have_count(5)
        expect(name).to_be_focused()
        name.fill(" Test Reader ")
        submit.click()
        expect(ages.first).to_be_focused()
        page.get_by_role("radio", name="8 years old").check()
        submit.click()
        expect(country).to_be_focused()
        country.select_option("CA")
        submit.click()
        expect(page.get_by_text("Step 2 of 2")).to_be_visible()
        expect(page.get_by_text("Before discovering", exact=False)).to_have_count(0)
        expect(choose).to_be_focused()
        expect(page.get_by_role("alert")).to_have_count(2)
        expect(page).to_have_url(PROFILE)
        print("PASS  All five questions required, whitespace rejected, first error focused")

        choose.click()
        boxes = page.get_by_role("checkbox")
        expect(boxes.first).to_have_value("decline")

        def toggle(value, expected):
            page.locator(f'input[type=checkbox][value="{value}"]').click()
            assert boxes.evaluate_all("list => list.filter(i => i.checked).map(i => i.value)") == expected

        toggle("dld", ["dld"])
        toggle("dyslexia", ["dld", "dyslexia"])
        toggle("waiting", ["dld", "dyslexia", "waiting"])
        toggle("none", ["none", "waiting"])
        toggle("unsure", ["waiting", "unsure"])
        toggle("adhd", ["adhd", "waiting"])
        toggle("decline", ["decline"])
        toggle("dld", ["dld"])
        page.keyboard.press("Escape")
        expect(choose).to_be_focused()
        expect(choose).to_have_attribute("aria-expanded", "false")
        choose.click()
        toggle("decline", ["decline"])
        page.get_by_role("button", name="Done").click()
        expect(choose).to_have_text("Prefer not to answer")
        submit.click()
        sources = page.locator("#sources")
        expect(sources).to_be_focused()
        expect(page.get_by_role("alert")).to_have_count(1)
        print("PASS  Diagnosis choices, keyboard and private response")

        sources.press("ArrowDown")
        options = page.locator("#sources-options")
        expect(options.get_by_role("checkbox")).to_have_count(16)

        def source(label):
            return options.get_by_role("checkbox", name=label, exact=True)

        expect(source("I don’t remember")).to_be_focused()
        page.keyboard.press("End")
        expect(source("Other")).to_be_focused()
        page.keyboard.press("Enter")
        expect(source("Other")).to_be_checked()
        page.keyboard.press("Space")
        expect(source("Other")).not_to_be_checked()
        for label in ["Private Facebook group", "Speech therapist or SLP", "Dan and Daria music", "Other"]:
            source(label).check()
        expect(sources).to_have_text("4 selected")
        detail = page.locator("#other-source")
        detail.fill("sample workshop")
        source("I don’t remember").check()
        expect(options.locator("input:checked")).to_have_count(1)
        expect(detail).to_have_count(0)
        source("Other").check()
        expect(detail).to_have_value("")
        expect(source("I don’t remember")).not_to_be_checked()
        source("Private Facebook group").check()
        options.get_by_role("button", name="Done").click()
        expect(sources).to_contain_text("Private Facebook group")
        expect(page.get_by_role("alert")).to_have_count(0)
        expect(toggle_clues).to_have_count(0)
        expect(country).to_have_value("CA")
        expect(name).to_have_value(" Test Reader ")
        expect(choose).to_have_text("Prefer not to answer")
        sources.click()
        expect(source("Other")).to_be_checked()
        expect(source("Private Facebook group")).to_be_checked()
        page.keyboard.press("Escape")
        expect(sources).to_be_focused()
        detail.fill("sample@example.invalid")
        submit.click()
        expect(detail).to_be_focused()
        expect(page.get_by_role("alert")).to_contain_text("contact details")
        detail.fill("")
        page.get_by_role("button", name="Back to the welcome screen").click()
        start.click()
        expect(choose).to_have_text("Prefer not to answer")
        expect(sources).to_contain_text("Private Facebook group")
        expect(page.get_by_role("radio", name="8 years old")).to_be_checked()
        expect(page.locator("#handoff")).to_contain_text("Next, it’s Test’s turn.")
        expect(page.locator("#handoff")).to_contain_text("Hi, Test!")
        assert page.evaluate("JSON.parse(localStorage.storypros_workspace_session).onboarding")
        print("PASS  Multiple sources, optional write-in and exclusive unsure")
        submit.click()
        expect(page).to_have_url(BASE + "/home")
        expect(page.get_by_role("heading", name="Hi, Test!")).to_be_visible()
        expect(page.locator(".cc-greeting h1")).to_be_focused()
        assert page.evaluate("""() => {
            const session = JSON.parse(localStorage.getItem("storypros_workspace_session"));
            return session.onboarding === false && !!localStorage.getItem("storypros_active_child");
        }""")
        assert page.evaluate("""() => {
            const saved = JSON.stringify([localStorage, sessionStorage]);
            return !saved.includes("sample workshop") && !saved.includes("Private Facebook group");
        }""")
        def create_character():
            for action in ("Create my character", "Fair rose", "Next", "Bright", "Next",
                           "No hair", "Next", "Next", "Yellow", "Done", "Enter Story Village"):
                page.get_by_role("button", name=action, exact=True).click()
            expect(page.get_by_role("region", name="Story Village")).to_be_visible()
        create_character()
        page.get_by_role("button", name="Settings", exact=True).click()
        expect(toggle_clues).to_have_attribute("aria-checked", "true")
        toggle_clues.click()
        expect(toggle_clues).to_have_attribute("aria-checked", "false")
        assert page.evaluate('localStorage.getItem("storypros_clues_" + localStorage.storypros_active_child)') == "false"
        page.keyboard.press("Escape")
        page.get_by_role("button", name="Settings", exact=True).click()
        expect(toggle_clues).to_have_attribute("aria-checked", "false")
        print("PASS  Sharing goes straight to Home. Story Clues starts on and can be switched off")

        # A name and age alone must not allow a new family to finish setup.
        page.evaluate("""localStorage.setItem("storypros_workspace_session",
            JSON.stringify({role: "parent", onboarding: true}))""")
        page.set_viewport_size({"width": 1024, "height": 768})
        page.goto(PROFILE, wait_until="domcontentloaded")
        expect(name).to_have_value("")
        expect(country).to_have_value("")
        name.fill("Alex")
        page.get_by_role("radio", name="7 years old").check()
        page.get_by_role("button", name="Share & continue", exact=True).click()
        expect(page).to_have_url(PROFILE)
        expect(page.get_by_role("alert")).to_have_count(3)
        expect(country).to_be_focused()
        assert page.evaluate("JSON.parse(localStorage.storypros_workspace_session).onboarding")
        assert not writes, writes
        assert not errors, errors
        print("PASS  Name and age alone cannot bypass required sharing")
        browser.close()


if __name__ == "__main__":
    main()
