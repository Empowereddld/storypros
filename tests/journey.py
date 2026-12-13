"""End-to-end tests for the real production engine. Synthetic local sessions only."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

URL = os.getenv("STORY_URL", "http://127.0.0.1:4170")
assert urlparse(URL).hostname in ("127.0.0.1", "localhost")
OUT = Path(os.getenv("RUN_DIR", "/tmp/storypros-review"))
OUT.mkdir(parents=True, exist_ok=True)
STORIES = [json.loads(p.read_text()) for p in sorted(Path("content").glob("story-*.json"))]
PHASES = re.findall('"([a-z0-9-]+)"', Path("src/services/storySequence.ts").read_text().split("= [")[1].split("];")[0])
CHILD = "demo-explorer-child"
PROGRESS = "storypros_progress_" + CHILD
SETUP = """
window.spoken=[];
const digest = crypto.subtle.digest.bind(crypto.subtle);
crypto.subtle.digest = (type,bytes) => {
  if(type==='SHA-1') window.spoken.push(new TextDecoder().decode(bytes));
  return digest(type,bytes)
};
window.awards=[];
addEventListener('storypros:coin-earned', e=>awards.push(e.detail.amount));
"""

def local(ctx):
    ctx.add_init_script(SETUP)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith((URL+"/", "blob:", "data:")) else r.abort())
    # Same typeface for the old Google Fonts link when comparing offline.
    font = os.getenv("TEST_LEXEND")
    if font:
        import base64
        uri = base64.b64encode(Path(font).read_bytes()).decode()
        ctx.route("https://fonts.googleapis.com/**",lambda r: r.fulfill(content_type="text/css",body="@font-face{font-family:Lexend;font-weight:100 900;src:url(data:font/woff2;base64,"+uri+")}"))
    p = ctx.new_page()
    p.set_default_timeout(14000)
    return p

def boot(p, clean=False):
    p.goto(URL+"/demo")
    p.get_by_text("Explore the app", exact=True).click()
    p.locator(".story-home").wait_for()
    if clean:
        p.evaluate("k => localStorage.setItem(k,JSON.stringify({attempts:[],completions:[],currentLevel:1,streak:0,paperPlanes:0,playedDates:[]}))", PROGRESS)
        p.reload()
        p.locator(".story-home").wait_for()

def shot(p, name, wait=480):
    p.wait_for_timeout(wait)
    p.screenshot(path=OUT/(name+".jpg"), quality=91)

def snapshot(p):
    return p.evaluate("""() => {
    const root = document.querySelector('[data-phase]') || document.body;
    const text = root.innerText.replace(/\\s+/g,' ').trim();
    return {text, names:[...root.querySelectorAll('[aria-label]')].filter(e=>e.getClientRects().length).map(e=>e.getAttribute('aria-label')).sort()};
    }""")

def result(p):
    return p.evaluate("""([key,id])=>{
      const p = JSON.parse(localStorage.getItem(key));
      return {balance:p.paperPlanes, completions:p.completions.map(({completedAt,...c})=>c),
        attempts:p.attempts.map(({time_ms,created_at,timestamp,...a})=>a),
        level:p.currentLevel, badges:JSON.parse(localStorage.getItem('storypros_shop')||'{}')[id], ledger:JSON.parse(localStorage.getItem('storypros_coin_awards_'+id)),
        next:document.querySelector('.home-story h2')?.textContent}
    }""",[PROGRESS, CHILD])

def run(p, n, capture=False, retry=False, again=False, assessment=False, inspect=None):
    story = STORIES[n-1]
    saved = {}
    seen = []
    prefix = str(n)+("-again-" if again else "-")
    def grab(label):
        if inspect:
            inspect(label)
        if capture:
            shot(p, prefix+label)
    def click(name):
        p.get_by_role("button", name=name, exact=True).last.click()
    def choose(opts, correct=True):
        i = next(i for i,o in enumerate(opts) if bool(o.get("correct")) == correct)
        p.locator('[data-phase] button[aria-pressed]:not([data-listen]), [data-phase] button[data-choice-id]').nth(i).click()
        click("Check Answer")
    def phase(key):
        p.locator(f'[data-phase="{key}"]').wait_for()
        seen.append(key)
        saved[key] = snapshot(p)
        grab(key)
    def intro(key):
        phase("intro-"+key)
        click("Start")
    def pause(key):
        phase(key)
        click("Skip song")
        grab(key+"-options")
        p.locator(".break-options [data-tactile]").click()
    def question(q, correct, name):
        choose(q["options"],correct)
        grab(name+"-check")
        click("Yes 👍")
        grab(name+"-response")
        click(("See results" if q["position"]==len(story["comprehension_questions"]) else "Next question") if correct else "Try again")
    if assessment:
        p.goto(URL+"/onboarding/assessment")
        click("Start the Story")
    elif (n==3 or n==1) and not again:
        assert story["title"] == p.locator(".home-story h2").inner_text()
        grab("home")
        p.locator(".home-story [data-tactile]").click()
    else:
        p.goto(URL+"/story/"+story["id"])
    phase("slides")
    for i,slide in enumerate(story["slides"]):
        p.wait_for_function("t=>document.querySelector('.reader-voice p')?.textContent.trim()===t",arg=slide["text"].strip())
        assert p.locator(".reader-voice p").text_content().strip()==slide["text"].strip()
        if i==1:
            grab("page2")
            if p.locator("[aria-label='Listen to this page']").count():
                click("Listen to this page")
                grab("voice")
        click("Done" if i==len(story["slides"])-1 else "Next")
    intro("questions")
    phase("comprehension")
    for i,q in enumerate(story["comprehension_questions"]):
        if not i:
            speaker = p.locator("[data-answer-option] [data-listen]").first
            if speaker.count():
                speaker.click()
                assert p.locator('[data-answer-option] [aria-pressed=true]:not([data-listen])').count()==0
            question(q,False,"retry")
        question(q,True,"q"+str(i+1))
    intro("sequencing")
    phase("sequencing")
    positions = p.locator(".order-bank button img").evaluate_all("els=>els.map(x=>x.src)")
    assert len(positions)==6
    indices = sorted(range(6),key=lambda i:re.search(r"(?:slide|visit)-(\d+)",positions[i])[1])
    for idx in indices:
        p.locator(".order-bank button").nth(idx).click()
    click("Check Order")
    click("Continue")
    pause("brain-break")
    intro("vocabulary")
    phase("vocab-intro")
    for i in range(30):
        btn = p.locator('[data-phase="vocab-intro"] [data-tactile]').last
        label = btn.inner_text().strip()
        if i==2:
            grab("teaching")
        btn.click()
        if label=="Done":
            break
    phase("vocab-quiz")
    for j,word in enumerate(story["vocabulary_words"]):
        for i,q in enumerate(word["quiz_questions"]):
            if inspect:
                inspect(f"vocab-item-{j}-{i}")
            if retry and i==0:
                choose(q["options"],False)
                click("Try Again")
            if q["prompt"].startswith("Which sentence"):
                grab("quiz"+str(j))
            choose(q["options"])
            click("Next")
    intro("sentences")
    phase("sentence-builder")
    for i,frame in enumerate(story["sentence_frames"]):
        if retry and not i:
            choose(frame["choices"],False)
            click("Try Again")
        choose(frame["choices"])
        click("Next")
    pause("brain-break-2")
    intro("jokes")
    phase("joke")
    for i in range(3):
        click("Next")
        grab("meaning"+str(i))
    p.get_by_text("Tap to see the answer!",exact=False).click()
    grab("punchline")
    click("Keep Going")
    phase("phonological")
    for i,q in enumerate(story["phonological_items"]):
        if retry and not i:
            choose(q["options"], False)
            click("Try Again")
        choose(q["options"])
        click("Next")
    intro("retell")
    phase("delayed-retell")
    click("Done")
    # For audio-capable browsers, compare the same playback state across builds.
    if os.getenv("REQUIRE_RETELL_PLAYBACK") == "1":
        p.locator('[data-phase="retell-check"] [aria-label="Playing. Tap to start over"]').wait_for()
    phase("retell-check")
    # Both editions schedule this spoken explanation 300 ms after entry.
    # A fast click can legitimately cancel it. Observe the real lookup before
    # advancing so the strict cross-build comparison is deterministic.
    p.wait_for_function("window.spoken.some(t => t.startsWith('A complete story includes'))")
    click("Keep Going")
    phase("personal-connection")
    grab("reflect")
    click("I Shared My Story")
    phase("story-complete")
    assert seen == PHASES
    grab("finish")
    speech = p.evaluate("window.spoken")
    awards = p.evaluate("window.awards")
    click("Continue")
    if assessment:
        p.get_by_text("Recommended start", exact=True).wait_for()
        grab("placement")
        click("Level 1")
        click("Start Adventuring")
    p.locator(".story-home").wait_for()
    data=result(p)
    assert data["completions"][-1]["storyId"]==story["id"]
    assert not p.evaluate("id=>localStorage.getItem('storypros_checkpoint_demo-explorer-child_'+id)",story["id"])
    (OUT/(prefix+"result.json")).write_text(json.dumps(dict(outcome=data,awards=awards,spoken=speech,states=saved), indent=2))
    print("PASS",n,len(seen),data["balance"],len(data["attempts"]),data["next"],flush=True)
    return data

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("stories", nargs="*",type=int,default=list(range(1,12)))
    ap.add_argument("--browser",default="chromium")
    ap.add_argument("--size",default="1180x820")
    ap.add_argument("--capture",action="store_true")
    ap.add_argument("--retry",action="store_true")
    ap.add_argument("--motion",action="store_true")
    ap.add_argument("--replay",action="store_true")
    ap.add_argument("--assessment", action="store_true")
    args=ap.parse_args()
    w,h=map(int,args.size.split("x"))
    with sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        print(args.browser,b.version,flush=True)
        for n in args.stories:
            ctx=b.new_context(viewport={"width":w,"height":h},reduced_motion="no-preference" if args.motion else "reduce")
            p=local(ctx)
            p.on("pageerror",lambda err:print("pageerror",str(err)[:200]))
            try:
                boot(p,n==1)
                first=run(p,n,args.capture,args.retry,assessment=args.assessment)
                if args.replay:
                    p.reload()
                    p.locator(".story-home").wait_for()
                    assert result(p)["balance"]==first["balance"]
                    second=run(p,n,again=True)
                    assert first["balance"]==second["balance"]
                    assert len(first["completions"])+1==len(second["completions"])
            except Exception:
                print("FAIL",n,p.url,p.locator("body").inner_text()[:500],flush=True)
                shot(p,"error"+str(n))
                raise
            finally:
                ctx.close()
        b.close()
if __name__=="__main__":
    main()
