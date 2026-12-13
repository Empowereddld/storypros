"""Five paired cold/warm local loads. No remote connections, no credentials."""
import sys,json,statistics
from serve_local import serve,launch
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=launch(p)
 for root in sys.argv[1:]:
  url=serve(root)
  for path,selector in [('/home','.home-story img'),('/playground&session=','main button[aria-label^=Play] img')]:
   results={'cold':[],'warm':[]}
   for _ in range(5):
    page=browser.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce')
    page.add_init_script("""window.cls=0;window.lcp=0;window.longest=0;for(const type of ['longtask','largest-contentful-paint','layout-shift'])new PerformanceObserver(list=>{for (const e of list.getEntries()){if(type==='layout-shift'&&!e.hadRecentInput)window.cls+=e.value;if(type==='largest-contentful-paint')window.lcp=e.startTime;if(type==='longtask')window.longest=Math.max(window.longest,e.duration)}}).observe({type,buffered:true})""")
    for status in results:
     page.goto(url+'?path='+path,wait_until='domcontentloaded')
     page.locator(selector).first.wait_for()
     ms=page.locator(selector).first.evaluate('async i=>{await i.decode(); await document.fonts.ready;return Math.round(performance.now())}')
     page.wait_for_timeout(450)
     stats=page.evaluate("""()=>({lcp:window.lcp,cls:window.cls,longest:window.longest,mp3:performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.mp3')).length})""")
     results[status].append({'ready':ms,**stats})
    page.close()
   print(root,path, json.dumps({k:{metric:round(statistics.median([r[metric] for r in runs]),3) for metric in runs[0]}for k,runs in results.items()}),flush=True)
 browser.close()
