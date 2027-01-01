"""Run against a loopback Vite server with dummy Supabase settings, passing its port."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
expect.set_options(timeout=25_000)


def check(browser, width, height, door, path, back, x, y):
    errors, held, pictures = [], [], []
    page = browser.new_page(viewport=dict(width=width, height=height), service_workers="block")
    page.add_init_script("""(() => {
      window.roomContexts = new Set();
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        const result = get.call(this, type, ...args);
        if (type === "webgl2" && result) roomContexts.add(result);
        return result;
      };
    })()""")
    page.on("pageerror", lambda error: errors.append(str(error)))

    def local_only(route):
        req = route.request
        url = urlsplit(req.url).path
        if req.method != "GET" or not req.url.startswith(BASE + "/") or url.startswith(("/api/", "/_server")):
            return route.abort()
        if req.resource_type == "image":
            pictures.append(url.rsplit("/", 1)[-1])
        if not held and req.resource_type == "image" and url.endswith(("/village.webp", "/village-portrait.webp")):
            held.append(route)  # Delay only the actual painting, never its JS import.
            return
        route.continue_()

    page.route("**/*", local_only)
    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.evaluate("""() => {
      localStorage.storypros_workspace_session = JSON.stringify({role:'parent'});
      localStorage['storypros_workspace_seeded_preview-workspace'] = 'true';
      localStorage['storypros_character_preview-workspace-child'] = JSON.stringify({
        skin:'#bd7146',hair:'#21181c',style:'waves',face:'sunny',
        outfit:'star',glasses:false,aids:false
      });
      localStorage.storypros_village_sound = 'false';
    }""")
    page.goto(BASE + "/home", wait_until="domcontentloaded")
    page.locator(".village-map .painting").wait_for(state="attached")
    page.evaluate("""() => {
      // Save the actual canvas by reference. Its pixels survive removal from the DOM.
      window.departure = document.querySelector('.village-map canvas');
      window.opaque = (el,x,y) => {
        const w=el.width, h=el.height;
        if (!w || !h) return false;
        const data=el.getContext('2d').getImageData((x-.05)*w,(y-.1)*h,.1*w,.1*h).data;
        return data.some((v,i)=>i%4===3 && v>245);
      };
    }""")
    # A cold open needs a cover. It must not trigger a second welcome flight.
    loading = page.locator("[data-room-loading]")
    expect(loading).to_have_text("Loading Story Pros…")
    expect(loading.locator("canvas")).to_have_count(0)
    expect(loading.locator("img")).to_be_visible()
    page.wait_for_function("() => opaque(departure, .5, .94)")
    assert held and page.evaluate("""() => {
      const img=document.querySelector('.village-map .painting');
      return !img.complete && !!img.closest('[inert]') &&
        !!document.elementFromPoint(innerWidth/2,innerHeight/2).closest('[data-room-loading]');
    }"""), "Exposed a partially loaded village"
    held[0].continue_()
    page.wait_for_function("() => !document.querySelector('[data-room-loading]')")
    hall = "hall-portrait.webp" if width < height else "hall.webp"
    assert {hall, "shop.webp", "slide-01.webp"} <= set(pictures), pictures
    assert len({img for img in pictures if img.startswith("hall")}) == 1
    page.evaluate("""() => {
      window.flashes = 0;
      function checkFrame() {
        if (document.querySelector('[data-room-loading]')) flashes++;
        requestAnimationFrame(checkFrame);
      }
      requestAnimationFrame(checkFrame);
    }""")
    count = page.evaluate("roomContexts.size")
    village = page.get_by_role("region", name="Story Village")
    village.get_by_role("button", name=door, exact=True).click()
    expect(page).to_have_url(BASE + path)
    page.wait_for_function("() => !departure.isConnected")
    button = page.get_by_role("button", name=back, exact=True)
    expect(button).to_be_visible()
    assert page.evaluate("""([x,y])=> opaque(departure,x,y)
      && !opaque(departure,.5,.94)""", [x, y]), f"{door} reset the avatar before leaving"
    button.click()
    expect(page).to_have_url(BASE + "/home")
    expect(village).to_be_visible()
    expect(page.locator("[data-room-loading]")).to_have_count(0)
    assert page.evaluate("""()=> document.querySelector('.village-map .painting').naturalWidth > 0
      && opaque(document.querySelector('.village-map canvas'), .5, .94)
      && !document.querySelector('[data-room-loading]')"""), "Incomplete village on return"
    assert page.evaluate("flashes") == 0, f"{door} flashed a loader on a warm visit or return"
    assert page.evaluate("roomContexts.size") == count, "A room recreated the avatar renderer"
    assert not errors, errors
    page.close()
    print("PASS  Delayed painting, door handoff and return", door, width, height)


def slow_picture(browser):
    held, errors = [], []
    page = browser.new_page(viewport=dict(width=390, height=844), reduced_motion="reduce",
                            service_workers="block")
    page.on("pageerror", lambda error: errors.append(str(error)))

    def local_only(route):
        req = route.request
        url = urlsplit(req.url).path
        if req.method != "GET" or not req.url.startswith(BASE + "/") or url.startswith(("/api/", "/_server")):
            return route.abort()
        if req.resource_type == "image" and url.endswith("/hall-portrait.webp") and not held:
            held.append(route)
            return
        route.continue_()

    page.route("**/*", local_only)
    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.evaluate("""() => {
      localStorage.storypros_workspace_session = JSON.stringify({role:'parent'});
      localStorage['storypros_workspace_seeded_preview-workspace'] = 'true';
      localStorage['storypros_character_preview-workspace-child'] = JSON.stringify({
        skin:'#bd7146',hair:'#21181c',style:'waves',face:'sunny',
        outfit:'yellow',glasses:false,aids:false
      });
      localStorage.storypros_village_sound = 'false';
    }""")
    page.goto(BASE + "/home", wait_until="domcontentloaded")
    village = page.get_by_role("region", name="Story Village")
    expect(village).to_be_visible()
    assert held
    village.get_by_role("button", name="Story Portal", exact=True).click()
    expect(page.locator(".room-progress")).to_be_visible(timeout=5000)
    assert village.is_visible() and not page.locator("[data-room-loading]").count()
    held[0].continue_()
    expect(page.locator(".story-portal:not([inert]) .mainDoor")).to_be_enabled()
    expect(page.locator(".room-progress")).to_have_count(0)
    assert not errors, errors
    page.close()
    print("PASS  Delayed Portal painting keeps the village visible until ready")


def slow_portal(browser):
    # Withhold the route module, then a different book. The route gets feedback,
    # but a secondary illustration must never delay the main book or back button.
    module, hidden, errors = [], [], []
    page = browser.new_page(viewport=dict(width=390, height=844), reduced_motion="reduce",
                            service_workers="block")
    page.on("pageerror", lambda error: errors.append(str(error)))

    def local_only(route):
        req = route.request
        url = urlsplit(req.url).path
        if req.method != "GET" or not req.url.startswith(BASE + "/") or url.startswith(("/api/", "/_server")):
            return route.abort()
        if url.endswith("/LibraryScreen.tsx") and not module:
            module.append(route)
            return
        if req.resource_type == "image" and "dan-joins-the-game/slide-01" in url and not hidden:
            hidden.append(route)
            return
        route.continue_()

    page.route("**/*", local_only)
    page.goto(BASE + "/login", wait_until="domcontentloaded")
    page.evaluate("""() => {
      const childId = 'preview-workspace-child';
      localStorage.storypros_workspace_session = JSON.stringify({role:'parent'});
      localStorage['storypros_workspace_seeded_preview-workspace'] = 'true';
      localStorage.storypros_subscriptions = JSON.stringify({children:{[childId]:{childId,tier:'premium'}}});
      localStorage.storypros_village_sound = 'false';
    }""")
    page.goto(BASE + "/home?view=dashboard", wait_until="domcontentloaded")
    portal = page.get_by_role("button", name="Story Portal", exact=True)
    if not portal.is_visible():
        page.get_by_role("button", name="Menu", exact=True).click()
    portal.filter(visible=True).first.click()
    expect(page).to_have_url(BASE + "/library")
    loading = page.locator("[data-room-loading]")
    expect(page.locator(".room-progress")).to_be_visible(timeout=5000)
    expect(loading).to_have_count(0)
    expect(page.locator("[data-village-frame] .story-village")).to_be_visible()
    assert module
    module[0].continue_()
    main = page.locator(".story-portal:not([inert]) .mainDoor")
    expect(main).to_be_enabled()
    expect(loading).to_have_count(0)
    assert hidden, "Secondary image was not delayed"
    hidden[0].abort()
    main.click()
    expect(page.locator("[data-read-along]")).to_be_visible()
    page.get_by_role("button", name="Quit story", exact=True).click()
    expect(main).to_be_enabled()
    assert not errors, errors
    page.close()
    print("PASS  Delayed portal, failed secondary cover, reduced motion and reader round trip")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"])
        check(browser, 390, 844, "Story Portal", "/library", "Back to Village", .5, .272)
        check(browser, 1024, 768, "Shop", "/shop", "Village", .228, .378)
        slow_picture(browser)
        slow_portal(browser)
        browser.close()
