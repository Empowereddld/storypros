"""Test retell control states on loopback. Simulated events cannot certify audible speech."""
import os
from journey import boot, local, sync_playwright
from resilience import goto

PROMPT = "A complete story includes"
SPEECH = """
const speak = speechSynthesis.speak.bind(speechSynthesis);
const cancel = speechSynthesis.cancel.bind(speechSynthesis);
window.retellCalls = [];
window.retellStops = 0;
let active = null;
speechSynthesis.speak = u => {
    if (!u.text.startsWith("A complete story includes")) return speak(u);
    window.retellCalls.push(u.text);
    if (window.retellMode === "native") return speak(u);
    if (window.retellMode === "error") {
        u.onerror?.({error: "synthesis-unavailable"});
    } else {
        active = u;
        u.onstart?.();
    }
};
speechSynthesis.cancel = () => {
    if (active) {
        active = null;
        window.retellStops++;
    }
    return cancel();
};
"""

def check(browser, mode):
    context = browser.new_context(reduced_motion="reduce")
    try:
        page = local(context)
        page.add_init_script(f"window.retellMode = '{mode}';\n" + SPEECH)
        boot(page)
        goto(page, 2, "retell-check")
        page.wait_for_function("window.retellCalls.length === 1")
        assert page.evaluate("retellCalls[0]").startswith(PROMPT)
        idle = page.get_by_role("button", name="Hear it again", exact=True)
        playing = page.get_by_role("button", name="Playing. Tap to start over", exact=True)
        if mode == "native":
            page.wait_for_timeout(1500)
            print("NATIVE voices", page.evaluate("speechSynthesis.getVoices().length"),
                  "playing indicator", playing.is_visible())
            if os.getenv("REQUIRE_RETELL_PLAYBACK") == "1":
                playing.wait_for()
        else:
            expected = playing if mode == "start" else idle
            expected.wait_for()
            expected.click()
            page.wait_for_function("window.retellCalls.length === 2")
            assert page.evaluate("retellCalls[0] === retellCalls[1]")
            expected.wait_for()
        page.get_by_role("button", name="Keep Going", exact=True).click()
        page.locator('[data-phase="personal-connection"]').wait_for()
        if mode == "start":
            assert page.evaluate("window.retellStops") == 2
        print("PASS", mode, "request and advancement")
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for mode in ("native", "error", "start"):
            check(browser, mode)
        browser.close()
