"""Exercise real buttons on a cold start, before touching any other route."""
from journey import URL, local, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for i in range(12):
        with browser.new_context(reduced_motion="reduce", viewport={"width": 390 if i%2 else 1180,"height":820}) as ctx:
            p = local(ctx)
            p.goto(URL+"/demo", wait_until="domcontentloaded")
            p.get_by_text("Explore the app",exact=True).click()
            p.locator(".story-home").wait_for()
            assert p.evaluate("!!localStorage.getItem('storypros_demo_session')")
            assert p.url.endswith("/home")
            print("PASS", i+1, "cold demo entry", flush=True)
    with browser.new_context() as ctx:
        p = local(ctx)
        p.goto(URL+"/showcase")
        p.wait_for_load_state("networkidle")
        assert not p.locator(".sp-game, .sp-floor, .sp-door").count()
        assert p.locator("body").inner_text().strip()
        print("PASS production build keeps the opt-in Village closed")
    browser.close()
