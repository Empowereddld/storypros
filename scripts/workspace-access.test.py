"""Check editor-only workspace access: python3 scripts/workspace-access.test.py."""
import asyncio
import subprocess
from playwright.async_api import async_playwright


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
        page = await browser.new_page(viewport={"width": 775, "height": 703})
        await page.goto("http://localhost:8080/dashboard")
        await page.wait_for_url("**/login")
        await page.get_by_role("button", name="Open main dashboard", exact=True).click()
        await page.wait_for_url("**/dashboard")
        await page.get_by_role("heading", name="Family Dashboard", exact=True).wait_for()
        assert await page.get_by_text("Demo mode", exact=True).count() == 0
        await page.reload()
        await page.get_by_role("heading", name="Family Dashboard", exact=True).wait_for()
        assert page.url.endswith("/dashboard")
        assert await page.get_by_text("Demo mode", exact=True).count() == 0
        await page.screenshot(path="/tmp/browser/workspace-dashboard.png")
        print("PASS: main dashboard opens without login, survives reload, and has no demo banner; public hosts disallowed")
        await browser.close()


asyncio.run(main())