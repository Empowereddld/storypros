"""Watch browser resources during repeated reader entry on one synthetic device."""
from journey import boot, local, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={"width": 1024, "height": 768}, reduced_motion="reduce")
    page = local(context)
    # Use weak references so the test itself cannot retain a player or a screen.
    page.add_init_script("""
      const create=URL.createObjectURL, revoke=URL.revokeObjectURL;
      const play=HTMLMediaElement.prototype.play;
      const active=new Set(), players=[];
      URL.createObjectURL=function(...args) {
        const url=create.apply(this,args); active.add(url); return url;
      };
      URL.revokeObjectURL=function(url) {active.delete(url); revoke.call(this,url)};
      HTMLMediaElement.prototype.play=function(...args) {
        players.push(new WeakRef(this)); return play.apply(this,args);
      };
      window.playbackCheck=()=>({
        urls:active.size,
        playing:players.filter(ref=>ref.deref()?.paused===false).length,
        speech:window.speechSynthesis.speaking
      });
    """)
    boot(page)
    cdp = context.new_cdp_session(page)
    samples = []
    # Locate through the document and perform normal mouse clicks. This avoids
    # the test runner retaining old DOM handles during a garbage collection check.
    def click(selector):
        page.wait_for_function("s => !!document.querySelector(s)", arg=selector)
        x, y = page.evaluate("""s=>{
          const b = document.querySelector(s).getBoundingClientRect();
          return [b.x+b.width/2,b.y+b.height/2];
        }""", selector)
        page.mouse.click(x, y)

    for cycle in range(12):
        click(".home-story [data-tactile]")
        page.wait_for_function("() => !!document.querySelector('.reader-voice, .story-resume')")
        if page.evaluate("() => !!document.querySelector('.story-resume')"):
            click(".story-resume [data-tactile]")
        click('[aria-label="Listen to this page"]')
        page.wait_for_function("() => !!document.querySelector('[data-speaking=true]')")
        click('[aria-label="Quit story"]')
        page.wait_for_function("() => !!document.querySelector('.story-home')")
        page.wait_for_timeout(260)
        media = page.evaluate("playbackCheck()")
        assert not any(media.values()), (cycle, media)
        if cycle in (2, 5, 8, 11):
            cdp.send("HeapProfiler.collectGarbage")
            counters = cdp.send("Memory.getDOMCounters")
            samples.append(counters)
            print(cycle + 1, counters, flush=True)
    assert samples[-1]["jsEventListeners"] <= samples[0]["jsEventListeners"] + 3, samples
    assert samples[-1]["nodes"] <= samples[0]["nodes"] + 10, samples
    assert samples[-1]["documents"] <= samples[0]["documents"], samples
    print("PASS repeated playback cancellation, object URLs, documents and listeners")
    browser.close()
