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
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader"])
        p = browser.new_page(service_workers="block", viewport={"width":1366,"height":850})
        p.set_default_timeout(30_000)
        p.route("**/*", local_only)
        p.on("pageerror", lambda error: errors.append(str(error)))
        button = lambda name: p.get_by_role("button", name=name, exact=True)
        tile = lambda name: p.locator(".product").filter(has_text=name)
        wallet = p.locator(".wallet")
        label = p.locator(".fitting [role=status]")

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
          localStorage.setItem("storypros_character_preview-workspace-child", JSON.stringify({
            skin:"#bd7146", hair:"#21181c", style:"waves", outfit:"star", face:"sunny",
            glasses:false, aids:false}));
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
        expect(p.locator(".product")).to_have_count(6)
        expect(p.locator(".fitting-label")).to_have_count(0)
        expect(button("Stand")).to_have_count(0)
        expect(tile("Sunshine")).to_contain_text("Wearing")
        p.evaluate("document.fonts.ready")
        shot("Shop")
        tile("Pilot jacket").click()
        expect(label).to_contain_text("Pilot jacket")
        expect(tile("Sunshine")).to_contain_text("Owned")
        expect(p.locator(".actions .buy")).to_contain_text("35 coins")
        button("Undo").click()
        expect(label).to_contain_text("Sunshine")
        balance(60)
        tile("Pilot jacket").click()
        for w,h in [(1366,850),(1024,768),(820,1180),(768,1024),(390,844),(375,667),(320,568),(844,390),(667,375),(1180,820)]:
            p.set_viewport_size({"width":w,"height":h})
            expect(p.locator(".actions")).to_be_in_viewport(ratio=1)
            expect(p.locator(".fitting")).to_be_in_viewport(ratio=1)
            assert p.evaluate("""()=>document.body.scrollWidth<=innerWidth &&
              document.body.scrollHeight<=innerHeight+1 &&
              Array.from(document.querySelectorAll('.categories button,.collections button,.actions button'))
              .every(b=>b.scrollWidth<=b.clientWidth+1 && b.clientHeight>=35)"""),(w,h)
            if w in (1366,820,390):
                shot({1366:"Desktop",820:"iPad",390:"Phone"}[w])
        print("PASS  Sign-in, Village route, one balance, six choices and ten screen sizes")
        p.locator(".actions .buy").click()
        modal = p.get_by_role("dialog")
        expect(modal).to_contain_text("Buy Pilot jacket?")
        expect(modal).to_contain_text("35 coins")
        expect(modal).to_contain_text("25 left")
        shot("Confirm")
        button("Cancel").click()
        expect(modal).to_have_count(0)
        balance(60)
        expect(p.locator(".actions .buy")).to_be_focused()
        button("My clothes").click()
        expect(tile("Pilot jacket")).to_have_count(0)
        button("Shop").click()
        button("Previous items").click()
        expect(tile("Violet jacket")).to_contain_text("25")
        tile("Star cape").click()
        expect(p.locator(".actions .buy")).to_be_disabled()
        expect(p.locator(".actions .buy")).to_contain_text("Need 10 more")
        button("Next items").click()
        tile("Pilot jacket").click()
        p.locator(".actions .buy").click()
        modal.locator(".buy").click()
        balance(25)
        expect(p.locator(".saved")).to_contain_text("Wearing")
        p.reload()
        expect(label).to_contain_text("Pilot jacket")
        balance(25)
        button("My clothes").click()
        tile("Sunshine").click()
        button("Wear").click()
        expect(tile("Sunshine")).to_contain_text("Wearing")
        tile("Pilot jacket").click()
        button("Wear").click()
        balance(25)
        expect(tile("Pilot jacket")).to_contain_text("Wearing")
        print("PASS  Free preview, undo, cancel, insufficient coins, confirmed spend, reload and free re-wear")

        button("Shop").click()
        for group,second,names in [
            ("Clothes",False,["Petal dress","Star jacket"]),
            ("Clothes",True,["Dino hoodie","Kitty hoodie","Race suit","Moon dress"]),
            ("Shoes",False,["Bolt kicks","Bow shoes","Star boots","Rain boots"]),
            ("Hats",False,["Flower crown","Royal crown"]),
            ("Extras",False,["Jet pack","Pilot goggles","Backpack"]),
            ("Trails",False,["Paper planes"]),
        ]:
            button(group).click()
            if second:
                button("Next items").click()
            for name in names:
                tile(name).click()
                expect(label).to_contain_text(name)
                expect(tile(name)).to_have_attribute("aria-pressed","true")
                balance(25)
            shot(group)
        print("PASS  All fourteen additions, previous stock and free fitting across pages")

        # An action starts immediately on tap, stops, and can play again.
        button("Actions").click()
        p.evaluate("""()=>{
            const clear=CanvasRenderingContext2D.prototype.clearRect;
            window.framesDrawn=0;
            CanvasRenderingContext2D.prototype.clearRect=function(...args){
              if(this.canvas.closest('.fitting')) window.framesDrawn++;
              return clear.apply(this,args);
            };
        }""")
        for _ in range(2):
            p.evaluate("window.framesDrawn=0")
            tile("Joy jump").click()
            p.wait_for_function("window.framesDrawn>4")
            p.wait_for_timeout(2400)
            count=p.evaluate("window.framesDrawn")
            p.wait_for_timeout(250)
            assert p.evaluate("window.framesDrawn")==count
        button("Next items").click()
        tile("Disco").click()
        expect(label).to_contain_text("Disco")
        tile("Clap").click()
        button("Use").click()
        expect(tile("Clap")).to_contain_text("In use")
        button("Trails").click()
        tile("Bubbles").click()
        button("Use").click()
        expect(tile("Bubbles")).to_contain_text("In use")
        balance(25)
        button("Hats").click()
        tile("Ball cap").click()
        p.locator(".actions .buy").click()
        modal.locator(".buy").click()
        balance(10)
        button("Planes").click()
        expect(tile("Sunset Glider")).to_contain_text("Owned")
        button("Badges").click()
        expect(tile("First Flight")).to_contain_text("Owned")
        tile("Story Master").click()
        expect(p.locator(".actions .buy")).to_have_count(0)
        button("Walls").click()
        expect(tile("Sunny Meadow")).to_be_visible()
        balance(10)
        print("PASS  Actions play once and replay on tap, trails, hats, old purchases and earned badges")
        button("Done").click()
        expect(button("10 coins, open shop")).to_be_visible()
        ctx_has_blue="""sel=>{const canvas=document.querySelector(sel);
          const data=canvas?.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
          if(!data) return false;
          for(let i=0;i<data.length;i+=4) if(data[i+3]>220 && data[i+2]>180 &&
                data[i+2]>data[i]+75 && data[i+1]>data[i]+22) return true;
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
        button("Next items").click()
        tile("No hat").click()
        button("Take off").click()
        p.reload()
        button("Hats").click()
        expect(label).to_contain_text("No hat")
        balance(10)
        assert not errors and not writes, (errors,writes)
        print("PASS  Remove an item, no browser errors or remote writes")
        browser.close()


if __name__ == "__main__":
    main()
