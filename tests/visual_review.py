"""Real visual pairs, captured at the same three sizes in each build.
Run from the experimental checkout against each local preview in turn.
"""
from journey import boot, local, run, shot, sync_playwright, URL, OUT, json

SIZES = {"phone": (390, 844), "tablet": (820, 1180), "desktop": (1280, 800)}

def collect(browser):
    ctx = browser.new_context(reduced_motion="reduce")
    page = local(ctx)
    boot(page)
    def views(label):
        if label not in ("home", "library", "map", "dashboard", "page2",
                         "comprehension", "delayed-retell", "story-complete"):
            return
        for kind, (width, height) in SIZES.items():
            page.set_viewport_size(dict(width=width, height=height))
            page.evaluate("document.fonts.ready.then(()=>true)")
            page.evaluate("Promise.allSettled([...document.images].map(i=>i.decode())).then(()=>true)")
            shot(page, kind+"-"+label, 330)
        print("Captured", label, flush=True)
    for route in ("library", "map", "dashboard"):
        page.goto(URL + "/" + route)
        page.wait_for_load_state("networkidle")
        views(route)
    page.goto(URL + "/home")
    page.locator(".story-home").wait_for()
    run(page, 3, inspect=views)
    ctx.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        collect(browser)
        browser.close()
