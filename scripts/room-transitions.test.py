"""Run against a loopback Vite server with dummy Supabase settings, passing its port."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
expect.set_options(timeout=25_000)


def check(browser, width, height, door, path, back, x, y):
    errors, held = [], []
    page = browser.new_page(viewport=dict(width=width, height=height), service_workers="block")
    page.on("pageerror", lambda error: errors.append(str(error)))

    def local_only(route):
        req = route.request
        url = urlsplit(req.url).path
        if req.method != "GET" or not req.url.startswith(BASE + "/") or url.startswith(("/api/", "/_server")):
            return route.abort()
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
    page.wait_for_function("() => opaque(departure, .5, .94)")
    assert held and page.evaluate("""() => {
      const img=document.querySelector('.village-map .painting');
      return !img.complete && !!img.closest('[inert]') &&
        !!document.elementFromPoint(innerWidth/2,innerHeight/2).closest('[data-room-loading]');
    }"""), "Exposed a partially loaded village"
    held[0].continue_()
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
    assert not errors, errors
    page.close()
    print("PASS  Delayed painting, door handoff and return", door, width, height)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"])
        check(browser, 390, 844, "Story Portal", "/library", "Back to Village", .5, .272)
        check(browser, 1024, 768, "Shop", "/shop", "Village", .228, .378)
        browser.close()
