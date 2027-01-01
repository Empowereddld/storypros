"""Check the preview-only Admin shortcut: reachable everywhere, opens every story."""
import asyncio
from playwright.async_api import async_playwright, expect

BASE = "http://localhost:8080"
expect.set_options(timeout=20_000)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

        try:
            await page.goto(f"{BASE}/login", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Open main dashboard", exact=True).click()
            await page.wait_for_timeout(4000)

            for path in ["/home", "/dashboard", "/library"]:
                await page.goto(f"{BASE}{path}", wait_until="domcontentloaded")
                await expect(page.get_by_role("button", name="Admin shortcuts")).to_be_visible()
            print("PASS: the Admin shortcut is on every screen")

            await page.goto(f"{BASE}/home", wait_until="domcontentloaded")
            await page.wait_for_timeout(3000)
            await page.get_by_role("button", name="Admin shortcuts").click()
            await page.get_by_role("button", name="All stories", exact=True).click()
            await page.wait_for_selector(".story-portal", timeout=30000)
            await page.wait_for_timeout(3500)
            every = await page.locator(".dots i").count()
            assert every == 11, f"expected every story, saw {every}"
            print(f"PASS: All stories opens the portal with all {every} stories")

            await page.goto(f"{BASE}/home", wait_until="domcontentloaded")
            await page.wait_for_timeout(3000)
            await page.get_by_role("button", name="Admin shortcuts").click()
            await page.get_by_role("button", name="Three stories", exact=True).click()
            await page.wait_for_selector(".story-portal", timeout=30000)
            await page.wait_for_timeout(3500)
            short = await page.locator(".dots i").count()
            assert 3 <= short < every, f"expected the short carousel, saw {short}"
            print(f"PASS: Three stories returns the portal to the short {short}-story carousel")

            assert not errors, errors
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
