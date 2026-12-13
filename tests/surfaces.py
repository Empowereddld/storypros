"""Capture synthetic screens and Web Vitals. Use separate output folders per browser and revision."""
from journey import local, boot, shot, snapshot, URL, OUT, sync_playwright, os, json, re
import sys

def performance(b):
    data=[]
    for route in ("/", "/demo"):
        for rep in range(5):
            ctx=b.new_context(viewport={"width":1280,"height":720})
            ctx.add_init_script("""
            window.lcp=0; window.cls=0; window.long=[];
            for(const type of ['largest-contentful-paint','layout-shift','longtask'])new PerformanceObserver(list=>{
             for(const e of list.getEntries()){
               if(type==='layout-shift' && !e.hadRecentInput)cls+=e.value;
               if(type==='largest-contentful-paint')lcp=e.startTime;
               if(type==='longtask')long.push(Math.round(e.duration));
             }
            }).observe({type,buffered:true})""")
            p=ctx.new_page()
            # No routing so that browser caching stays enabled. Block non-local requests via CDP.
            session=ctx.new_cdp_session(p)
            session.send("Network.enable")
            session.send("Network.setBlockedURLs",{"urls":["https://*","http://127.0.0.1:58999/*"]})
            for state in ("cold","warm"):
                p.goto(URL+route)
                p.wait_for_timeout(1150)
                metrics=p.evaluate(r"""async () => {
                 const resources=performance.getEntriesByType('resource');
                 const size=r=>resources.filter(e=>r.test(e.name)).reduce((s,e)=>s+e.transferSize,0);
                 const start=performance.now();
                 await Promise.allSettled([...document.images].filter(i=>i.complete).map(i=>i.decode()));
                 return {lcp:Math.round(lcp),cls,long,js:size(/\.js$/),css:size(/\.css/),media:size(/\.(woff2|png|jpg|webp|mp3)/),decodeReady:Math.round(performance.now()-start)}
                }""")
                data.append([route,state,metrics])
            ctx.close()
    (OUT/"metrics.json").write_text(json.dumps(data,indent=2))

def pages(b):
    ctx=b.new_context()
    p=local(ctx)
    snapshots={}
    for group,routes in [
        (0,["/","/landingpage","/demo","/playground","/intro","/login","/signup","/forgot-password","/reset-password","/privacy","/terms","/review"]),
        (1,["/home","/map","/library","/dashboard","/settings","/shop","/achievements","/paywall","/select-child","/onboarding/profile","/onboarding/assessment","/slp","/retell-library","/admin/content"])]:
        if group: boot(p)
        for route in routes:
            p.set_viewport_size({"width":1280,"height":800})
            p.goto(URL+route)
            p.wait_for_timeout(670)
            name=route.strip('/').replace('/','-') or "landing"
            snapshots[route]=[p.url.removeprefix(URL),snapshot(p)]
            shot(p,name,120)
            print(name,p.url.removeprefix(URL),len(snapshots[route][1]['text']),flush=True)
            if name in ["home","map","library","dashboard","landing","playground","login","paywall","settings","intro","achievements","demo"]:
                for w,h in [(390,844),(820,1180)]:
                    p.set_viewport_size({"width":w,"height":h})
                    shot(p,name+str(w),150)
    (OUT/"routes.json").write_text(json.dumps(snapshots,indent=2))
    ctx.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        (performance if "--perf" in sys.argv else pages)(b)
        b.close()
