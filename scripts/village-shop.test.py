"""Visit the shop using only a local preview child and fake coins.
Run against Vite started with dummy Supabase settings on the specified port.
"""
from pathlib import Path
import shutil
import sys

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv)>1 else 8080}"
SHOP = BASE + "/shop"
SHOTS = Path(sys.argv[2]) if len(sys.argv)>2 else None
expect.set_options(timeout=15_000)


def main():
    errors, writes = [], []

    def local_only(route):
        req = route.request
        if req.method not in ("GET", "HEAD"):
            writes.append(req.method)
        elif req.url.startswith(BASE + "/") and not req.url.startswith((BASE + "/_server", BASE + "/api/")):
            return route.continue_()
        route.abort()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        p = browser.new_page(service_workers="block", viewport={"width":1366,"height":850})
        p.set_default_timeout(12_000)
        p.route("**/*", local_only)
        p.on("pageerror", lambda error: errors.append(str(error)))
        button = lambda name: p.get_by_role("button", name=name, exact=True)
        tile = lambda name: p.locator(".product").filter(has_text=name)
        wallet = p.locator(".wallet")
        label = p.locator(".fitting-label")

        def shot(name):
            if SHOTS:
                p.mouse.move(1,1)
                p.wait_for_timeout(320)
                p.screenshot(path=str(SHOTS / (name + ".png")))

        def balance(n):
            expect(wallet).to_have_count(1)
            expect(wallet).to_have_text(f"{n} coins")

        p.goto(SHOP)
        expect(p).to_have_url(BASE + "/login")
        p.evaluate("""()=>{
          localStorage.setItem("storypros_workspace_session",JSON.stringify({role:"parent"}));
          localStorage.setItem("storypros_workspace_seeded_preview-workspace","true");
          localStorage.setItem("storypros_progress_preview-workspace-child",JSON.stringify({
             completions:[],attempts:[],currentLevel:1,streak:0,playedDates:[],paperPlanes:60}));
          localStorage.setItem("storypros_shop",JSON.stringify({
            "preview-workspace-child":["plane-classic","plane-sunset","badge-first-story"],
            "other-child":["plane-classic","outfit:star"]}));
        }""")
        p.goto(BASE+"/home")
        p.get_by_role("region",name="Story Village").get_by_role("button",name="Shop").click()
        expect(p).to_have_url(SHOP)
        expect(label).to_contain_text("Sunshine")
        balance(60)
        expect(tile("Star cape")).to_contain_text("70")
        expect(p.locator(".product")).to_have_count(9)
        p.evaluate("document.fonts.ready")
        shot("Shop")
        tile("Violet jacket").click()
        expect(label).to_contain_text("Trying on")
        expect(p.locator(".actions .buy")).to_be_enabled()
        for w,h in [(1366,850),(1024,768),(820,1180),(768,1024),(390,844),(375,667),(320,568),(844,390),(1180,820)]:
            p.set_viewport_size({"width":w,"height":h})
            expect(p.locator(".actions")).to_be_in_viewport(ratio=1)
            expect(p.locator(".fitting")).to_be_in_viewport(ratio=1)
            assert p.evaluate("""()=>document.body.scrollWidth<=innerWidth &&
              document.body.scrollHeight<=innerHeight+1 &&
              Array.from(document.querySelectorAll('.categories button,.collections button,.actions button'))
              .every(b=>b.scrollWidth<=b.clientWidth+1 && b.clientHeight>=35)"""),(w,h)
            if w in (1366,820,390):
                shot({1366:"Desktop",820:"iPad",390:"Phone"}[w])
        print("PASS  Sign-in, Village route, one balance, 9 screen sizes")
        p.locator(".actions .buy").click()
        modal = p.get_by_role("dialog")
        expect(modal).to_contain_text("25 coins")
        expect(modal).to_contain_text("35 left")
        shot("Confirm")
        button("Cancel").click()
        expect(modal).to_have_count(0)
        balance(60)
        expect(p.locator(".actions .buy")).to_be_focused()
        button("My clothes").click()
        expect(tile("Violet jacket")).to_have_count(0)
        button("Shop").click()
        tile("Star cape").click()
        expect(p.locator(".actions .buy")).to_be_disabled()
        expect(p.locator(".actions .buy")).to_contain_text("Need 10 more")
        tile("Violet jacket").click()
        p.locator(".actions .buy").click()
        button("Buy").click()
        balance(35)
        expect(label).to_contain_text("Wearing")
        p.reload()
        expect(label).to_contain_text("Violet jacket")
        balance(35)
        button("My clothes").click()
        tile("Sunshine").click()
        button("Wear").click()
        tile("Violet jacket").click()
        button("Wear").click()
        balance(35)
        expect(p.locator(".saved")).to_contain_text("Violet jacket")
        print("PASS  Free preview, cancel, insufficient coins, confirmed spend, reload and free re-wear")
        button("Shop").click()
        for group,name in [("Shoes","Rain boots"),("Hats","Royal crown"),("Extras","Backpack"),
                           ("Moves","Clap"),("Dances","Disco"),("Trails","Bubbles")]:
            button(group).click()
            tile(name).click()
            expect(label).to_contain_text(name)
            if group in ("Moves","Dances","Trails"):
                play = button("Try trail" if group=="Trails" else "Play "+name)
                play.click()
                expect(play).to_have_attribute("aria-pressed","true")
                button("Stand").click()
            if group in ("Moves","Trails"):
                button("Select").click()
            balance(35)
            shot(group)
        button("Hats").click()
        tile("Ball cap").click()
        p.locator(".actions .buy").click()
        button("Buy").click()
        balance(20)
        button("Planes & more").click()
        expect(tile("Sunset Glider")).to_contain_text("Owned")
        button("Badges").click()
        expect(tile("First Flight")).to_contain_text("Owned")
        tile("Story Master").click()
        expect(p.locator(".actions .buy")).to_have_count(0)
        button("Walls").click()
        expect(tile("Sunny Meadow")).to_be_visible()
        balance(20)
        print("PASS  Seven categories, gestures, trails, hats, old purchases and earned badges")
        button("Done").click()
        expect(button("20 coins, open shop")).to_be_visible()
        ctx_has_blue="""sel=>{const canvas=document.querySelector(sel);
          const data=canvas?.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
          if(!data) return false;
          for(let i=0;i<data.length;i+=4) if(data[i]===78 && data[i+1]===134 && data[i+2]===237) return true;
          return false;}"""
        p.wait_for_function(ctx_has_blue,arg=".village-map canvas")
        shot("Wearing")
        button("My Avatar").click()
        p.wait_for_function(ctx_has_blue,arg='[role=dialog] canvas')
        p.keyboard.press("Escape")
        p.goto(BASE+"/library")
        p.wait_for_function(ctx_has_blue,arg="canvas.player")
        shot("Portal")
        assert p.evaluate("""()=> JSON.parse(localStorage.storypros_shop)['other-child'].join()===
          'plane-classic,outfit:star' && !localStorage.getItem('storypros_outfit_other-child')""")
        print("PASS  Outfit in Village, My Avatar and Story Portal, separate sibling inventory")
        p.goto(SHOP)
        button("Hats").click()
        tile("No hat").click()
        button("Take off").click()
        p.reload()
        button("Hats").click()
        expect(label).to_contain_text("No hat")
        balance(20)
        assert not errors and not writes, (errors,writes)
        print("PASS  Remove an item, no browser errors or remote writes")
        browser.close()


if __name__ == "__main__":
    main()
