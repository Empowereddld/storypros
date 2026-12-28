"""Check demo removal and editor-only workspace access with Python Playwright."""
import asyncio
import re
import subprocess
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
expect.set_options(timeout=15_000)


async def main():
    subprocess.run(["bun", "-e", '''
import { isWorkspacePreviewHost } from "./src/lib/workspacePreview.ts";
for (const host of ["localhost", "127.0.0.1", "id-preview--abc.lovable.app"]) {
  if (!isWorkspacePreviewHost(host)) throw new Error(`Preview denied: ${host}`);
}
for (const host of ["storypros.lovable.app", "example.com", "id-preview--abc.evil.com", "storypros.lovable.app.evil.com"]) {
  if (isWorkspacePreviewHost(host)) throw new Error(`Public host allowed: ${host}`);
}
'''], check=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width": 1280, "height": 1800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)

        try:
            await page.goto(BASE, wait_until="domcontentloaded")
            playground_button = page.get_by_role("button", name="Try the Playground", exact=True).first
            await expect(playground_button).to_be_visible()
            await expect(page.get_by_text(re.compile("demo", re.I))).to_have_count(0)
            await page.screenshot(path="/tmp/browser/demo-removal-landing.png")
            await playground_button.click()
            await expect(page).to_have_url(f"{BASE}/playground")
            await expect(page.get_by_role("heading", name="Playground", exact=True)).to_be_visible()
            print("PASS: landing page offers Playground, not Demo mode")

            await page.goto(f"{BASE}/demo", wait_until="domcontentloaded")
            await expect(page).to_have_url(f"{BASE}/playground")
            await expect(page.get_by_role("heading", name="Playground", exact=True)).to_be_visible()
            print("PASS: old /demo links redirect to Playground")

            for path, heading in [("/login", "Welcome back"), ("/signup", "Create your free parent account")]:
                await page.goto(f"{BASE}{path}", wait_until="domcontentloaded")
                await expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
                await expect(page.get_by_text(re.compile("demo", re.I))).to_have_count(0)
            print("PASS: login and sign-up have no demo entry")

            await page.evaluate("""() => localStorage.setItem(
              'storypros_demo_session',
              JSON.stringify({ personaId: 'demo-explorer', role: 'parent' })
            )""")
            await page.goto(f"{BASE}/home", wait_until="domcontentloaded")
            await expect(page).to_have_url(f"{BASE}/login")
            await expect(page.get_by_role("heading", name="Welcome back", exact=True)).to_be_visible()
            await page.wait_for_function("() => localStorage.getItem('storypros_demo_session') === null")
            print("PASS: legacy demo sessions are cleared and do not open the app")

            await page.get_by_role("button", name="Open main dashboard", exact=True).click()
            await expect(page).to_have_url(f"{BASE}/dashboard")
            await expect(page.get_by_role("heading", name="Family Dashboard", exact=True)).to_be_visible()
            await expect(page.get_by_text("Demo mode", exact=True)).to_have_count(0)
            await page.reload(wait_until="domcontentloaded")
            await expect(page.get_by_role("heading", name="Family Dashboard", exact=True)).to_be_visible()
            await expect(page).to_have_url(f"{BASE}/dashboard")
            await page.screenshot(path="/tmp/browser/workspace-dashboard.png")
            print("PASS: editor dashboard shortcut still opens and survives reload")

            if errors:
                raise AssertionError("Browser errors: " + " | ".join(errors))
        except Exception:
            print("FAILED at", page.url)
            print(await page.locator("body").aria_snapshot())
            await page.screenshot(path="/tmp/browser/demo-removal-failure.png")
            raise
        finally:
            await browser.close()


asyncio.run(main())
