"""Use only the private demo build. Take actual views and check all activity jumps."""
from serve_local import serve,launch
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root,destination=sys.argv[1:3]
folder=Path(destination)
folder.mkdir(exist_ok=True,parents=True)
url=serve(root)
path='/story/dan-joins-the-game'
phases=['slides','intro-questions','comprehension','intro-sequencing','sequencing','brain-break','intro-vocabulary','vocab-intro','vocab-quiz','intro-sentences','sentence-builder','brain-break-2','intro-jokes','joke','phonological','intro-retell','delayed-retell','retell-check','personal-connection','story-complete']
stories=[json.load(p.open())['id'] for p in sorted(Path('content').glob('story-*.json'))]
summary=[];errors=[]
with sync_playwright() as p:
 b=launch(p)
 def tab(width,height):
  page=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
  page.set_default_timeout(6000)
  page.on("pageerror",lambda e:errors.append(str(e)[:200]))
  page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
  return page
 def capture(page,key,item,story=path,save=True):
  stage=item in phases or item=='page2'
  phase='slides' if item=='page2' else item
  target=story+'&phase='+phase if stage else '/'+item
  if item in ('','signup','forgot-password','demo','login','privacy','terms','playground','reset-password'):target+='&session='
  if item in ('intro','onboarding/profile'):target+='&session=setup'
  page.goto(url+'?path='+target,wait_until='domcontentloaded')
  if stage:page.locator('[data-phase="'+phase+'"]').wait_for()
  else:page.wait_for_function('document.body.innerText.trim().length>10')
  if item=='page2':page.locator('.reader-pager [data-tactile]').click()
  if item=='page2':page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('storypros_checkpoint_')).forEach(k=>localStorage.removeItem(k))""")
  if save:
   page.wait_for_timeout(230)
   page.evaluate("""async()=>{await document.fonts.ready; await Promise.race([new Promise(r=>setTimeout(r,600)), Promise.allSettled([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))])}""")
   page.wait_for_timeout(100)
   page.screenshot(path=str(folder/(key+'-'+(item or 'landing').replace('/','_')+'.jpg')),quality=90)
  info=page.evaluate("""()=>{const vis=e=>e.offsetWidth&&e.getBoundingClientRect().top<innerHeight;const controls=[...document.querySelectorAll('button,a,input,select,textarea')].filter(vis);
    return {width:document.documentElement.scrollWidth-innerWidth,blank:document.body.innerText.length<10,
    overflow:[...document.querySelectorAll('h1,h2,h3,p,button')].filter(e=>vis(e)&&e.scrollWidth>e.clientWidth+3).map(e=>e.innerText.slice(0,50)),
    nested:document.querySelectorAll('button button,button a,a button').length,
    unnamed:controls.filter(e=>!e.innerText&&!e.getAttribute('aria-label')&&!e.title&&!e.getAttribute('aria-labelledby')&&!e.querySelector('img[alt]')).length,
    small:controls.filter(e=>e.closest('[data-phase]')&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>[e.innerText.slice(0,14),e.offsetWidth,e.offsetHeight]),
    broken:[...document.images].filter(e=>vis(e)&&e.complete&&!e.naturalWidth).map(e=>e.src.slice(-54))}}""")
  summary.append([key,item,info])
  if info['width']>0 or info['blank'] or info['broken'] or info['overflow']:print(key,item,str(info)[:240],flush=True)
 for kind,width,height in [('phone',390,844),('tablet',820,1180),('desktop',1440,900),('compact',320,568),('side',844,390),('padside',1024,768)]:
  if "only" in sys.argv:break
  if "layout" in sys.argv and kind not in sys.argv:continue
  page=tab(width,height)
  for item in ['home','library','map','page2','dashboard','showcase']+phases:
   capture(page,kind,item)
  if kind in ['phone','desktop']:
   for item in ['','login','signup','demo','intro','onboarding/profile','onboarding/assessment','forgot-password','reset-password','playground','shop','achievements','settings','select-child','paywall','privacy','terms','review']:
    try:capture(page,kind,item)
    except Exception as e:errors.append((kind,item,str(e)[:150]))
  page.close()
  print(kind,'checked',flush=True)
  (folder/'results.json').write_text(json.dumps([summary,errors]))
 if 'matrix' in sys.argv:
  page=tab(1280,720)
  for sid in stories:
   for phase in phases:capture(page,sid,phase,'/story/'+sid,False)
   print(sid,'20/20',flush=True)
  (folder/'all.json').write_text(json.dumps([summary,errors]))
 b.close()
