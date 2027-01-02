"""Playwright integration check. Use a local dev server with dummy Supabase settings.

Only the disposable editor child is used. No external requests or writes.
Run from the repository root with python scripts/story-portal.test.py <port>.
"""
import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
PORTAL = BASE + "/library"
PROGRESS = BASE + "/home?view=dashboard"
CHILD = "preview-workspace-child"
STORY = json.loads(Path("content/story-01-dan-and-the-paper-cut.json").read_text())
TITLE = STORY["title"]
expect.set_options(timeout=15_000)


def swipe(page, x, dx):
    session = page.context.new_cdp_session(page)
    for i in range(11):
        session.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if i == 0 else "touchMove",
            "touchPoints": [{"x": x + dx * i / 10, "y": 394}],
        })
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()


def main():
    errors, writes = [], []
    # Local Vite has no Lovable asset proxy. Use the paired illustration for
    # that URL in tests, leaving the production resolver and its URLs untouched.
    assets = {}
    for pointer in Path("src/assets/stories").rglob("*.asset.json"):
        file = Path(str(pointer).removesuffix(".asset.json"))
        if file.exists():
            assets[json.loads(pointer.read_text())["url"]] = file

    def local_only(route):
        request = route.request
        path = urlsplit(request.url).path
        if request.method not in {"GET", "HEAD"}:
            writes.append((request.method, path))
        elif request.url.startswith(BASE + "/") and not path.startswith(("/api/", "/_server")):
            if path in assets:
                return route.fulfill(path=assets[path])
            return route.continue_()
        route.abort()

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 1180, "height": 820},
                                has_touch=True, service_workers="block")
        page.route("**/*", local_only)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(15_000)

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def goto(url):
            page.goto(url, wait_until="domcontentloaded")

        def state():
            return page.evaluate("child => JSON.parse(localStorage.getItem('storypros_progress_'+child))", CHILD)

        def near_end():
            # Resume from a previous session at its last activity.
            page.evaluate("""([childId,storyId])=>{
              localStorage.setItem('storypros_checkpoint_'+childId+'_'+storyId,JSON.stringify({
                phaseIndex:18,phaseResults:[],childId,storyId,savedAt:new Date().toISOString()
              }))
            }""", [CHILD, STORY["id"]])
            goto(PORTAL)
            expect(primary).to_have_text("Continue Story")
            primary.click()
            button("Keep going").click()
            button("Start").click()
            button("A hug").click()
            button("Finish story").click()
            button("Continue").click()
            expect(page).to_have_url(PORTAL)
            expect(primary).to_have_text("Read Again")

        primary = page.locator(".mainDoor .go")
        title = page.locator(".mainDoor strong")
        goto(PORTAL)
        expect(page).to_have_url(BASE + "/login")
        page.evaluate("""()=>{
          localStorage.setItem('storypros_workspace_session',JSON.stringify({role:'parent'}));
          localStorage.setItem('storypros_workspace_seeded_preview-workspace','true');
          // This reader has completed character creation and can return to the village.
          localStorage.setItem('storypros_character_preview-workspace-child', JSON.stringify({
            skin:'#bd7146',hair:'#21181c',style:'waves',face:'sunny',
            outfit:'star',glasses:false,aids:false
          }));
        }""")
        goto(PORTAL)
        expect(title).to_have_text(TITLE)
        expect(primary).to_have_text("Start Story")
        expect(page.locator(".change,.dots,.flank")).to_have_count(0)
        expect(page.locator(".player")).to_have_css("filter", re.compile("portal-lightEdge"))
        swipe(page,665,-140)
        expect(page.locator(".hall")).to_have_attribute("aria-busy","false")
        expect(page).to_have_url(PORTAL)
        for w,h in [(320,568),(390,844),(820,1180),(844,390),(1180,820),(1440,900)]:
            page.set_viewport_size({"width":w,"height":h})
            expect(primary).to_be_in_viewport(ratio=1)
            expect(button("Back to Village")).to_be_in_viewport(ratio=1)
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
        primary.click()
        expect(page.locator(".hall")).to_have_attribute("aria-busy","true")
        page.keyboard.press("Escape")
        expect(page.locator(".hall")).to_have_attribute("aria-busy","false")
        button("Sound effects").click()
        primary.click()
        expect(page).to_have_url(BASE + "/story/" + STORY["id"])
        reader = page.locator("[data-read-along]")
        expect(reader.get_by_role("heading")).to_have_text(TITLE)
        expect(button("Clues")).to_have_attribute("aria-pressed", "true")
        expect(reader.get_by_text("Mom", exact=True)).to_be_visible()
        button("Clues").click()
        expect(button("Clues")).to_have_attribute("aria-pressed", "false")
        expect(reader.get_by_text("Mom", exact=True)).to_have_count(0)
        button("Clues").click()
        expect(reader.get_by_text("Mom", exact=True)).to_be_visible()
        expect(reader.get_by_text("Dan", exact=True)).to_be_visible()
        highlighted = reader.locator("p span[class]")
        expect(highlighted).to_have_count(0)
        button("Listen").click()
        expect(highlighted).to_have_text("On Friday,")
        expect(highlighted).to_have_text("Dan and his mom")
        button("Stop").click()
        expect(highlighted).to_have_count(0)
        button("Listen").click()
        button("Next").click()
        expect(highlighted).to_have_count(0)
        expect(button("Listen")).to_be_visible()
        expect(reader.get_by_text("Daria’s house", exact=True)).to_be_visible()
        expect(page.get_by_text("2 of 6",exact=True)).to_be_visible()
        button("Quit story").click()
        expect(primary).to_have_text("Continue Story")
        button("Back to Village").click()
        button("My Progress").click()
        expect(page.get_by_text("Page 2 of 6")).to_be_visible()
        expect(page.locator(".starred,.talk")).to_have_count(0)
        button("Continue Story").click()
        expect(page.get_by_text("2 of 6",exact=True)).to_be_visible()
        print("PASS  Free Portal, small screens, cancellable entry, reading page saved and restored")

        expect(button("Clues")).to_have_attribute("aria-pressed", "true")
        button("Previous page").click()
        for i,slide in enumerate(STORY["slides"]):
            expect(reader.locator("main p")).to_have_text(slide["text"])
            expect(highlighted).to_have_count(0)
            for w,h in [(320,568),(390,844),(820,1180),(844,390),(1180,820)]:
                page.set_viewport_size({"width":w,"height":h})
                assert reader.evaluate("""el => {
                    const art = el.querySelector("main > div").getBoundingClientRect();
                    const labels = [...el.querySelectorAll("main > div span")];
                    return el.scrollWidth <= el.clientWidth && labels.length && labels.every(item => {
                        const rect = item.getBoundingClientRect();
                        return rect.left >= art.left && rect.right <= art.right &&
                            rect.top >= art.top && rect.bottom <= art.bottom;
                    });
                }"""),(i,w,h)
                expect(button("Done" if i == 5 else "Next")).to_be_in_viewport(ratio=1)
            button("Done" if i == 5 else "Next").click()
        print("PASS  Clues, narration highlights, stop and all six reading pages on phones and tablets")
        expect(page.get_by_role("heading", name="Question Time")).to_be_visible()
        button("Start").click()
        questions=STORY["comprehension_questions"]
        expect(button("Clues")).to_have_attribute("aria-pressed", "true")
        button("Clues").click()
        expect(page.locator('[data-answer-option] [style*=background-image]')).to_have_count(0)
        button("Clues").click()
        for i,question in enumerate(questions):
            if question["story_element"] == "emotion":
                expect(page.locator(".qt-illustration img")).to_have_attribute("src", re.compile("after-breath"))
            expect(page.locator('[data-answer-option] [style*=background-image]')).to_have_count(len(question["options"]))
            answer=next(a["id"] for a in question["options"] if a.get("correct"))
            page.locator(f'[data-answer-option="{answer}"] button').first.click()
            button("Check my answer").click()
            button("That’s my answer").click()
            button("Finish" if i==len(questions)-1 else "Next question").click()
        expect(page.get_by_role("heading", name="Put It In Order")).to_be_visible()
        assert sum(next(iter(state()["practice"].values())).values())==2
        button("Start").click()
        button("Dan felt scared and took a deep breath.").click()
        button("Check my answer").click()
        expect(button("That’s my order")).to_be_visible()
        page.wait_for_timeout(400)
        button("That’s my order").click()
        button("Finish").click()
        page.wait_for_function("id=>JSON.parse(localStorage.getItem('storypros_checkpoint_'+id)).phaseIndex===5",
                               arg=CHILD+"_"+STORY["id"])
        goto(PROGRESS)
        expect(page.locator(".starred")).to_have_count(1)
        expect(page.locator(".talk")).to_have_count(0)
        expect(page.get_by_text("You practised this week!")).to_be_visible()
        button("About this week").click()
        expect(page.get_by_role("dialog").get_by_text("3 activities",exact=True)).to_be_visible()
        page.keyboard.press("Escape")
        expect(button("About this week")).to_be_focused()
        print("PASS  Read & Listen, all questions and sequencing together earn one practice star")

        near_end()
        expect(page.locator(".dots")).to_have_count(0)
        goto(PROGRESS)
        expect(page.get_by_text("You finished Dan’s story!")).to_be_visible()
        expect(page.locator(".starred")).to_have_count(1)
        expect(page.locator(".talk")).to_be_visible()
        coins=state()["paperPlanes"]
        page.evaluate("""childId=>localStorage.setItem('storypros_subscriptions',JSON.stringify({
             children:{[childId]:{childId,tier:'premium'}}
        }))""",CHILD)
        near_end()
        assert state()["paperPlanes"]==coins
        expect(page.locator(".dots i")).to_have_count(4)
        expect(page.locator(".next")).to_have_accessible_name(re.compile("Puzzle"))
        expect(page.locator(".flank .fresh")).to_have_count(1)
        goto(PROGRESS)
        expect(page.locator(".starred")).to_have_count(1)
        expect(page.get_by_text("You finished Dan’s story 2 times!")).to_be_visible()
        print("PASS  Two finishes, one day, one unlock and no duplicate coin bonus")

        # Old accounts could already have finished a book outside the first three.
        page.evaluate("""id=>{
            const key='storypros_progress_'+id;
            const saved=JSON.parse(localStorage.getItem(key));
            saved.completions.unshift({...saved.completions[0],storyId:'daria-and-the-puzzle-piece',
                                      completedAt:'2020-01-01T12:00:00Z'});
            localStorage.setItem(key, JSON.stringify(saved));
        }""", CHILD)
        goto(PORTAL)
        expect(page.locator(".dots i")).to_have_count(5)
        expect(primary).to_have_text("Read Again")
        print("PASS  Older books remain available alongside three unfinished choices")

        page.evaluate("id=>localStorage.removeItem('storypros_progress_'+id)", CHILD)
        goto(PORTAL)
        expect(page.locator(".dots i")).to_have_count(3)
        expect(page.locator(".flank")).to_have_count(2)
        page.locator(".next").click()
        expect(title).to_contain_text("Carnival")
        page.locator(".flank").first.click()
        expect(title).to_have_text(TITLE)
        page.locator(".mainDoor").focus()
        page.keyboard.press("ArrowLeft")
        expect(title).to_have_text("Dan Joins the Game")
        expect(page.locator(".mainDoor")).to_be_focused()
        page.set_viewport_size({"width":390,"height":844})
        page.wait_for_timeout(550)
        swipe(page,255,-175)
        expect(title).to_have_text(TITLE)
        page.wait_for_timeout(550)
        swipe(page,90,180)
        expect(title).to_have_text("Dan Joins the Game")
        expect(page).to_have_url(PORTAL)
        page.emulate_media(reduced_motion="reduce")
        button("Settings").click()
        expect(page.get_by_role("switch",name="Reduce motion")).to_be_disabled()
        clues = page.get_by_role("switch", name="Story Clues")
        clues.focus()
        before = clues.get_attribute("aria-checked")
        page.keyboard.press("Space")
        expect(clues).to_have_attribute("aria-checked", "false" if before == "true" else "true")
        page.keyboard.press("Escape")
        expect(page.get_by_role("dialog")).to_have_count(0)
        expect(page).to_have_url(PORTAL)
        expect(button("Settings")).to_be_focused()
        expect(page.locator(".mainDoor .stardust i").first).to_have_css("animation-name","none")
        print("PASS  Three choices, side taps, keyboard focus, touch swipes and reduced motion")

        page.clock.set_fixed_time("2026-12-23T12:00:00Z")
        page.evaluate("""([id,storyId])=>{
            const saved=JSON.parse(localStorage.getItem('storypros_progress_'+id)) ?? {};
            saved.practice={'2026-12-22':{comprehension:1,sequencing:1,'read-listen':1}};
            saved.completions=[20,21,23].map(day=>({storyId,completedAt:'2026-12-'+day+'T12:00:00Z'}));
            localStorage.setItem('storypros_progress_'+id, JSON.stringify(saved));
        }""", [CHILD,STORY["id"]])
        goto(PROGRESS)
        expect(page.get_by_text("3 practice days")).to_be_visible()
        expect(page.get_by_text("You finished Dan’s story 2 times!")).to_be_visible()
        page.clock.set_fixed_time("2026-12-28T00:01:00Z")
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(page.locator(".starred")).to_have_count(0)
        expect(page.get_by_text("Finish a story or 3 activities for a star.")).to_be_visible()
        expect(button("Read Again")).to_be_visible()
        print("PASS  Weekly summary excludes the previous Sunday and resets on Monday")
        assert not errors,errors
        assert not writes,writes
        browser.close()

if __name__ == "__main__":
    main()
