"""Independent local checks for breaks, permission races, navigation and the private village."""
from pathlib import Path
import json,sys,re
from serve_local import launch,serve
from playwright.sync_api import sync_playwright
url=serve(sys.argv[1])
with sync_playwright() as playwright:
 browser=launch(playwright)
 def make():
  page=browser.new_page(reduced_motion='reduce',viewport={'width':1024,'height':768})
  page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
  page.set_default_timeout(10000)
  page.on('pageerror',lambda e:print('UI ERROR',str(e)[:110],flush=True))
  return page
 page=make()
 def tap(label):page.get_by_role('button',name=label,exact=True).first.click()
 def goto(path):page.goto(url+'?path='+path,wait_until='domcontentloaded')
 goto('/playground&session=')
 for game in ['Tic-tac-toe with Dan','Jumping jacks with Ming','Dance party with Daria','Memory cards with Dan','Frog hops with Ming','Painting with Daria']:
  tap('Play '+game);tap('Start')
  if 'Ming' in game or 'Dance' in game:page.locator('img.break-film').wait_for()
  tap("I'm done")
  page.locator('.play-cards').wait_for()
  print('game',game,flush=True)
 goto('/shop')
 page.locator('.shop-grid button').first.click()
 page.locator('.purchase-sheet[open]').wait_for()
 page.keyboard.press('Escape')
 assert not page.locator('.purchase-sheet[open]').count()
 print('shop closed with Escape',flush=True)
 goto('/story/dan-joins-the-game&phase=delayed-retell')
 page.evaluate("""()=>{Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{throw Error('test denial')}})}""")
 tap('Start recording')
 page.get_by_text('We couldn',exact=False).first.wait_for()
 tap('Done')
 page.locator('[data-phase="retell-check"]').wait_for()
 print('optional recording denial',flush=True)
 goto('/story/dan-joins-the-game&phase=delayed-retell')
 page.evaluate("""()=>{window.stopped=0;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>new Promise(res=>{window.deliver=()=>res({getTracks:()=>[{stop:()=>window.stopped++}]})})})}""")
 tap('Start recording');tap('Done')
 page.locator('[data-phase="retell-check"]').wait_for()
 page.evaluate('()=>window.deliver()')
 page.wait_for_function('window.stopped===1')
 print('late permission releases tracks',flush=True)
 goto('/story/dan-joins-the-game&phase=delayed-retell')
 page.evaluate("""()=>{const ctx=new AudioContext();window.testCtx=ctx;const synth=ctx.createOscillator(), media=ctx.createMediaStreamDestination();synth.connect(media);synth.start();window.fake=media.stream;
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>fake});
  const old=URL.revokeObjectURL.bind(URL);window.revoked=0;URL.revokeObjectURL=url=>{revoked++;old(url)}}""")
 tap('Start recording');page.wait_for_timeout(550);tap('Stop recording')
 tap('Listen to my recording');page.wait_for_timeout(180);tap('Delete')
 assert page.evaluate('()=>window.revoked>=1&&fake.getTracks().every(t=>t.readyState==="ended")')
 print('in-memory synthetic recording playback, deletion and release',flush=True)
 page.close();page=make()
 goto('/showcase#room')
 page.locator('.sp-door.locked').first.click()
 page.locator('#sp-topic').wait_for()
 assert not page.locator('.sp-story button.primary:has-text("Read story")').count()
 tap('Close')
 def portal():
  page.locator('.sp-door').first.click()
  page.locator('dialog .sp-story button.primary').click()
  page.locator('[data-phase=slides]').wait_for()
 def wallet():return page.evaluate('()=>JSON.parse(localStorage.getItem("storypros-focused-village-v1")).player.coins')
 def balance():return page.evaluate('()=>JSON.parse(localStorage.getItem("storypros_progress_demo-explorer-child")).paperPlanes')
 initial,coins=wallet(),balance()
 flow=Path(__file__).with_name('path.js').read_text().strip().rstrip(';')
 story=next(json.load(f.open()) for f in Path('content').glob('story-*.json') if 'dan-and-the-paper-cut' in f.name)
 for i in range(2):
  portal()
  assert len(page.evaluate(flow,story))==20
  page.locator('.sp-door.complete').first.wait_for()
  page.wait_for_function('n=>JSON.parse(localStorage.getItem("storypros-focused-village-v1")).player.coins===n',arg=initial+50)
  if i==0:
   new=balance()
   assert new>coins
  assert balance()==new
  print('village completion',i+1,'stars',wallet(),'lesson coins',balance(),flush=True)
 browser.close()
