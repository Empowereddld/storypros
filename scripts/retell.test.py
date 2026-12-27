"""Run python scripts/retell.test.py <port> against a local build. Synthetic mic only."""
import re
import shutil
import sys
import wave
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
STORY = "dan-and-the-paper-cut"
CHILD = "preview-workspace-child"
KEY = f"storypros_checkpoint_{CHILD}_{STORY}"
SAVE = "Save to device · Grown-ups"

# Count real browser microphone tracks, recording blob URLs, clip order, and awards.
# Keep no audio in the test except a disposable Playwright download.
OBSERVE = """
window.awards = [];
window.tracks = [];
window.liveUrls = new Set();
window.plays = [];
window.decoded = [];
window.requests = 0;
window.recorders = [];
window.spoken = [];
window.narratedWithLiveMic = false;
if (window.MediaRecorder) {
  const start = MediaRecorder.prototype.start;
  MediaRecorder.prototype.start = function(...args) {
    recorders.push(this);
    return start.apply(this, args);
  };
}
function checkMic() {
  if (tracks.some(t => t.readyState === 'live' && t.enabled)) narratedWithLiveMic = true;
}
if (window.speechSynthesis) speechSynthesis.speak = utterance => {
  checkMic();
  spoken.push(utterance.text);
  utterance.onend?.();
};
window.addEventListener("storypros:coin-earned", e=>awards.push([e.detail.activity,e.detail.amount]));
const devices = navigator.mediaDevices;
const request = devices.getUserMedia.bind(devices);
devices.getUserMedia = async constraints=>{
  requests++;
  const stream = await request(constraints);
  tracks.push(...stream.getAudioTracks());
  return stream;
};
const create = URL.createObjectURL;
const revoke = URL.revokeObjectURL;
const ids = new WeakMap();
let nextId = 0;
const urls = new Map();
URL.createObjectURL = blob=>{
  const url = create(blob);
  if(blob.type?.startsWith("audio/")) {
    if(!ids.has(blob)) ids.set(blob, ++nextId);
    urls.set(url, ids.get(blob));
    liveUrls.add(url);
  }
  return url;
};
URL.revokeObjectURL = url=>{
  liveUrls.delete(url);
  urls.delete(url);
  revoke(url);
};
const play = HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play = function(...args){
  checkMic();
  if(urls.has(this.src)) {
    const id = urls.get(this.src);
    this.addEventListener("playing", ()=>plays.push(id), {once:true});
  }
  return play.apply(this,args);
};
const decode = OfflineAudioContext.prototype.decodeAudioData;
OfflineAudioContext.prototype.decodeAudioData = async function(...args){
  const data = await decode.apply(this,args);
  decoded.push(data.length);
  return data;
};
"""


