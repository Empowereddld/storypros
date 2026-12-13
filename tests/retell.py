"""Only a generated local tone. Never request a physical microphone."""
from resilience import goto
from journey import boot,local,shot,sync_playwright,URL
MICS="""
window.tracks=[]
window.blobs=new Set()
window.opened=[]
const register=URL.createObjectURL.bind(URL)
const revoke=URL.revokeObjectURL.bind(URL)
URL.createObjectURL=b=>{const url=register(b);if(b.type.startsWith('audio/'))blobs.add(url);return url}
URL.revokeObjectURL=url=>{blobs.delete(url);revoke(url)}
navigator.mediaDevices.getUserMedia=async ()=>{
  if(window.deny)throw new DOMException('synthetic','NotAllowedError')
  const ac=new AudioContext(),osc=ac.createOscillator(),dest=ac.createMediaStreamDestination()
  osc.connect(dest)
  osc.start()
  tracks.push(...dest.stream.getTracks())
  if(window.delay)await new Promise(r=>window.permit=r)
  return dest.stream
}
"""
def test(p):
    posts=[]
    p.on("request",lambda r:posts.append(r.method) if r.method!="GET" else None)
    boot(p)
    goto(p,2,"delayed-retell")
    def button(name):
        return p.get_by_role("button",name=name,exact=True)
    def click(name):
        button(name).click()
    def quiet():
        p.wait_for_function("()=>tracks.every(t=>t.readyState==='ended')&&!blobs.size")
    assert p.locator('.retell-frames img').count()==6
    click('Start recording')
    button('Stop recording').wait_for()
    p.set_viewport_size(dict(width=820,height=1180))
    shot(p,'recording',930)
    click('Stop recording')
    click('Listen to my recording')
    click('Pause my recording')
    click('Record again')
    p.wait_for_timeout(680)
    click('Stop recording')
    shot(p,'playback')
    click('Delete')
    quiet()
    p.evaluate('window.deny=true')
    click('Start recording')
    p.get_by_text("We couldn't hear",exact=False).wait_for()
    shot(p,'denied')
    click("Done")
    p.locator(".retell-check").wait_for()
    assert p.locator(".sequence-row img").count()==6
    p.wait_for_timeout(800)
    p.locator(".retell-check button").first.click()
    click('Keep Going')
    print('PASS local record, rotate, replay, pause, re-record, delete, deny, Carnival frames and retell replay')
    for mode in ["late","active","unsupported"]:
        goto(p,11,"delayed-retell")
        if mode=="late":
            p.evaluate("window.delay=true")
            click('Start recording')
            p.wait_for_function("()=>!!window.permit")
        if mode=="active":
            click("Start recording")
            button("Stop recording").wait_for()
        if mode=="unsupported":
            p.evaluate("sessionStorage.setItem('unsupported','1')")
            p.set_viewport_size(dict(width=390,height=844))
            p.emulate_media(reduced_motion="reduce")
            p.reload()
            click("Keep going")
            p.get_by_text("We couldn't hear",exact=False).wait_for()
        click('Done')
        p.locator(".retell-check").wait_for()
        if mode=="late":p.evaluate("permit()")
        quiet()
        print('PASS',mode)
    assert not posts,posts
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        ctx=b.new_context(viewport=dict(width=1180,height=820))
        ctx.add_init_script(MICS+";if(sessionStorage.getItem('unsupported'))delete window.MediaRecorder")
        p=local(ctx)
        try:test(p)
        except Exception:
            shot(p,'failure')
            raise
        b.close()
