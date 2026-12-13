"""Isolated checkpoint and failure probes complementing complete playthroughs."""
from journey import CHILD, PHASES, STORIES, URL, boot, local, shot, sync_playwright, re
def goto(p,n,phase,index=0,start=False):
    story=STORIES[n-1]["id"]
    p.evaluate("""([childId,storyId,phase,phaseIndex,index])=>{
        localStorage.setItem('storypros_checkpoint_'+childId+'_'+storyId,JSON.stringify({
          childId,storyId,phaseIndex,phase,phaseResults:[],savedAt:new Date().toISOString(),step:{index,attempts:[]}}))
        }""",[CHILD,story,phase,PHASES.index(phase),index])
    p.goto(URL+"/story/"+story)
    p.get_by_role('button',name="Start over" if start else "Keep going",exact=True).last.click()
    p.locator('[data-phase="'+('slides' if start else phase)+'"]').wait_for()

def check(p):
    goto(p,6,"sequencing")
    bank=p.locator('[data-piece]')
    slots=p.locator('[data-slot]')
    def pictures():
        return bank.locator('img').evaluate_all('xs=>xs.map(x=>x.src)')
    images=pictures()
    indices=sorted(range(6),key=lambda i:re.search(r'slide-(\d+)',images[i])[1])
    bank.nth(indices[-1]).drag_to(slots.first)
    slots.first.locator('img').wait_for()
    p.set_viewport_size(dict(width=1024,height=768))
    assert pictures()==images and slots.first.locator('img').evaluate('x=>x.src')==images[indices[-1]]
    for i in indices[:-1]: bank.nth(i).click()
    p.get_by_text("Check Order",exact=True).click()
    p.get_by_text('Try Again',exact=True).click()
    for i in indices: bank.nth(i).click()
    shot(p,"ordered")
    p.get_by_text("Check Order",exact=True).click()
    p.get_by_text("Perfect order!",exact=True).wait_for()
    print("PASS Kite drag, rotate, retry and tap order")
    p.route('**/*quiz-**',lambda r:r.abort())
    goto(p,5,"vocab-quiz")
    p.set_viewport_size(dict(width=360,height=740))
    for j,w in enumerate(STORIES[4]['vocabulary_words']):
        for i,q in enumerate(w["quiz_questions"]):
            if q['prompt'].startswith("Which sentence"):
                shot(p,"failed-cues"+str(j))
                assert all(p.locator(".choice-cue").all_text_contents())
            idx=next(i for i,o in enumerate(q['options']) if o.get('correct'))
            p.locator('.choice-letter').nth(idx).click()
            assert p.locator('.quiz-options button[aria-pressed=true]').count()==1
            p.get_by_text("Check Answer",exact=True).click()
            p.get_by_role('button',name='Next',exact=True).last.click()
    print("PASS Treasure Hunt failed sentence pictures and letter selection")
    goto(p,10,'slides',2)
    p.evaluate('document.documentElement.style.fontSize="200%"')
    shot(p,'large')
    assert p.locator('.reader-voice p').inner_text().strip()==STORIES[9]['slides'][2]['text'].strip()
    p.get_by_role("button",name="Next",exact=True).click()
    print('PASS Lunchroom, 200% font and Next')
if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        p=local(b.new_context(viewport=dict(width=768,height=1024)))
        boot(p)
        try: check(p)
        except Exception:
            shot(p,'problem')
            raise
        b.close()
