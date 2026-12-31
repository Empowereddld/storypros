"""Check parent account setup, email correction and recovery against a local dev server.

Use a dummy Supabase URL. Run python scripts/parent-auth.test.py [port].
No mail, account or password changes are sent to a server.
"""

import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
EMAIL = "parent@example.test"


def main():
    requests, errors = [], []

    def intercept(route):
        req = route.request
        path = urlsplit(req.url).path
        if path.startswith("/auth/v1/"):
            headers = {
                "Access-Control-Allow-Origin": BASE,
                "Access-Control-Allow-Headers": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
            }
            if req.method == "OPTIONS":
                return route.fulfill(headers=headers, json={})
            requests.append((path, req.post_data_json))
            return route.fulfill(headers=headers, json={"id": "example", "email": EMAIL})
        if req.method in ("GET", "HEAD") and req.url.startswith(BASE + "/"):
            return route.continue_()
        return route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(
            viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block"
        )
        page.route("**/*", intercept)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(60_000)
        page.clock.install()

        def click(label):
            page.get_by_role("button", name=label, exact=True).click()

        page.goto(BASE + "/login", wait_until="domcontentloaded")
        # This editor-only shortcut mounts after hydration on loopback.
        page.get_by_role("button", name="Open main dashboard").wait_for()
        click("Create an account")
        page.locator("#signup-name").fill("Parent")
        page.locator("#signup-email").fill(EMAIL)
        password = page.locator("#signup-password")
        password.fill("short")
        click("Create free account")
        expect(password).to_be_focused()
        expect(password).to_have_attribute("aria-invalid", "true")
        assert not requests

        password.fill("example-only")
        click("Create free account")
        page.get_by_role("heading", name="Check your email").wait_for()
        expect(page.get_by_role("button", name="Resend link")).to_be_disabled()
        page.clock.fast_forward(62_000)
        click("Resend link")
        expect(page.get_by_text("Please check your inbox for the new link.")).to_be_visible()
        expect(page.get_by_role("button", name="Resend link")).to_be_disabled()
        assert len(requests) == 2 and requests[0][0] == "/auth/v1/signup"
        path, data = requests[1]
        assert path == "/auth/v1/resend" and data["type"] == "signup"
        assert data["email"] == EMAIL and "password" not in data
        click("Change email")
        expect(page.locator("#signup-email")).to_be_focused()
        expect(page.locator("#signup-name")).to_have_value("Parent")
        expect(password).to_have_value("")
        print("PASS  Validation, confirmation, resend cooldown and email correction")

        click("Already have an account? Log in")
        click("Forgot your password?")
        page.locator("#reset-email").fill(EMAIL)
        click("Send reset link")
        page.get_by_role("heading", name="Check your email").wait_for()
        assert requests[-1][0] == "/auth/v1/recover"
        click("Back to log in")
        expect(page.locator("#login-email")).to_be_visible()
        assert not errors, errors
        print("PASS  Password recovery and return to login")
        browser.close()


if __name__ == "__main__":
    main()
