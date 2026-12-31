"""Check the local editor flow with an isolated browser profile and no cloud traffic."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv)>1 else 8080}"
KEY = 'storypros_character_preview-workspace-child'
DRAFT = 'storypros_draft_character_preview-workspace-child'
expect.set_options(timeout=25_000)

def local_only(route):
    r=route.request
    if r.method in ('GET','HEAD') and r.url.startswith(BASE+'/') and not urlsplit(r.url).path.startswith(('/api/', '/_server')):
        return route.continue_()
    route.abort()

def exercise(browser, width, height):
    errors=[]
    page=browser.new_page(viewport={'width':width,'height':height},has_touch=True,service_workers="block")
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',local_only)
    page.set_default_timeout(25000)
    def button(label):
        return page.get_by_role('button',name=label,exact=True).first
    def tap(label):
        button(label).tap()
    def check_arrow(walking=False):
        page.wait_for_function('''walking => {
          const portal = document.querySelector(`.village-map [aria-busy="${walking}"] .d1`);
          const sign = portal?.querySelector('.sign');
          if (!sign || portal.getAnimations().some(a => a.transitionProperty === 'opacity')) return false;
          const arrow = getComputedStyle(sign, '::after');
          return arrow.animationName === 'portal-point' && arrow.animationIterationCount === 'infinite'
            && arrow.animationPlayState === 'running' && arrow.content !== 'none'
            && arrow.visibility === 'visible' && Number(arrow.opacity) === 1
            && portal.checkVisibility({opacityProperty:true, visibilityProperty:true});
        }''',arg=walking)
    def check_pixels(sel):
        page.wait_for_function('''s => {
          const el=document.querySelector(s);
          if(!el||el.width<10||el.height<10) return false;
          const c=el.getContext("2d");
          const a=c.getImageData(0,0,el.width,el.height).data;
          return a.some((v,i)=>i%4===3&&v>100)
        }''',arg=sel)

    page.goto(BASE+'/login',wait_until='domcontentloaded')
    page.evaluate("""()=>{
      localStorage.setItem('storypros_workspace_session', JSON.stringify({role:'parent'}));
      localStorage.setItem('storypros_workspace_seeded_preview-workspace', 'true');
    }""")
    page.goto(BASE+'/home',wait_until='domcontentloaded')
    page.locator('[data-village-frame]:not([inert]) .cc-greeting').wait_for()
    expect(button('Create my character')).to_be_visible()
    assert not page.locator('canvas').count()
    tap('Create my character')
    expect(button('Next')).to_be_disabled()
    for choice in ('Light olive','Gentle'):
        tap(choice)
        tap('Next')
    styles = [
        ('Two puffs', 'Long hair', 'Braids', 'Side part', 'Short curls', 'No hair'),
        ('Bun', 'Big curls', 'Bob with flower', 'Locs', 'Buzz cut', 'Tousled'),
        ('Ponytail', 'Cornrows', 'Long waves', 'Fade', 'Twists', 'High-top fade'),
    ]
    expect(button('Next')).to_be_disabled()
    canvas = page.locator('.cc-preview canvas')
    check_pixels('.cc-preview canvas')
    # Compare the actual painted character, not just selection checkmarks.
    def painted():
        return canvas.evaluate('el => el.toDataURL()')
    seen = set()
    for group, names in enumerate(styles):
        if group:
            before = painted()
            tap('More styles')
            assert painted() == before, 'Browsing should never change the selection'
        assert page.locator('.cc-options button').count() == 6
        if group < 2:
            expect(button('More styles').locator('img')).to_have_count(3)
        else:
            expect(button('More styles')).to_have_count(0)
        if group:
            previous = button('Back to previous hairstyles').bounding_box()
            if group == 1:
                anchor = previous
            else:
                assert previous == anchor, 'The Back button should stay in place'
        for label in names:
            option = button(label)
            expect(option).to_be_visible()
            if width == 390 or label in ('Braids', 'Bun', 'Long waves'):
                tap(label)
                expect(option).to_have_attribute('aria-pressed', 'true')
                expect(page.locator('.cc-choice')).to_have_count(0)
                page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
                pixels = painted()
                assert pixels not in seen, f'{label} did not paint a distinct hairstyle'
                seen.add(pixels)
    tap('Back to previous hairstyles')
    tap('Bob with flower')
    tap('Next')
    tap('Back')
    expect(button('Bob with flower')).to_have_attribute('aria-pressed', 'true')
    tap('Next')
    tap('Dark brown')
    tap('Next')
    for label in ('Hearing aids','Glasses'):
        expect(button(label)).to_have_attribute('aria-pressed','false')
        tap(label)
        expect(button(label)).to_have_attribute('aria-pressed','true')
        tap(label)
    tap('Glasses')
    check_pixels('.cc-preview canvas')
    tap('Next')
    expect(button('Yellow')).to_be_visible()
    expect(button('Green')).to_be_visible()
    expect(page.locator('.cc-outfit .cc-option')).to_have_count(2)
    tap('Green')
    tap('Done')
    check_pixels('.cc-spot canvas')
    expected = dict(skin='#ecdac0',face='gentle',style='bob',hair='#48231a',glasses=True,aids=False,outfit='green')
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k))',DRAFT) == expected
    assert page.evaluate('k=>localStorage.getItem(k)',KEY) is None
    page.reload(wait_until='domcontentloaded')
    check_pixels('.cc-spot canvas')
    expect(button('Change my look')).to_be_visible()
    tap("Enter Story Village")
    assert page.evaluate('k=>localStorage.getItem(k)',DRAFT) is None
    check_pixels('.village-map canvas')
    greeting = page.get_by_role('heading',name='Hi, Ava!',exact=True)
    direction = page.get_by_text('Tap Story Portal',exact=True)
    expect(greeting).to_be_visible()
    expect(button('Hear where to go')).to_be_visible()
    expect(direction).to_be_visible()
    check_arrow()
    saved=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    assert saved == expected,saved
    page.reload(wait_until="domcontentloaded")
    check_pixels('.village-map canvas')
    expect(button('Hear where to go')).to_be_visible()
    tap('My Avatar')
    tap('Change my look')
    expect(button('Light olive')).to_have_attribute('aria-pressed','true')
    tap('Fair rose')
    tap('Cancel')
    assert saved == page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    tap('My Avatar')
    tap('Change my look')
    tap('Next')
    tap('Next')
    expect(button('Bob with flower')).to_have_attribute('aria-pressed','true')
    tap('Back to previous hairstyles')
    tap('No hair')
    tap('Next')
    expect(button('Glasses')).to_have_attribute('aria-pressed','true')
    tap('Next')
    tap('Done')
    assert saved == page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    assert page.evaluate('k=>localStorage.getItem(k)',DRAFT) is None
    tap('Save my look')
    check_pixels('.village-map canvas')
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).style',KEY)=='bare'
    page.get_by_role('region',name='Story Village').get_by_role('button',name='Story Portal').click()
    check_arrow(walking=True)
    expect(page).to_have_url(BASE+'/library',timeout=28000)
    check_pixels('canvas.player')
    page.locator('.story-portal:not([inert])').wait_for()
    tap('Back to Village')
    expect(greeting).to_be_visible()
    expect(direction).to_have_count(0)
    expect(button('Hear where to go')).to_have_count(0)
    assert page.locator('.village-map .d1 .sign').evaluate("el => getComputedStyle(el, '::after').content") == 'none'
    assert not errors,errors
    print('PASS  Create, reload after Done, edit, cancel, save, enter portal and return', width,height,flush=True)
    page.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-background-networking','--enable-unsafe-swiftshader'])
        for size in [(390,844),(1024,768)]:
            exercise(b,*size)
        b.close()
