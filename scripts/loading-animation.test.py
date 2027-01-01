"""Only the first Welcome plays the logo flight. Exercise the handoff to the creator."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
expect.set_options(timeout=20_000)


def local(route):
    request = route.request
    if (request.method in ("GET", "HEAD") and request.url.startswith(BASE + "/")
            and not urlsplit(request.url).path.startswith(("/api/", "/_server"))):
        return route.continue_()
    route.abort()


def check(browser, width, height, motion):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            reduced_motion=motion, service_workers="block")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", local)
    page.add_init_script("""{
      window.flight = false;
      window.artAt = 0;
      window.readyAt = 0;
      function frame(now) {
        if (document.querySelector('[data-room-loading] canvas')) flight = true;
        const host = document.querySelector('[data-village-frame]');
        const art = host?.querySelectorAll('img[data-room-art]');
        if (art?.length && [...art].every(el=>el.naturalWidth)) {
          if (!artAt) artAt = now;
          if (!host.inert) {readyAt = now; return;}
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }""")
    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.evaluate("""() => {
      localStorage.storypros_workspace_session = JSON.stringify({role:"parent"});
      localStorage["storypros_workspace_seeded_preview-workspace"] = "true";
    }""")
    page.goto(BASE + "/home", wait_until="domcontentloaded")
    page.wait_for_function("window.readyAt > 0")
    delay, flight = page.evaluate("[readyAt - artAt, flight]")
    assert not flight and delay < 450, (delay, flight)
    expect(page.locator("[data-room-loading]")).to_have_count(0)
    expect(page.locator(".cc-greeting h1")).to_be_focused()
    page.get_by_role("button", name="Create my character", exact=True).click()
    expect(page.get_by_role("heading", name="Choose a skin tone", exact=True)).to_be_visible()
    assert not errors, errors
    print(f"PASS  {width}x{height} {motion}: greeting ready {delay:.0f} ms after art, no flight")
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for size in [(1024, 768), (390, 844), (320, 568)]:
        check(browser, *size, "no-preference")
    check(browser, 390, 844, "reduce")
    browser.close()
