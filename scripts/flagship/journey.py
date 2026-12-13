"""Real pointer and keyboard input. Record the scenario uninterrupted, including a resize."""
from serve_local import serve, launch
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,re,json
source,folder=sys.argv[1:3]
base=serve(source)
out=Path(folder)
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
 b=launch(p)
 for motion in ['no-preference','reduce']:
  ctx=b.new_context(viewport={'width':1100,'height':740},record_video_dir=out,record_video_size={'width':1100,'height':740},reduced_motion=motion)
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
  page=ctx.new_page()
  page.on('pageerror',lambda err:print(str(err)[:170],flush=True))
  page.set_default_timeout(10000)
  def wait(ms=540):page.wait_for_timeout(ms)
  def click(s,ms=550):page.locator(s).first.click();wait(ms)
  def tap(name,ms=600):page.get_by_role('button',name=re.compile(name,re.I)).first.click();wait(ms)
  def goto(path):page.goto(base+'?path='+path,wait_until='domcontentloaded')
  def seen(phase):page.locator('[data-phase="'+phase+'"]').wait_for()
  def check():return page.evaluate("""()=>JSON.parse(localStorage.getItem('storypros_checkpoint_demo-explorer-child_dan-joins-the-game'))""")
  goto('/home')
  page.locator('.home-story').wait_for()
  wait(940)
  click('.home-story [data-tactile]',930)
  seen('slides')
  page.locator('.reader-pager [data-tactile]').focus()
  page.keyboard.press('ArrowRight');wait(750)
  assert check()['step']['index']==1
  assert int(page.get_by_role("progressbar",name='Whole story progress').get_attribute("aria-valuenow"))>0
  tap('Listen to this page',400);tap('Quit story')
  click('.home-story [data-tactile]',850)
  tap('^Keep going$',820)
  assert page.locator('.reader-voice p').inner_text().startswith('They were')
  print(motion,'page 2 resume',flush=True)
  page.set_viewport_size({'width':740,'height':1100});wait(1140)
  page.set_viewport_size({'width':1100,'height':740});wait(700)
  for i in range(5):click('.reader-pager [data-tactile]',470)
  tap('^Start$',780)
  seen('comprehension')
  click('[data-answer-option="a"] [data-listen]',520)
  assert not page.locator('[data-answer-option] [aria-pressed=true]:not([data-listen])').count()
  for opt in ('a','b'):
   click('[data-answer-option="'+opt+'"] button:not([data-listen])')
   tap('Check Answer',750)
   tap('^Yes',900)
   if opt=='a':tap('Try again',550)
   else:tap('Next question',670)
  assert check()['step']['index']==1 and len(check()['step']['attempts'])==2
  tap('Quit story');click('.home-story [data-tactile]');tap('^Keep going$',1050)
  assert check()['step']['index']==1
  print(motion,'question 2 resume, corrected response',flush=True)
  video=page.video
  ctx.close()
  video.save_as(out/('full.webm' if motion=='no-preference' else 'reduced.webm'))
 b.close()
