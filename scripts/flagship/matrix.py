"""Run the compiled offline harness from repo root. The playthrough never selects a phase."""
from serve_local import serve,launch
from playwright.sync_api import sync_playwright
import json,sys,re
from pathlib import Path
root,kind,dest,*names=sys.argv[1:]
url=serve(root)
flow=Path(__file__).with_name('path.js').read_text().strip().rstrip(";")
stories=[json.loads(f.read_text()) for f in sorted(Path('content').glob('story-*.json'))]
def stable(x):
 if isinstance(x,list):return list(map(stable,x))
 if isinstance(x,dict):return {k:stable(v) for k,v in x.items() if not re.search(r'timestamp|completedAt|playedAt|[Tt]ime|[Tt]aken|[Dd]uration|created_at|awardedAt|earnedAt|lastPlayed|updatedAt|subscribedAt|currentPeriodEnd',k)}
 return x
results={}
with sync_playwright() as p:
 b=launch(p,kind)
 for story in stories:
  key=story['id']
  if names and key not in names:continue
  page=b.new_page(viewport={'width':1280,'height':800},reduced_motion='reduce')
  page.set_default_timeout(5000)
  page.on('pageerror',lambda error:print('Page error',str(error)[:130],flush=True))
  page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
  # Same deterministic shuffle for baseline and candidate. Keep the app's scoring timers.
  page.add_init_script('let s=425; Math.random=()=>((s=(s*1664525+1013904223)>>>0)/4294967296)')
  results[key]=[]
  for play in range(2):
   page.goto(url+'?path=/story/'+key)
   page.locator('[data-phase=slides]').wait_for()
   history=page.evaluate(flow,story)
   assert len(history)==20
   page.locator('.story-home').wait_for()
   state=page.evaluate("""()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith("storypros_")&&!/demo_session/.test(k)).map(([k,v])=>{try{return [k,JSON.parse(v)]}catch{return [k,v]}}))""")
   progress=state['storypros_progress_demo-explorer-child']
   assert any(c['storyId']==key for c in progress['completions'])
   results[key].append({'progress':stable(state),'next':page.locator('.home-story h2').inner_text(),'phases':history})
   print(kind,key,play+1,progress.get('paperPlanes'),len(progress['completions']),flush=True)
   Path(dest).write_text(json.dumps(results,sort_keys=True,indent=1))
  page.close()
 b.close()
