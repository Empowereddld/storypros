"""Signed-out playground smoke test. Run with python3 scripts/playground.test.py <local port>."""
import asyncio
import re
import shutil
import sys
from playwright.async_api import async_playwright, expect


async def check_tic_tac_toe(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    for width, height in ((320, 568), (844, 390), (1024, 768)):
        await page.set_viewport_size({"width": width, "height": height})
        await expect(button("Let’s play!")).to_be_in_viewport(ratio=1)
    await button("Let’s play!").click()
    # Fix Dan's random choices to the last available square. He still takes a win.
    await page.evaluate("window.originalRandom = Math.random; Math.random = () => 0.99")
    try:
        for outcome, moves in [("win", [1, 2, 3]), ("dan", [1, 4, 2]), ("tie", [3, 8, 4, 5, 1])]:
            if outcome != "win":
                await button("Play again").click()
            await expect(page.locator('.ttt-tile[data-mark=""]')).to_have_count(9)
            for square in moves:
                await button(f"Square {square}").click()
            await expect(page.locator(".ttt")).to_have_attribute("data-scene", outcome)
            await expect(page.locator(".ttt-board [data-winner]")).to_have_count(0 if outcome == "tie" else 3)
            await expect(button("I’m done")).to_be_in_viewport(ratio=1)
            await expect(button("Play again")).to_be_in_viewport(ratio=1)
    finally:
        await page.evaluate("Math.random = window.originalRandom; delete window.originalRandom")
    await button("I’m done").click()


async def check_jumping_jacks(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    ming = page.locator(".ming-jacks")
    await page.set_viewport_size({"width": 390, "height": 844})
    await page.emulate_media(reduced_motion="reduce")
    try:
        await button("Watch Ming").click()
        await button("Restart").click()
        await expect(ming).to_have_attribute("data-scene", "hello")
        await button("Watch Ming").click()
        await button("Start").click()
        await button("I’m ready").click()
        await expect(ming).to_have_attribute("data-scene", "move")
        await expect(button("I’m done")).to_be_in_viewport(ratio=1)
        assert await ming.evaluate("el => [...el.querySelectorAll('video')].every(v => v.paused)")
        await button("I’m done").click()
        await expect(ming).to_have_attribute("data-scene", "breath")
        await expect(button("Continue")).to_be_visible(timeout=20_000)
        await button("Continue").click()
    finally:
        await page.emulate_media(reduced_motion="no-preference")
        await page.set_viewport_size({"width": 1024, "height": 768})


async def check_frog_hops(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    ming = page.locator(".ming-frogs")
    await page.set_viewport_size({"width": 390, "height": 844})
    await page.emulate_media(reduced_motion="reduce")
    try:
        await button("Watch Ming").click()
        await button("Next").click()
        await button("Hop with me").click()
        await button("Choose again").click()
        await button("Just watch").click()
        await button("Start").click()
        await expect(ming).to_have_attribute("data-scene", "move")
        await expect(ming.locator(".frog-still")).to_be_visible()
        await expect(ming.locator(".frog-frames")).to_have_count(0)
        prompts = button("Automatic voice prompts")
        await prompts.click()
        await expect(prompts).to_have_attribute("aria-pressed", "false")
        await button("Restart").click()
        await expect(ming).to_have_attribute("data-scene", "hello")
        await expect(prompts).to_have_attribute("aria-pressed", "false")
        await expect(ming.get_by_role("progressbar")).to_have_count(0)
        await button("Watch Ming").click()
        await button("Next").click()
        await button("Sit and tap").click()
        await button("Start").click()
        await expect(button("I’m done")).to_be_in_viewport(ratio=1)
        await button("I’m done").click()
        await expect(ming).to_have_attribute("data-scene", "breath")
        await button("Skip this breath").click()
    finally:
        await page.emulate_media(reduced_motion="no-preference")
        await page.set_viewport_size({"width": 1024, "height": 768})


async def check_dance_and_freeze(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    daria = page.locator(".daria-dance")
    await page.set_viewport_size({"width": 390, "height": 844})
    await page.emulate_media(reduced_motion="reduce")
    try:
        await button("Watch Daria").click()
        await button("Restart").click()
        await expect(button("Watch Daria")).to_be_in_viewport(ratio=1)
        await button("Watch Daria").click()
        await button("Skip demo").click()
        await button("Start").click()
        await expect(daria).to_have_attribute("data-scene", "round1")
        await expect(button("I’m done")).to_be_in_viewport(ratio=1)
        assert await daria.evaluate("el => [...el.querySelectorAll('video')].every(v => v.paused)")
        await button("I’m done").click()
        await expect(daria).to_have_attribute("data-scene", "stretch")
        await button("Skip stretch").click()
    finally:
        await page.emulate_media(reduced_motion="no-preference")
        await page.set_viewport_size({"width": 1024, "height": 768})


async def check_memory_cards(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    game = page.locator(".dan-memory")
    await page.set_viewport_size({"width": 390, "height": 844})
    await expect(button("Watch Dan")).to_be_in_viewport(ratio=1)
    await button("Start").click()
    await expect(game.locator('button[aria-label^="Card "]')).to_have_count(6)
    await button("Card 1, face down").click()
    await button("Help me").click()
    await expect(button("Back to cards")).to_be_in_viewport(ratio=1)
    await button("Back to cards").click()
    await expect(game.locator('button[aria-pressed="true"][aria-label^="Card "]')).to_have_count(1)
    await button("Restart").click()
    await expect(button("Watch Dan")).to_be_visible()
    await button("Start").click()
    await expect(button("Card 1, face down")).to_be_visible()
    await expect(button("I’m done")).to_be_in_viewport(ratio=1)
    await button("I’m done").click()


async def check_painting(page):
    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    game = page.locator(".daria-paint")
    await page.set_viewport_size({"width": 390, "height": 844})
    await button("All games").click()
    await button("Play Painting with Daria").click()
    await button("Watch Daria").click()
    await button("Restart").click()
    await expect(game).to_have_attribute("data-scene", "hello")
    await button("Let’s paint!").click()

    # Starting again from the canvas gives a full painting interval.
    await page.clock.install()
    await button("Flower").click()
    await page.clock.fast_forward(55_000)
    await button("Restart").click()
    await button("Let’s paint!").click()
    await button("Flower").click()
    await page.clock.fast_forward(60_000)
    await expect(game).to_have_attribute("data-scene", "paint")
    await button("Pictures").click()

    # Both sets show the same four pictures in the same order across styles.
    sets = [
        ["Butterfly", "Paper airplane", "Flower", "Fish"],
        ["Rainbow", "House", "Kite", "Sunshine"],
    ]
    for index, names in enumerate(sets):
        if index:
            await button("More pictures").click()
        await button("Big Shapes").click()
        tiles = game.locator(".tile")
        await expect(tiles).to_have_text(names)
        simple = [await tile.locator("[data-part]").count() for tile in await tiles.all()]
        await button("More Details").click()
        await expect(tiles).to_have_text(names)
        detailed = [await tile.locator("[data-part]").count() for tile in await tiles.all()]
        assert all(0 < big < more for big, more in zip(simple, detailed))

    await button("First pictures").click()
    await expect(button("More Details")).to_have_attribute("aria-pressed", "true")
    await button("Butterfly").click()
    heart = game.locator('#sheet [data-part="leftHeart"]')
    await heart.click()
    await expect(heart).not_to_have_attribute("fill", "#fff")
    await game.locator(".zoom").click()
    assert await game.locator("#sheet").evaluate("el => el.scrollWidth > el.clientWidth")
    await game.locator(".zoom").click()
    await button("I’m done").click()
    await expect(button("Save my picture")).to_be_in_viewport(ratio=1)
    async with page.expect_download() as saved:
        await button("Save my picture").click()
    download = await saved.value
    assert download.suggested_filename == "My-Butterfly.png"
    assert (await download.path()).read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
    await button("I’m finished").click()


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True, executable_path=shutil.which('chromium'))
        context = await browser.new_context()
        base = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
        await context.route("**/*", lambda route: route.continue_()
                            if route.request.method in ("GET", "HEAD") and route.request.url.startswith(base + "/")
                            else route.abort())
        page = await context.new_page()
        await page.goto(base + "/playground")
        await page.get_by_role("heading", name="Playground", exact=True).wait_for()
        await page.wait_for_timeout(1200)
        assert page.url.endswith("/playground"), "Signed-out visitors must not be redirected to login"
        assert await page.get_by_role("button", name=re.compile("^Play ")).count() == 6
        for name in [
            "Tic-tac-toe with Dan", "Jumping jacks with Ming", "Dance & Freeze with Daria",
            "Memory Cards with Dan", "Frog hops with Ming", "Painting with Daria",
        ]:
            choice = page.get_by_role("button", name=f"Play {name}", exact=True)
            if name in ("Memory Cards with Dan", "Painting with Daria"):
                await expect(choice).to_contain_text("Play at your own pace")
            await choice.click()
            if name == "Tic-tac-toe with Dan":
                await check_tic_tac_toe(page)
            elif name == "Jumping jacks with Ming":
                await check_jumping_jacks(page)
            elif name == "Dance & Freeze with Daria":
                await check_dance_and_freeze(page)
            elif name == "Memory Cards with Dan":
                await check_memory_cards(page)
            elif name == "Frog hops with Ming":
                await check_frog_hops(page)
            else:
                await check_painting(page)
            await page.get_by_role("heading", name="Playground", exact=True).wait_for()
        await browser.close()
        print("PASS: all six standalone activities are accessible without login and return to the playground")


asyncio.run(main())
