"""Signed-out playground and the two fixed in-story movement assignments."""
from journey import re, URL, boot, local, shot, sync_playwright
from resilience import goto
GAMES=["Tic-tac-toe with Dan","Jumping jacks with Ming","Dance party with Daria","Memory cards with Dan","Frog hops with Ming","Painting with Daria"]
def play(p):
    p.goto(URL+"/playground")
    title=p.get_by_role("heading",name="Playground",exact=True)
    title.wait_for()
    p.wait_for_load_state("networkidle")
    def stored():
        return p.evaluate("Object.entries(localStorage).filter(([k])=>/checkpoint|coin|progress/.test(k))")
    before=stored()
    def click(name):
        p.get_by_role("button",name=name,exact=True).click()
    shot(p,"games")
    for i,name in enumerate(GAMES):
        click("Play "+name)
        click("Start")
        timer=p.get_by_role("timer")
        assert timer.inner_text()==("60s" if i in (1,4) else "90s")
        if i==0:
            click("Square 1")
            assert p.locator('[aria-label^="Square 1,"]').count()==1
        if i==1:
            def hide(hidden):
                p.evaluate("hidden=>{Object.defineProperty(document,'hidden',{configurable:true,value:hidden});document.dispatchEvent(new Event('visibilitychange'))}",hidden)
            hide(True)
            hide(True)
            t=timer.inner_text()
            p.wait_for_timeout(1450)
            hide(False)
            assert t==timer.inner_text()
            p.wait_for_function("t=>document.querySelector('[role=timer]').innerText!==t",arg=t,timeout=2200)
            assert t!=timer.inner_text()
        if i in (1,2,4):
            pose=p.locator("img.break-film")
            pose.wait_for()
            p.emulate_media(reduced_motion="reduce")
            p.wait_for_timeout(90)
            src=pose.get_attribute("src")
            p.wait_for_timeout(720)
            assert pose.get_attribute("src")==src and pose.evaluate("e=>e.naturalWidth>0")
            p.emulate_media(reduced_motion="no-preference")
        if i==3:
            click("Card 1, face down")
            click("Card 2, face down")
        if i==5:
            p.get_by_text("Loading colouring picture",exact=True).wait_for(state="hidden")
            p.locator('[aria-label^="Use colour"]').nth(3).click()
            c=p.locator("canvas").first
            orig=c.evaluate("e=>e.toDataURL()")
            c.click(position=dict(x=15,y=15))
            assert orig!=c.evaluate("e=>e.toDataURL()")
            click("Undo")
            assert orig==c.evaluate("e=>e.toDataURL()")
            click("Next picture")
            p.get_by_label("Colouring page 2").wait_for()
        shot(p,"game"+str(i))
        click("I'm done")
        title.wait_for()
        print("PASS",name)
    assert stored()==before and p.evaluate("awards.length")==0
    boot(p)
    for i,(phase,move,after) in enumerate([("brain-break",1,"intro-vocabulary"),("brain-break-2",4,"intro-jokes")]):
        goto(p,i+4,phase)
        click("Skip song")
        click(GAMES[move])
        click("Start")
        p.locator("img.break-film").wait_for()
        if i:
            p.evaluate("()=>{const before=Date.now; Date.now=()=>before()+61000}")
            p.get_by_text("Time's up!",exact=True).wait_for()
        else:
            click("I'm done")
        p.get_by_role("button",name="I said it. Let's go!",exact=True).wait_for(timeout=20000)
        shot(p,"refocus")
        click("I said it. Let's go!")
        p.locator(f'[data-phase="{after}"]').wait_for()
        print("PASS",phase)
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        p=local(b.new_context(viewport=dict(width=1024,height=768)))
        try: play(p)
        except Exception:
            shot(p,"failure")
            raise
        b.close()