def run(browser, mic):
    page = browser.new_page(is_mobile=True, has_touch=True, service_workers="block",
                            viewport={"width": 390, "height": 844})
    if mic:
        page.context.grant_permissions(["microphone"], origin=BASE)
    elif mic is None:
        # Isolated browser with no recorder. No permissions should be requested.
        page.add_init_script("Object.defineProperty(window, 'MediaRecorder', {value: undefined});")
    errors = []

    def local_only(route):
        req = route.request
        path = urlsplit(req.url).path
        if req.method not in ("GET", "HEAD"):
            errors.append((req.method, path))
        elif req.url.startswith(BASE + "/") and not path.startswith(("/api/", "/_server", "/__l5e/")):
            return route.continue_()
        route.abort()

    page.route("**/*", local_only)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(12000)
    page.set_default_navigation_timeout(45000)
    page.add_init_script(OBSERVE)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tap(name):
        button(name).tap()

    def saved():
        assert page.evaluate("""() => !/blob:http|data:audio|audio\\/(webm|wav|mp4)/i.test(
          JSON.stringify([localStorage,sessionStorage]))""")
        return page.evaluate("key=>JSON.parse(localStorage.getItem(key))", KEY)

    def check_idle():
        assert page.evaluate("tracks.every(t=>t.readyState==='ended') && liveUrls.size===0")

    def record(name):
        tap(name)
        expect(button("Stop recording")).to_be_visible()
        expect(button("Story Check")).to_have_count(0)
        expect(button("I added it")).to_have_count(0)
        assert page.evaluate("tracks.filter(t=>t.readyState==='live').length") == 1
        page.wait_for_timeout(550)
        start = page.evaluate("requests")
        tap("Pause for a hint")
        expect(button("Keep recording")).to_be_visible()
        assert page.evaluate("!tracks.at(-1).enabled && recorders.at(-1).state==='paused'")
        if name == "Record Optional":
            tap("Hint for Feeling")
        expect(page.get_by_text("How did Dan feel?", exact=True)).to_be_visible()
        tap("Hear the sentence starter")
        page.wait_for_function("spoken.includes('Dan felt …')")
        tap("Hear this again")
        page.wait_for_function("spoken.some(line=>line.startsWith('How did Dan feel?'))")
        assert page.evaluate("!tracks.at(-1).enabled && !narratedWithLiveMic")
        tap("Keep recording")
        expect(button("Pause for a hint")).to_be_visible()
        assert page.evaluate("tracks.at(-1).enabled && recorders.at(-1).state==='recording'")
        assert page.evaluate("requests===recorders.length && requests") == start
        if name == "Record Optional":
            tap("Quit story")
            expect(button("Leave and delete")).to_be_visible()
            assert page.evaluate("!tracks.at(-1).enabled && recorders.at(-1).state==='paused'")
            tap("Stay")
            tap("Keep recording")
        page.wait_for_timeout(550)
        tap("Stop recording")
        expect(button("Record again")).to_be_visible()
        check_idle()

    def play(name, count):
        before = page.evaluate("plays.length")
        tap(name)
        page.wait_for_function("n=>plays.length===n", arg=before+count)
        expect(button(name)).to_be_visible()
        check_idle()

    def resume():
        button("Keep going").tap(timeout=60000)  # cold Vite hydration can take longer
        button("Quit story").wait_for()
        if button("Hide dev phase nav").count():
            tap("Hide dev phase nav")

    # Seed only our loopback origin. A fresh context has no login or child data.
    page.add_init_script("""(() => {
      if (location.origin !== "%s" || localStorage.getItem("%s")) return;
      const key = "%s", childId = "%s", storyId = "%s";
      localStorage.setItem("storypros_workspace_session",JSON.stringify({role:"parent"}));
      localStorage.setItem("storypros_workspace_seeded_preview-workspace","true");
      localStorage.setItem("storypros_village_sound","false");
      localStorage.setItem(key,JSON.stringify({childId,storyId,phaseIndex:15,
        phaseResults:[],savedAt:new Date().toISOString()}));
    })()""" % (BASE, KEY, KEY, CHILD, STORY))
    page.goto(BASE + "/story/" + STORY, wait_until="domcontentloaded")
    resume()
    tap("Start")
    expect(button("Hint for Feeling")).to_be_visible()
    tap("Hint for Feeling")
    expect(page.get_by_text("Dan felt …", exact=True)).to_be_visible()
    tap("All pictures")
    assert saved()["phaseIndex"] == 16 and page.evaluate("requests") == 0
    if mic:
        record("Record Optional")
        play("Listen to my story", 1)
    elif mic is None:
        expect(button("Record Optional")).to_have_count(0)
    else:
        tap("Record Optional")
        expect(page.get_by_text("You can still tell your story out loud.", exact=False)).to_be_visible()
    tap("Story Check")
    expect(button("I said it")).to_be_visible()
    assert saved()["phaseIndex"] == 17
    check_idle()
    tap("Finish here")
    tap("Keep checking")
    for _ in range(3):
        tap("I said it")
    tap("Add it")
    if mic is None:
        progress = saved()["itemProgress"]
        assert progress["index"] == 3 and progress["view"] == "add"
        assert progress["marks"] == ["said"] * 3 + ["open"] * 3
        page.reload(wait_until="domcontentloaded")
        resume()
        expect(page.get_by_text("How did Dan feel?", exact=True)).to_be_visible()
        expect(button("Record this part")).to_have_count(0)
    tap("Later")
    for _ in range(2):
        tap("I said it")
    expect(button("Feeling, add later")).to_have_attribute("aria-current", "step")
    tap("Add it")
    expect(button("Later")).to_have_count(0)
    assert page.evaluate("requests") == (0 if mic is None else 1)
    check_idle()
    if mic:
        record("Record this part")
        play("Listen to this part", 1)
        tap("I added it")
        expect(page.get_by_text("You added how Dan felt!", exact=False)).to_be_visible()
        play("Listen to my story", 2)
        ids = page.evaluate("plays")
        assert ids[0] != ids[1] and ids[:2] == ids[2:]

        def open_downloads():
            tap(SAVE)
            expect(page.locator("a[download]")).to_have_count(0)
            challenge = page.get_by_text(re.compile(r"^\d+ \+ \d+ = \?$")).inner_text()
            for digit in str(sum(map(int, re.findall(r"\d+", challenge)))):
                tap(digit)

        open_downloads()
        link = page.get_by_role("link", name="Download recording")
        expect(link).to_have_attribute("href", re.compile(r"^blob:"))
        with page.expect_download() as download:
            link.tap()
        file = download.value
        assert file.suggested_filename == STORY + ".wav"
        with wave.open(str(file.path())) as wav:
            lengths = page.evaluate("decoded")
            # Both sides of each pause are present in one take.
            assert len(lengths) == 2 and min(lengths) > .8 * wav.getframerate()
            assert wav.getnchannels() == 1 and wav.getsampwidth() == 2
            assert wav.getnframes() == sum(lengths) + round(.35 * wav.getframerate())
        file.delete()
        tap("Back to Story Check")
        check_idle()
        assert page.evaluate("sessionStorage.getItem('storypros_parent_gate_until')") is None
        # When decoding is unavailable, both native recordings are still accessible.
        page.evaluate("window.OfflineAudioContext = undefined")
        open_downloads()
        for title in ("Download story", "Download Feeling detail"):
            link = page.get_by_role("link", name=title, exact=True)
            expect(link).to_have_attribute("href", re.compile(r"^blob:"))
            with page.expect_download() as download:
                link.tap()
            assert download.value.path().stat().st_size > 0
        tap("Back to Story Check")
        check_idle()
        tap(SAVE)
        tap("Go back")
        tap("Delete")
        tap("Delete it")
        expect(button("Listen to my story")).to_have_count(0)
    elif mic is None:
        expect(button("Record this part")).to_have_count(0)
        tap("I added it")
        expect(page.get_by_text("You added how Dan felt!", exact=False)).to_be_visible()
        assert page.evaluate("requests") == 0
    else:
        expect(button("Record this part")).to_have_count(0)
        tap("Skip this part")
        expect(page.get_by_text("Nice work!", exact=False)).to_be_visible()
        tap("See pictures")
        tap("I said it")
        expect(page.get_by_text("You checked all six parts", exact=False)).to_be_visible()
    expect(button(SAVE)).to_have_count(0)
    tap("Keep going")
    expect(page.get_by_text("Your Turn", exact=True)).to_be_visible()
    checkpoint = saved()
    assert checkpoint["phaseIndex"] == 18
    assert [r["phase"] for r in checkpoint["phaseResults"]] == [
        "intro-retell", "delayed-retell", "retell-check"
    ]
    assert all(r["attempts"] == [] for r in checkpoint["phaseResults"])
    # Reload resets this page's event log, and must not pay the reward again.
    assert page.evaluate("awards") == ([] if mic is None else [["delayed-retell", 5]])
    check_idle()
    assert not errors, errors
    page.context.close()
    print({True: "Recorded", False: "Denied microphone", None: "No recorder"}[mic],
          "path passed.", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--use-fake-device-for-media-stream", "--deny-permission-prompts"])
        run(browser, True)
        run(browser, False)
        run(browser, None)
        browser.close()
    print("Retell, playback, Story Check, local export, denied mic and rewards passed.")
