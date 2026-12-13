"""Offline acceptance for an exported reviewer file with captures and walkthroughs."""
import argparse
from pathlib import Path
from journey import sync_playwright, STORIES, PHASES
from urllib.parse import urlparse
from time import monotonic

def until(page, condition):
    # The offline export intentionally blocks eval. Poll with native page evaluation.
    end = monotonic() + 9
    while not page.evaluate(condition):
        if monotonic() >= end:
            raise AssertionError(condition)
        page.wait_for_timeout(60)


def check(p, target, exhaustive):
    external, errors = [], []
    p.on("request", lambda r: external.append(r.url) if urlparse(r.url).scheme in {"http","https"} else None)
    p.on("pageerror", lambda err: errors.append(str(err)[:160]))
    p.set_default_timeout(15000)
    p.goto(target.resolve().as_uri(), timeout=45000)
    f = p.frame_locator("#appframe")
    start = f.locator(".home-story [data-tactile]")
    start.click()
    f.get_by_role("button",name="Next",exact=True).click()
    f.get_by_text(STORIES[2]["slides"][1]["text"],exact=True).wait_for()
    listen = f.get_by_role('button', name="Listen to this page",exact=True)
    if listen.count():
        listen.click()
        f.locator("[data-speaking=true]").wait_for()
    f.get_by_role('button',name='Quit story').click()
    start.wait_for()
    p.select_option("#phase","comprehension")
    f.locator("[data-answer-option]").nth(1).locator("button:not([data-listen])").click()
    p.select_option("#size","phone")
    p.locator("#rotate").click()
    until(p, "document.querySelector('iframe').contentWindow.innerWidth === 844")
    f.locator("[data-answer-option] [aria-pressed=true]:not([data-listen])").wait_for()
    p.select_option("#size","fit")
    p.locator("#screens").click()
    p.locator('[data-path="/home"]').click()
    start.click()
    f.get_by_text("Keep going",exact=True).click()
    f.get_by_text(STORIES[2]["slides"][1]["text"],exact=True).wait_for()
    print("PASS actual reading, local playback where available, selected answer, rotate, independent resume")
    p.locator("#compareBtn").click()
    for device in ("phone","tablet","desktop"):
        p.select_option("#kind",device)
        for name in p.locator("#pair option").evaluate_all("els=>els.map(e=>e.value)"):
            p.select_option("#pair",name)
            until(p, "Array.from(document.querySelectorAll('#compareGrid img')).filter(i=>i.naturalWidth>0).length===2")
    p.locator("#gallery .close").click()
    p.locator("#motionBtn").click()
    for name in ("full","reduced","village"):
        p.select_option("#take",name)
        until(p, "document.querySelector('#film').currentTime>0.1")
    p.locator("#motion .close").click()
    print("PASS 24 image pairs, three walkthroughs")
    for path in p.locator("#routes button").evaluate_all("els=>els.map(b=>b.dataset.path)"):
        p.locator("#screens").click()
        p.locator('[data-path="'+path+'"]').click()
        until(p, "document.querySelector('#appframe').contentDocument.body.innerText.trim().length>12")
        p.wait_for_timeout(140)
        text=f.locator('body').inner_text()
        assert "Something went wrong" not in text and "Page not found" not in text, (path,text[:100])
        print("OK",path,flush=True)
    # The review shell must open the matching lesson and return to its room,
    # preserving checkpoints independently of the standalone Village reader.
    p.locator("#screens").click()
    p.locator('[data-path="/showcase#room"]').click()
    door = f.locator(".sp-door").first
    f.locator(".sp-door.locked").first.click()
    f.locator(".sp-bolt").first.wait_for()
    f.locator("dialog .sp-story").wait_for()
    assert not f.locator("dialog .sp-story button.primary:has-text('Read story')").count()
    f.locator(".sp-close").click()
    def enter():
        door.click()
        f.locator("dialog .sp-story button.primary").click()
    wallet = f.locator(".sp-wallet")
    before = wallet.inner_text()
    enter()
    f.locator('[data-lesson="dan-and-the-paper-cut"] .reader-voice p').wait_for()
    assert p.locator("#story").input_value() == STORIES[0]["id"]
    f.get_by_role("button",name="Next",exact=True).click()
    f.get_by_text(STORIES[0]["slides"][1]["text"].strip(), exact=True).wait_for()
    f.get_by_role("button",name="Quit story").click()
    f.locator('.sp-door[aria-label$="Continue"]').first.wait_for()
    assert wallet.inner_text() == before
    enter()
    f.get_by_text("Keep going", exact=True).click()
    f.get_by_text(STORIES[0]["slides"][1]["text"].strip(), exact=True).wait_for()
    f.get_by_role("button",name="Quit story").click()
    door.wait_for()
    assert wallet.inner_text() == before
    print("PASS locked portal, correct title, room return, page resume, no stars on quit")
    for n,story in enumerate(STORIES):
        p.select_option("#story",story["id"])
        f.locator(".reader-voice p, .story-resume").first.wait_for()
        if f.locator(".story-resume").count():
            f.get_by_text("Start over",exact=True).click()
        f.get_by_text(story["slides"][0]["text"].strip(),exact=True).wait_for()
        until(p, "document.querySelector('iframe').contentDocument.querySelector('.scene-picture img')?.naturalWidth>0")
        if exhaustive or n==2:
            for phase in PHASES:
                p.select_option("#phase",phase)
                f.locator('[data-phase="'+phase+'"]').wait_for()
                assert "Something went wrong" not in f.locator("body").inner_text()
                assert p.locator("#phase").input_value()==phase
        print("PASS",n+1,story["title"],"20 stages" if exhaustive or n==2 else "reader")
    assert not external, external
    assert not errors,errors
    print("PASS no external requests or uncaught exceptions")

if __name__=="__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("file",type=Path)
    ap.add_argument("--all",action="store_true")
    ap.add_argument("--browser",default="chromium")
    args=ap.parse_args()
    with sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        ctx=b.new_context(offline=True,viewport={"width":1340,"height":860})
        check(ctx.new_page(),args.file,args.all)
        b.close()
