"""Exercise real transitions, small screens and all vocabulary choices on local data.

Example: python3 tests/compact.py 1 3 9
With no arguments the complete 11-story set is checked.
"""
import sys

from journey import OUT, STORIES, boot, local, run, sync_playwright

PHONES = ((320, 568), (667, 375))
VERIFY = """() => {
    const errors = [];
    const box = (node) => node.getBoundingClientRect();
    for (const node of document.querySelectorAll(
        '.choice-label, .quiz-prompt p, .quiz-word h1, .order-slots button, .retell-frames p, #answer-feedback'
    )) {
        if (node.scrollWidth > node.clientWidth + 2 || (node.matches('.choice-label') && node.clientWidth < 78)) {
            errors.push([node.innerText, 'width', node.clientWidth, node.scrollWidth]);
        }
    }
    for (const node of document.querySelectorAll(
        '.order-slots button, .quiz-bank button, .retell-page button'
    )) {
        if (!node.getClientRects().length) continue;
        const {width, height} = box(node);
        if (width < 43.9 || height < 43.9) errors.push([node.innerText, 'target', width, height]);
    }
    for (const card of document.querySelectorAll('.quiz-options [data-answer-option]')) {
        const label = card.querySelector('.choice-label'), audio = card.querySelector('[data-listen]');
        if (audio && box(label).right > box(audio).left + 1 && box(label).top < box(audio).bottom) {
            errors.push([label.innerText, 'speaker overlap']);
        }
    }
    return errors;
}"""


def exercise(browser, number):
    ctx = browser.new_context(viewport=dict(width=320, height=568), reduced_motion="reduce")
    p = local(ctx)
    boot(p, number == 1)
    issues = []
    visits = 0

    def inspect(step):
        nonlocal visits
        if step.startswith("vocab-item-"):
            visits += 1
            y = p.locator(".quiz-page").evaluate("panel => panel.scrollTop")
            if y > 1:
                issues.append((step, "new prompt not at top", y))
        elif step not in ("sequencing", "delayed-retell", "q1-response"):
            return
        for width, height in PHONES:
            p.set_viewport_size(dict(width=width, height=height))
            # Check the first frame and the settled orientation. Both must be readable.
            immediate = p.evaluate(VERIFY)
            p.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))")
            errors = immediate or p.evaluate(VERIFY)
            if errors:
                issues.append((step, width, errors))
                if len(issues) < 3:
                    p.screenshot(path=OUT / f"layout-{number}-{step}-{width}.jpg")
        p.set_viewport_size(dict(width=320, height=568))

    try:
        run(p, number, inspect=inspect)
        assert visits == sum(len(w["quiz_questions"]) for w in STORIES[number-1]["vocabulary_words"])
        print("Checked", number, visits, "prompts in both orientations", len(issues), "issues", issues[:2], flush=True)
        return issues
    finally:
        ctx.close()


if __name__ == "__main__":
    numbers = list(map(int, sys.argv[1:])) or list(range(1, len(STORIES)+1))
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        results = [exercise(browser, n) for n in numbers]
        browser.close()
    assert not any(results), "Inspect the listed compact layout issues"
