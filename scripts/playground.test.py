"""Signed-out playground smoke test. Run against the dev server with python3."""
import asyncio
import re
from playwright.async_api import async_playwright


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context()
        page = await context.new_page()
        await page.goto("http://localhost:8080/playground")
        await page.get_by_role("heading", name="Playground", exact=True).wait_for()
        await page.wait_for_timeout(1200)
        assert page.url.endswith("/playground"), "Signed-out visitors must not be redirected to login"
        assert await page.get_by_role("button", name=re.compile("^Play ")).count() == 6
        for name in [
            "Tic-tac-toe with Dan", "Jumping jacks with Ming", "Dance party with Daria",
            "Memory cards with Dan", "Frog hops with Ming", "Painting with Daria",
        ]:
            await page.get_by_role("button", name=f"Play {name}", exact=True).click()
            await page.get_by_role("button", name="Start", exact=True).click()
            await page.get_by_role("button", name="I'm done", exact=True).click()
            await page.get_by_role("heading", name="Playground", exact=True).wait_for()
        await browser.close()
        print("PASS: all six standalone activities are accessible without login and return to the playground")


asyncio.run(main())