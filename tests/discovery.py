"""Test the offline demo and a local-only mock of two family profiles."""
from journey import boot, local, shot, sync_playwright, URL, CHILD, PROGRESS, STORIES, run, json, re, sys
from urllib.parse import urlparse
def family(ctx, p):
    profile=dict(id="fixture-parent",role="parent",onboarded=True,display_name="Family",email="fixture@example.invalid")
    kids=[dict(id=cid,profile_id=profile["id"],name=name,age=7,current_level=1,level_override=False,tts_speed="normal") for cid,name in [(CHILD,"River"),("fixture-sibling","Alexandramarianna")]]
    def respond(r):
        req=r.request
        path=urlparse(req.url).path.split("/")[-1]
        payload={"profiles":[profile],"children":kids,"user":profile}.get(path,[])
        if "object" in req.headers.get("accept","") and isinstance(payload,list) and payload: payload=payload[0]
        r.fulfill(json=payload,headers={"access-control-allow-origin":URL,"access-control-allow-headers":"*","access-control-allow-methods":"*"})
    ctx.route("http://127.0.0.1:58999/**",respond)
    p.goto(URL+"/demo")
    p.evaluate("""user=>{
      localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:'local-placeholder',refresh_token:'local-only',user,expires_at:Math.round(Date.now()/1000)+3600,token_type:'bearer'}));
      localStorage.removeItem('storypros_progress');
    }""",profile)
    p.goto(URL+"/home")
    p.locator(".story-home").wait_for()
    assert "River" in p.locator("h1").inner_text()

def journey(b):
    ctx=b.new_context(viewport={"width":1024,"height":768})
    p=local(ctx)
    boot(p)
    target=STORIES[7]
    p.goto(URL+"/story/"+target["id"])
    p.get_by_role("button",name="Next",exact=True).click()
    p.wait_for_function("document.querySelector('.phase-toolbar').innerText.includes('2/6')")
    p.get_by_label("Quit story").click()
    assert target["title"]==p.locator(".home-story h2").inner_text()
    for route,button in [("/library",".library-feature"),("/map",".park-entry [data-tactile]")]:
        p.goto(URL+route)
        p.locator(button).wait_for()
        shot(p,route[1:]+"-progress")
        p.locator(button).click()
        p.get_by_text("Keep going",exact=True).click()
        p.locator(".reader-voice p").wait_for()
        assert p.locator(".reader-voice p").text_content()==target["slides"][1]["text"]
        p.get_by_label("Quit story").click()
    p.goto(URL+"/library")
    p.get_by_role("button",name="In Progress",exact=True).click()
    p.set_viewport_size(dict(width=768,height=1024))
    assert p.locator(".bookshelf>button").count()==1
    p.locator(".bookshelf>button").click()
    p.get_by_text("Start over",exact=True).click()
    p.locator(".reader-voice").wait_for()
    assert not p.evaluate("k=>localStorage.getItem(k)", "storypros_checkpoint_"+CHILD+"_"+target["id"])
    p.goto(URL+"/map")
    p.locator(".park").wait_for()
    p.evaluate("""([key,ids])=>{let data=JSON.parse(localStorage.getItem(key)); data.completions=ids.map(storyId=>({...data.completions[0],storyId}));localStorage.setItem(key,JSON.stringify(data))}""",[PROGRESS,[s["id"] for s in STORIES]])
    p.reload()
    p.locator(".park").wait_for()
    shot(p,"all-map")
    p.goto(URL+"/home")
    p.get_by_text("Read Again",exact=True).wait_for()
    shot(p,"all-home")
    p.goto(URL+"/story/not-a-story")
    p.locator(".story-home").wait_for()
    print("PASS later resume, filters, restart, completed map, replay home, unknown route",flush=True)
    ctx.close()
def free(b):
    ctx=b.new_context(viewport={"width":390,"height":844})
    p=local(ctx)
    try:
        family(ctx,p)
        shot(p,"free-home")
        p.goto(URL+"/map")
        p.get_by_text("See Membership",exact=True).wait_for()
        shot(p,"free-map")
        p.goto(URL+"/story/"+STORIES[3]["id"])
        p.wait_for_url("**/paywall?storyId=*")
        shot(p,"restricted")
        p.goto(URL+"/home")
        p.locator(".story-home").wait_for()
        if "--complete" in sys.argv:
            run(p,1)
            p.reload()
            p.locator(".story-home").wait_for()
        p.goto(URL+"/select-child")
        p.get_by_text("Alexandramarianna",exact=True).first.click()
        p.locator("[data-tactile]").last.click()
        p.locator(".story-home").wait_for()
        assert "Alexandramarianna" in p.locator("h1").inner_text()
        shot(p,"sibling")
        print("PASS synthetic free family, restricted route, sibling",flush=True)
    except Exception:
        print("FAIL",p.url,p.locator("body").inner_text()[:210])
        shot(p,"error")
        raise
    finally: ctx.close()
if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        if "--free" not in sys.argv: journey(b)
        free(b)
        b.close()
