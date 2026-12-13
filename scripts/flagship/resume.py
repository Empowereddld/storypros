from serve_local import serve, launch
import sys
from playwright.sync_api import sync_playwright
url=serve(sys.argv[1])
with sync_playwright() as p:
 b=launch(p)
 page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
 page.set_default_timeout(6000)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 def tap(name):page.get_by_role('button',name=name,exact=True).first.click()
 def choose(c):
  page.locator('[data-answer-option="'+c+'"] button:not([data-listen])').click()
  tap('Check Answer')
  page.locator('dialog[open] [data-tactile]').first.click()
  page.locator('.answer-dialog[open]').wait_for()
 def resume():
  page.reload(wait_until='domcontentloaded')
  tap('Keep going')
 def check():
  return page.evaluate('()=>JSON.parse(localStorage.getItem("storypros_checkpoint_demo-explorer-child_dan-joins-the-game"))')
 page.goto(url+'?path=/story/dan-joins-the-game')
 page.locator('.reader-pager [data-tactile]').click()
 page.wait_for_function("document.querySelector('.reader-top')?.innerText.includes('2/6')")
 page.reload();tap('Start over')
 page.locator('.reader-pager').wait_for()
 assert not check()
 for number in range(1,7):
  page.wait_for_function("n=>document.querySelector('.reader-top')?.innerText.includes(n+'/6')",arg=number)
  page.locator('.reader-pager [data-tactile]').click()
 page.locator('[data-phase=intro-questions]').wait_for()
 resume()
 tap('Start')
 choose('a')
 resume()
 assert page.locator('[data-answer-option=a] button:not([data-listen])').is_disabled()
 assert not check()['step']['attempts'][0].get('is_correct')
 assert check()['step']['attempts'][0]['selected_option']=='a'
 choose('b')
 resume()
 page.locator('.answer-dialog[open]').wait_for()
 tap('Next question')
 assert len(check()['step']['attempts'])==2
 print('Start over, phase boundary, wrong submission and correct reveal restored after reload',flush=True)
 page.goto(url+'?path=/story/dan-and-the-paper-cut')
 page.locator('.reader-pager [data-tactile]').click()
 page.wait_for_function("document.querySelector('.reader-top')?.innerText.includes('2/6')")
 resume()
 page.locator('.reader-top').wait_for()
 assert page.locator('.reader-top').inner_text().find('2/6')>=0
 print('Dan and the Paper Cut page 2 checkpoint',flush=True)
 b.close()
