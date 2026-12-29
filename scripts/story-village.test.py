"""Browser checks for the child Home screen. Run against a loopback dev server
with dummy Supabase settings using the same port as family-onboarding.test.py.
All sessions and progress are disposable. Block network writes and off-site reads.
"""

import re
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
HOME = BASE + "/home"
FIRST = "dan-and-the-paper-cut"
THIRD = "dan-joins-the-game"
expect.set_options(timeout=15_000)


def main():
    errors, writes = [], []

    def local_only(route):
        request = route.request
        path = urlsplit(request.url).path
        if request.method not in {"GET", "HEAD"}:
            writes.append((request.method, path))
        elif request.url.startswith(BASE + "/") and not path.startswith(("/api/", "/_server")):
            return route.continue_()
        route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--disable-background-networking", "--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(
            viewport={"width": 1440, "height": 900}, service_workers="block"
        )
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", local_only)
        page.set_default_timeout(15_000)

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def home():
            page.goto(HOME, wait_until="domcontentloaded")
            expect(page.get_by_role("heading", name="Hi, Ava!")).to_be_visible()
            page.wait_for_function("""() => {
              const el=document.querySelector('.village-map canvas');
              return el?.width>300 && el.getContext('2d').getImageData(0,0,el.width,el.height)
                .data.some((v,i)=>i%4===3 && v>100);
            }""")

        page.goto(HOME, wait_until="domcontentloaded")
        expect(page).to_have_url(BASE + "/login")
        print("PASS  Home requires sign-in")

        page.evaluate("""() => {
          localStorage.setItem('storypros_workspace_session', JSON.stringify({role:'parent'}));
          localStorage.setItem('storypros_workspace_seeded_preview-workspace', 'true');
          // Returning reader. The first visit is covered in character-journey.test.py.
          localStorage.setItem('storypros_character_preview-workspace-child', JSON.stringify({
            skin:'#bd7146',hair:'#21181c',style:'waves',face:'sunny',
            outfit:'star',glasses:false,aids:false
          }));
        }""")
        home()
        village = page.get_by_role("region", name="Story Village")
        scene = village.locator("[aria-busy]")
        expect(page.get_by_role("heading", name="Dan and the Paper Cut")).to_have_count(0)
        expect(button("0 coins, open shop")).to_be_visible()
        expect(button("Clubhouse")).to_have_count(0)
        expect(button("Wave")).to_have_count(0)

        def place(name):
            return village.get_by_role("button", name=name, exact=True)

        def dashboard():
            button("My Progress").click()
            expect(page).to_have_url(HOME + "?view=dashboard")
            expect(page.get_by_role("heading", name="My Progress", exact=True)).to_be_visible()

        for w, h in [(320, 568), (390, 844), (844, 390), (820, 1180), (1024, 768), (1440, 900)]:
            page.set_viewport_size({"width": w, "height": h})
            expect(village).to_have_class(re.compile("tall" if w/h <= 0.9 else "wide"))
            for name in ["Story Portal", "Shop", "Take Flight", "My Room", "Community"]:
                expect(place(name).locator("span")).to_be_in_viewport(ratio=1)
            assert page.evaluate("""() => {
              const labels = Array.from(document.querySelectorAll('.sign'), b => b.getBoundingClientRect());
              return document.body.scrollWidth <= innerWidth && labels.length === 5 &&
                labels.every((a, i) => labels.slice(i+1).every(b => a.right <= b.left ||
                  a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom));
            }""")
            if w == 390:
                dashboard()
                expect(button("Start Story")).to_be_in_viewport()
                button("Back to Village").click()
                expect(page).to_have_url(HOME)
            if w == 844:
                button("Menu").click()
                expect(button("My Progress")).to_be_visible()
                page.keyboard.press("Escape")
                expect(button("Menu")).to_be_focused()
        print("PASS  Five distinct destinations and responsive navigation on phone, tablet and desktop")

        # Check walking on the canvas without relying on test-only app hooks.
        actor = page.get_by_role("button", name=re.compile("Walk in the clearing"))
        before = page.evaluate("document.querySelector('canvas').toDataURL()")
        actor.press("ArrowRight")
        page.wait_for_function("old => document.querySelector('canvas').toDataURL() !== old", arg=before)
        place("Shop").click()
        expect(scene).to_have_attribute("aria-busy", "true")
        page.keyboard.press("Escape")
        expect(scene).to_have_attribute("aria-busy", "false")
        expect(page).to_have_url(HOME)
        place("Community").click()
        expect(page.get_by_role("dialog", name="Community")).to_be_visible()
        expect(page.get_by_text("Coming soon to Story Village.")).to_be_visible()
        page.keyboard.press("Escape")
        expect(place("Community")).to_be_focused()
        button("Sound effects").click()
        expect(button("Sound effects")).to_have_attribute("aria-pressed", "false")
        button("Settings").click()
        expect(page.get_by_role("switch", name="Sound effects")).not_to_be_checked()
        page.get_by_role("switch", name="Reduce motion").click()
        page.keyboard.press("Escape")
        home()
        expect(button("Sound effects")).to_have_attribute("aria-pressed", "false")
        for name in ("Take Flight", "My Room"):
            place(name).click()
            expect(page.locator(".mapscene")).to_have_attribute("aria-busy", "false")
            expect(page.get_by_role("dialog", name=name)).to_be_visible(timeout=700)
            button("Back to Village").click()
        button("My Avatar").click()
        expect(page.get_by_role("img", name="Your Village avatar")).to_be_visible()
        page.keyboard.press("Escape")
        print("PASS  Avatar movement, cancelled entry, sound, reduced motion and dialog focus")

        dashboard()
        expect(page.get_by_role("heading", name="Dan and the Paper Cut")).to_be_visible()
        expect(button("Start Story")).to_be_visible()
        for name in ("This week", "0 coins", "New Words"):
            expect(page.get_by_role("heading", name=name, exact=True)).to_be_visible()
        expect(page.get_by_role("progressbar")).to_have_count(0)
        expect(page.get_by_role("heading", name="Talk Together")).to_have_count(0)
        expect(page.get_by_text("Finish a story or 3 activities for a star.")).to_be_visible()
        expect(page.locator(".word button")).to_have_count(3)
        page.reload(wait_until="domcontentloaded")
        expect(button("Start Story")).to_be_visible()
        button("Visit Shop").click()
        expect(page).to_have_url(BASE + "/shop")
        home()
        button("Rewards").click()
        expect(page).to_have_url(BASE + "/achievements")
        home()
        place("Shop").click()
        expect(page).to_have_url(BASE + "/shop")
        home()
        place("Story Portal").click()
        expect(page).to_have_url(BASE + "/library")
        expect(page.get_by_role("heading", name="Story Portal")).to_be_visible()
        expect(page.locator(".turnDoor")).to_have_count(1)
        expect(page.locator(".go")).to_have_text("Start Story")
        expect(button("Sound effects")).to_have_attribute("aria-pressed", "false")
        button("Back to Village").click()
        button("Settings").click()
        button("Map").click()
        expect(page).to_have_url(BASE + "/map")
        page.get_by_role("link", name="Home", exact=True).click()
        expect(page).to_have_url(HOME)
        print("PASS  My Progress, words, rewards, shop, library, map and Home")

        lock = page.get_by_role("button", name=re.compile("Grown-ups"))
        lock.click()
        expect(page).to_have_url(HOME)
        lock.click(delay=2250)
        expect(page).to_have_url(BASE + "/settings")
        home()
        dashboard()
        button("Start Story").click()
        expect(page).to_have_url(BASE + "/story/" + FIRST)
        print("PASS  Grown-ups hold and first story access")

        page.evaluate("""first => {
          localStorage.setItem("storypros_progress_preview-workspace-child", JSON.stringify({
            completions:[{storyId:first,completedAt:new Date().toISOString()}],
            attempts:[], paperPlanes:60, currentLevel:1, streak:1
          }));
        }""", FIRST)
        home()
        expect(button("60 coins, open shop")).to_be_visible()
        dashboard()
        expect(page.get_by_role("heading", name="60 coins")).to_be_visible()
        button("Show a possible answer").click()
        expect(page.get_by_text("Dan took a deep breath.")).to_be_visible()
        button("Show question").click()
        expect(page.get_by_text("What helped Dan feel calm?")).to_be_visible()
        expect(page.get_by_text("You finished Dan’s story!")).to_be_visible()
        expect(page.get_by_text("1 practice day", exact=True)).to_be_visible()
        button("Read Again").click()
        expect(page).to_have_url(BASE + "/story/" + FIRST)
        page.goto(BASE + "/story/" + THIRD, wait_until="domcontentloaded")
        expect(page).to_have_url(re.compile(r"/paywall"))
        print("PASS  Free readers can replay Dan and the Paper Cut. Locked stories stay locked")

        page.evaluate("""storyId => {
          const childId = 'preview-workspace-child';
          localStorage.setItem('storypros_subscriptions',JSON.stringify({
            children:{[childId]:{childId,tier:'premium'}}
          }));
          localStorage.setItem('storypros_checkpoint_' + childId + '_' + storyId, JSON.stringify({
            storyId,childId,phaseIndex:4,phaseResults:[],savedAt:new Date().toISOString()
          }));
        }""", THIRD)
        home()
        dashboard()
        expect(page.get_by_text("4 of 19 parts")).to_be_visible()
        expect(page.get_by_role("progressbar")).to_have_attribute("max", "19")
        button("Continue Story").click()
        expect(page).to_have_url(BASE + "/story/" + THIRD)
        expect(button("Keep going")).to_be_visible()
        expect(button("Start over")).to_be_visible()
        assert not writes, writes
        assert not errors, errors
        print("PASS  Saved checkpoint opens the resume prompt. No network writes or page errors")
        browser.close()


if __name__ == "__main__":
    main()
