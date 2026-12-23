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
        browser = playwright.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--disable-background-networking"]
        )
        page = browser.new_page(
            viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block"
        )
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", local_only)
        page.goto(PROFILE, wait_until="domcontentloaded")
        expect(page).to_have_url(BASE + "/login")
        print("PASS  Signed-out visitors cannot open child setup")

        page.evaluate("""localStorage.setItem("storypros_workspace_session",
            JSON.stringify({role: "parent", onboarding: true}))""")
        page.goto(BASE + "/intro", wait_until="domcontentloaded")
        start = page.get_by_role("button", name="Let’s Get Started!")
        start.click()
        expect(page).to_have_url(PROFILE)
        name = page.locator("#nickname")
        country = page.locator("#country")
        choose = page.locator("#choose")
        submit = page.get_by_role("button", name="Continue", exact=True)
        expect(name).to_be_visible()
        page.get_by_role("button", name="Back to the welcome screen").click()
        expect(page).to_have_url(BASE + "/intro")
        start.click()
        expect(page).to_have_url(PROFILE)
        expect(page.get_by_role("link", name="Privacy")).to_have_attribute("href", "/privacy")
        print("PASS  Welcome, child setup and back navigation")

        for width, height in [(320, 568), (820, 1180), (1440, 900), (390, 844)]:
            page.set_viewport_size({"width": width, "height": height})
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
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
        expect(page.get_by_role("radio", name="Yes")).to_be_focused()
        page.get_by_role("radio", name="I’m not sure").check()
        submit.click()
        expect(choose).to_be_focused()
        expect(page.get_by_role("alert")).to_have_count(1)
        expect(page).to_have_url(PROFILE)
        print("PASS  All five questions required, whitespace rejected, first error focused")

        choose.click()
        boxes = page.get_by_role("checkbox")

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
        expect(page.get_by_role("alert")).to_have_count(0)
        print("PASS  Multi-select, conflicting choices, keyboard and private response")

        submit.click()
        expect(page).to_have_url(BASE + "/home")
        expect(page.get_by_role("heading", name="Hi, Test!")).to_be_visible()
        assert page.evaluate("""() => {
            const session = JSON.parse(localStorage.getItem("storypros_workspace_session"));
            return session.onboarding === false && !!localStorage.getItem("storypros_active_child");
        }""")
        assert not writes, writes
        assert not errors, errors
        print("PASS  Profile completed without a diagnosis or network writes")
        browser.close()


if __name__ == "__main__":
    main()
