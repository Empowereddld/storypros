import asyncio
from playwright.async_api import async_playwright, expect
BASE = 'http://localhost:8080'

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  for width, height, motion in [(1280,1800,'no-preference'),(769,698,'no-preference'),(390,844,'no-preference'),(390,844,'reduce')]:
   context = await browser.new_context(viewport={'width':width,'height':height}, reduced_motion=motion, service_workers='block')
   errors=[]
   page=await context.new_page()
   page.on('pageerror',lambda e:errors.append(str(e)))
   async def local(route):
    if route.request.method in ('GET','HEAD') and route.request.url.startswith(BASE) and '/api/' not in route.request.url and '/_server' not in route.request.url: await route.continue_()
    else: await route.abort()
   await page.route('**/*',local)
   await page.add_init_script("""if(location.origin==='http://localhost:8080') {
    window.flightTimes=[]; let start; let finished=false;
    function frame(now) {
     const loading=document.querySelector('[data-room-loading]');
     if(loading && start===undefined) start=now;
     if(!loading && start!==undefined && !finished) {flightTimes.push(now-start);finished=true;}
     requestAnimationFrame(frame);
    } requestAnimationFrame(frame);
   }""")
   try:
    await page.goto(BASE+'/login',wait_until='domcontentloaded')
    await expect(page.get_by_role('button',name='Open main dashboard',exact=True)).to_be_visible()
    await page.evaluate("""() => {localStorage.setItem('storypros_workspace_session',JSON.stringify({role:'parent'}));localStorage.setItem('storypros_workspace_seeded_preview-workspace','true');}""")
    await page.goto(BASE+'/home',wait_until='domcontentloaded')
    await expect(page.get_by_role('button',name='Create my character',exact=True)).to_be_visible()
    await expect(page.locator('[data-room-loading]')).to_have_count(0)
    await expect(page.locator('[data-village-frame]')).not_to_have_attribute('inert','')
    await page.wait_for_function('window.flightTimes.length > 0')
    duration=await page.evaluate('flightTimes[0]')
    if motion=='no-preference': assert duration>=1800, duration
    else: assert duration<1800,duration
    await page.get_by_role('button',name='Create my character',exact=True).click()
    await expect(page.get_by_role('heading',name='Choose a skin tone',exact=True)).to_be_visible()
    assert not errors,errors
    print(f'PASS {width}x{height} {motion}: logo completed before reveal ({duration:.0f}ms); setup opens')
   except:
    print(await page.locator('body').aria_snapshot())
    raise
   finally: await context.close()
  await browser.close()
asyncio.run(main())
