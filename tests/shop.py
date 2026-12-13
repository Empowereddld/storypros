"""Late entitlement notifications and local shop transactions using fake profiles."""
from discovery import family
from journey import CHILD, PROGRESS, URL, boot, local, sync_playwright


def updated_access(browser):
    ctx = browser.new_context(viewport={"width": 1024, "height": 768})
    p = local(ctx)
    family(ctx, p)
    p.goto(URL + "/library")
    locked = p.locator(".bookshelf [data-locked=true]")
    locked.first.wait_for()
    original = locked.count()
    for tier in ("premium", "free"):
        p.evaluate("""([childId, tier]) => {
            const children = { [childId]: {childId, tier} };
            localStorage.setItem("storypros_subscriptions", JSON.stringify({children}));
            window.dispatchEvent(new Event("storypros:subscriptions-updated"));
        }""", [CHILD, tier])
        locked.first.wait_for(state="detached" if tier == "premium" else "attached")
        assert locked.count() == (0 if tier == "premium" else original)
    print("PASS late entitlement changes refresh the displayed books without reloading")
    ctx.close()


def purchase(browser):
    ctx = browser.new_context(viewport={"width": 1024, "height": 768})
    p = local(ctx)
    boot(p)
    p.goto(URL + "/shop")
    button = p.get_by_text("Sunset Glider", exact=True).first
    button.click()
    dialog = p.locator("dialog[open]")
    dialog.wait_for()
    assert dialog.evaluate("d => d.contains(document.activeElement)")
    assert dialog.get_by_text("Not enough Coins", exact=True).is_disabled()
    p.keyboard.press("Escape")
    dialog.wait_for(state="detached")
    assert button.evaluate("b => b.closest('button') === document.activeElement")
    p.evaluate("""k => {
        const profile = JSON.parse(localStorage.getItem(k));
        profile.paperPlanes = 205;
        localStorage.setItem(k, JSON.stringify(profile));
    }""", PROGRESS)
    p.reload()
    button.click()
    dialog.get_by_role("button", name="Unlock for 100").evaluate("b=>{b.click();b.click()}")
    dialog.wait_for(state="detached")
    assert p.evaluate("k=>JSON.parse(localStorage.getItem(k)).paperPlanes", PROGRESS) == 105
    assert p.evaluate("id=>JSON.parse(localStorage.storypros_shop)[id]", CHILD).count("plane-sunset") == 1
    p.locator("header").get_by_text("105", exact=True).first.wait_for()
    print("PASS shop dialog focus, disabled state, Escape, one debit and one unlock on double tap")
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch()
        updated_access(chromium)
        purchase(chromium)
        chromium.close()
