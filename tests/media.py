from journey import boot, local, shot, sync_playwright, OUT, URL
from pathlib import Path
import json

with sync_playwright() as pw:
    b=pw.chromium.launch()
    ctx=b.new_context(viewport={"width":1024,"height":768})
    p=local(ctx)
    p.add_init_script("""
      const hash=crypto.subtle.digest.bind(crypto.subtle);
      window.said=[];
      window.played=[];
      window.speechSynthesis.speak=u=>{said.push([u.text,u.rate]);u.onstart?.();setTimeout(()=>u.onend?.(),500)};
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        played.push(this.src);
        return play.call(this)
      };
      crypto.subtle.digest=async(...args)=>{
        if(window.blockHash)await new Promise(r=>setTimeout(r,350));
        return hash(...args)
      };
    """)
    boot(p)
    p.locator(".home-story [data-tactile]").click()
    listen=p.get_by_role("button",name="Listen to this page",exact=True)
    listen.wait_for()
    p.evaluate("window.blockHash=true")
    listen.click()
    p.keyboard.press("ArrowRight")
    p.wait_for_function("document.querySelector('.phase-toolbar').innerText.includes('2/6')")
    p.wait_for_timeout(530)
    assert p.evaluate("played.length+said.length")==0
    assert p.locator("[aria-label='Whole story progress']").get_attribute("aria-valuenow")=="1"
    p.evaluate("window.blockHash=false")
    listen.click()
    p.locator('[data-speaking=true]').wait_for()
    shot(p,"actual-voice",120)
    assert p.evaluate("played.length")>0
    p.locator(".reader-cue [data-listen]").click()
    p.wait_for_timeout(100)
    assert p.locator("[data-speaking=true]").count()==0
    p.route("**/*.mp3",lambda r:r.abort())
    p.route("**/*slide-03*.webp",lambda r:r.abort())
    p.get_by_role("button",name="Next",exact=True).click()
    p.wait_for_function("document.querySelector('.phase-toolbar').innerText.includes('3/6')")
    listen.click()
    p.wait_for_function("said.at(-1)?.[0]===document.querySelector('.reader-voice p').textContent")
    p.wait_for_timeout(650)
    assert not p.locator('[data-speaking=true]').count()
    p.emulate_media(reduced_motion="reduce")
    p.keyboard.press("ArrowLeft")
    p.wait_for_function("document.querySelector('.phase-toolbar').innerText.includes('2/6')")
    p.get_by_role("button",name="Quit story").click()
    p.locator(".story-home").wait_for()
    assert not p.locator("body>img").count()
    print("PASS stale lookup, page fraction, playback signal, independent speakers, failed clip fallback, keyboard and exit")
    ctx.close()
    b.close()
