"""Capture local rendered application panels. Review before copying to src/edition/previews."""
from journey import OUT,URL,boot,local,sync_playwright
from resilience import goto
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=local(b.new_context(viewport=dict(width=1024,height=812),reduced_motion="reduce"))
    boot(p)
    for name,phase in [] if __import__("os").getenv("REPORT_ONLY") else [('read','slides'),('words','vocab-intro'),('ask','comprehension'),('order','sequencing'),('connect','personal-connection')]:
        goto(p,3,phase,1 if phase=='slides' else 0)
        if phase=='sequencing':
            for piece in ['slide-01','slide-02','slide-03']:
                p.locator('[data-piece] img[src*="'+piece+'"]').first.locator('..').click()
        if phase=='comprehension':
            p.locator("[data-answer-option] button:not([data-listen])").nth(1).click()
        p.wait_for_timeout(850)
        stage=p.locator(".story-stage")
        print(name,stage.bounding_box())
        stage.screenshot(path=OUT/(name+'.jpg'),quality=89)
    p.set_viewport_size(dict(width=1024,height=1850))
    p.goto(URL+'/dashboard')
    p.get_by_text("Family Dashboard",exact=True).wait_for()
    p.wait_for_timeout(900)
    if p.locator(".family-report").count():
        p.locator(".family-report").screenshot(path=OUT/"dashboard.jpg",quality=88)
    b.close()
