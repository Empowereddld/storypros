"""Adversarial interactions on a synthetic profile. Run with the loopback harness."""
from journey import boot, local, sync_playwright, URL, STORIES, CHILD, OUT, json
from resilience import goto


def run(page):
    boot(page)
    story = STORIES[6]
    key = "storypros_checkpoint_" + CHILD + "_" + story["id"]
    def read():
        return page.evaluate("k=>JSON.parse(localStorage.getItem(k))", key)
    def btn(label):
        return page.get_by_role("button", name=label, exact=True).last
    def enter():
        page.goto(URL+"/story/"+story["id"])
    def resume():
        page.reload()
        btn("Keep going").click()
    def caption(i):
        page.wait_for_function("t=>document.querySelector('.reader-voice p')?.textContent===t",arg=story["slides"][i]["text"])
    page.add_init_script("""
    window.pending=[];
    const decode=Image.prototype.decode;
    Image.prototype.decode=async function(){
      if (/slide-02/.test(this.src)) await new Promise(resolve=>pending.push(resolve));
      return decode.call(this);
    };
    window.played=[];
    const realPlay=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      played.push(this);
      return realPlay.apply(this,arguments);
    };
    """)
    enter()
    caption(0)
    page.wait_for_function("pending.length===1")
    btn("Next").evaluate("b=>{b.click();b.click()}")
    btn("Previous page").click()
    page.evaluate("pending.forEach(f=>f())")
    page.wait_for_timeout(160)
    caption(0)
    assert not read()
    btn("Next").click()
    caption(1)
    assert read()["step"]["index"] == 1
    page.wait_for_timeout(780)
    assert page.evaluate("document.getAnimations().filter(a=>a.playState==='running').length")==0
    btn("Listen to this page").click()
    page.locator("[data-speaking=true]").wait_for()
    page.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'))}""")
    page.wait_for_function("played.every(a=>a.paused)&&!document.querySelector('[data-speaking=true]')")
    resume()
    caption(1)
    print("PASS delayed image, double Next, Back, no idle animation, background audio cancellation and page restore")
    # Interrupted attempts: a wrong reveal and then a right reveal, both before Next.
    goto(page,7,"comprehension")
    opts=story["comprehension_questions"][0]["options"]
    for ok in [False, True]:
        index=next(i for i,o in enumerate(opts) if bool(o.get("correct"))==ok)
        page.locator("[data-answer-option] button:not([data-listen])").nth(index).click()
        btn("Check Answer").click()
        assert page.locator("dialog").evaluate("d=>d.contains(document.activeElement)")
        page.set_viewport_size({"width":844 if not ok else 390,"height":390 if not ok else 844})
        btn("Yes 👍").click()
        btn("Next question" if ok else "Try again").wait_for()
        state = read()
        assert len(state["step"]["attempts"])==(2 if ok else 1)
        resume()
        page.locator('[data-phase="comprehension"]').wait_for()
        assert read()==state and not page.evaluate("awards.length")
        if ok:
            btn("Next question").click()
            assert read()["step"]["index"] == 1
        else:
            assert page.locator("dialog").count()==0
    print("PASS rotation in modal, focus, persisted wrong and correct answer, no duplicate award")
    goto(page,7,"intro-sequencing")
    resume()
    page.locator('[data-phase="intro-sequencing"]').wait_for()
    page.evaluate("k=>localStorage.setItem(k,'{bad')",key)
    page.reload()
    caption(0)
    page.context.set_offline(True)
    page.evaluate("() => {document.querySelector('.reader-pager [data-tactile]').click();pending.forEach(f=>f())}")
    caption(1)
    page.context.set_offline(False)
    print("PASS phase boundary, corrupt checkpoint, disconnected reader advances")

if __name__=="__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        p = local(b.new_context(viewport={"width":1180,"height":820}))
        run(p)
        b.close()
