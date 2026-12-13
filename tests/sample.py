"""Continuous resume, listening, retry and orientation sample using the normal controls."""
from pathlib import Path
from journey import boot, local, shot, sync_playwright, OUT, STORIES, os, sys, re
def sample(browser,n,w,h,reduce=False,video=False):
    story=STORIES[n-1]
    args=dict(viewport=dict(width=w,height=h), reduced_motion="reduce" if reduce else "no-preference")
    if video:
        args.update(record_video_dir=str(OUT),record_video_size=dict(width=max(w,h),height=max(w,h)))
    ctx=browser.new_context(**args)
    p=local(ctx)
    prefix=f"{n}-{w}-"+("reduced-" if reduce else "")
    def view(label):
        if video: p.wait_for_timeout(850)
        elif n==3: shot(p,prefix+label,410)
    def click(label):
        p.get_by_role("button",name=label,exact=True).last.click()
    def enter():
        p.locator(".home-story [data-tactile]").click()
    def resume():
        click("Quit story")
        p.locator(".story-home").wait_for()
        view("return")
        enter()
        view("resume")
        click("Keep going")
    try:
        boot(p,n==1)
        view("home")
        enter()
        view("reader")
        click("Next")
        view("page2")
        click("Listen to this page")
        view("playing")
        if video: p.wait_for_timeout(1750)
        resume()
        p.wait_for_function("v=>document.querySelector('.reader-voice p')?.textContent===v",arg=story["slides"][1]["text"])
        view("resumed")
        for i in range(4):
            click("Next")
            # Page turns intentionally ignore additional clicks during decoding.
            p.wait_for_function("t=>document.querySelector('.reader-voice p')?.textContent===t", arg=story["slides"][i+2]["text"])
            if video: p.wait_for_timeout(800)
        click("Done")
        view("intro")
        click("Start")
        view("question")
        p.locator("[data-answer-option] [data-listen]").first.click()
        assert not p.locator('[data-answer-option] [aria-pressed=true]:not([data-listen])').count()
        if video: p.wait_for_timeout(1250)
        for ok in (False,True):
            opt=next(o for o in story["comprehension_questions"][0]["options"] if bool(o.get("correct"))==ok)
            sel=p.locator(f'[data-answer-option="{opt["id"]}"] button:not([data-listen])')
            sel.click()
            view("selected"+str(ok))
            if not ok:
                p.set_viewport_size(dict(width=h,height=w))
                view("rotated")
                assert sel.get_attribute("aria-pressed")=="true"
            click("Check Answer")
            view("brain"+str(ok))
            click("Yes 👍")
            view("result"+str(ok))
            click("Next question" if ok else "Try again")
            if not ok:
                p.set_viewport_size(dict(width=w,height=h))
                view("retry")
        resume()
        p.get_by_text(story["comprehension_questions"][1]["prompt"],exact=True).wait_for()
        view("second")
        print("PASS",prefix,flush=True)
    except Exception:
        shot(p,prefix+"error")
        raise
    finally:
        ctx.close()
        if video: Path(p.video.path()).rename(OUT/(prefix+"journey.webm"))

if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        for size in sys.argv[1:]:
            n,w,h=map(int,size.strip("rv").split("x"))
            sample(b,n,w,h,"r" in size,"v" in size)
        b.close()
