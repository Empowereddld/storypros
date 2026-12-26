"""Local, disposable Story Pros child. Run python scripts/rhyme-time.test.py <port>."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = "dan-and-the-paper-cut"
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY}"
SIZES = [(320, 568), (390, 844), (568, 320), (844, 390), (768, 1024), (1024, 768)]


def local_only(route):
    req = route.request
    path = urlsplit(req.url).path
    if (req.url.startswith(BASE + "/") and req.method in ("GET", "HEAD")
            and not path.startswith(("/api/", "/_server", "/__l5e/"))):
        return route.continue_()
    route.abort()


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(is_mobile=True, has_touch=True, service_workers="block")
        page.route("**/*", local_only)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(12000)
        page.add_init_script("""window.awards=[];window.clips=[];
          window.addEventListener("storypros:coin-earned",e=>awards.push(e.detail));
          const play=HTMLAudioElement.prototype.play;
          HTMLAudioElement.prototype.play=function(...args) {
            this.addEventListener("playing",()=>{
              clips.push(new URL(this.currentSrc).pathname.split('/').pop().split(/[.-]/)[0]);
            },{once:true});
            return play.apply(this,args)
          };""")

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def tap(name):
            button(name).tap()

        def checkpoint():
            return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

        def fits():
            for w, h in SIZES:
                page.set_viewport_size({"width": w, "height": h})
                assert page.locator(".rt-screen").evaluate("""root => {
                  const rect = root.getBoundingClientRect()
                  return root.scrollWidth <= root.clientWidth && root.scrollHeight <= root.clientHeight &&
                    [...root.querySelectorAll('button')].every(el=>{
                      const r=el.getBoundingClientRect()
                      return r.width>=43.5 && r.height>=43.5 && r.top>=rect.top &&
                        r.bottom<=rect.bottom+1 && r.left>=rect.left &&
                        r.right<=rect.right+1 && el.contains(document.elementFromPoint(
                          r.left+r.width/2,r.top+r.height/2))
                    })
                }"""), (w, h, page.locator("h1").first.inner_text())

        def check(word):
            tap(word)
            expect(button(word)).to_have_attribute("aria-pressed", "true")
            tap("Check answer")

        page.goto(BASE + "/login", wait_until="domcontentloaded")
        button("Admin shortcuts").wait_for()
        page.evaluate("""([key,childId,storyId])=>{
          localStorage.setItem("storypros_workspace_session",JSON.stringify({role:"parent"}));
          localStorage.setItem("storypros_workspace_seeded_preview-workspace","true");
          localStorage.setItem("storypros_village_sound","false");
          localStorage.setItem(key,JSON.stringify({childId,storyId,phaseIndex:14,
            phaseResults:[],savedAt:new Date().toISOString()}));
        }""", [KEY, CHILD, STORY])
        page.goto(BASE + "/story/" + STORY, wait_until="domcontentloaded")
        tap("Keep going")
        expect(page.locator(".rt-screen header")).to_contain_text("Rhyme Time")
        expect(page.locator(".rt-screen")).not_to_contain_text("Joke Time")
        fits()
        tap("Help me")
        expect(page.get_by_text("Cat and bat rhyme!", exact=True)).to_be_visible()
        fits()
        assert page.evaluate("clips") == []
        tap("Try it")
        tap("Hear cut and hat")
        page.wait_for_function("clips.length >= 2")
        assert page.evaluate("clips") == ["cut", "hat"]
        expect(button("Check answer")).to_be_disabled()
        check("hat")
        expect(page.get_by_text("Listen to the endings.", exact=True)).to_be_visible()
        fits()
        tap("Try again")
        expect(page.locator(".option .pick")).to_have_text(["nut", "bed"])
        tap("nut")
        tap("Help me")
        tap("Try it")
        expect(button("nut")).to_have_attribute("aria-pressed", "true")
        tap("Check answer")
        expect(page.get_by_text("Cut and nut rhyme!", exact=True)).to_be_visible()
        fits()
        tap("Next question")
        check("sad")
        expect(page.get_by_text("Dad and sad rhyme!", exact=True)).to_be_visible()
        assert page.evaluate("awards") == []
        tap("Finish")
        expect(page.locator(".earn")).to_contain_text("+5 coins")
        fits()
        saved = checkpoint()
        result = saved["phaseResults"][-1]
        assert saved["phaseIndex"] == 15 and result["phase"] == "phonological"
        assert result["first_attempt_accuracy"] == 0.5
        assert [(a["question_index"], a["attempt_number"], a["selected_option"], a["is_correct"])
                for a in result["attempts"]] == [(0, 1, "b", False), (0, 2, "a", True), (1, 1, "c", True)]
        tap("Play again")
        check("nut")
        tap("Next question")
        check("cup")
        tap("Try again")
        check("bell")
        tap("Try again")
        expect(page.locator(".option .pick")).to_have_text(["sad"])
        check("sad")
        tap("Finish")
        expect(page.locator(".earn")).to_have_count(0)
        assert checkpoint() == saved
        assert page.evaluate("awards.map(a=>[a.activity,a.amount])") == [["sounds", 5]]
        tap("Keep going")
        expect(page.get_by_text("Tell the Story", exact=True)).to_be_visible()
        expect(page.locator("[data-award]")).to_have_count(0)
        expect(page.locator("body")).not_to_contain_text("Sound Play")
        page.reload(wait_until="domcontentloaded")
        tap("Keep going")
        expect(page.get_by_text("Tell the Story", exact=True)).to_be_visible()
        assert page.evaluate("awards") == []
        assert not errors, errors
        browser.close()
        print("Rhyme Time layout, help, audio, retry, practice, scoring and resume passed.")


if __name__ == "__main__":
    main()
