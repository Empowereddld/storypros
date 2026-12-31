"""Smoke-test the public page on local Vite. No sign-ins, form submissions or remote requests."""
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = f"http://127.0.0.1:{int(sys.argv[1]) if len(sys.argv) > 1 else 8080}"
expect.set_options(timeout=15_000)


def local_only(route):
    request = route.request
    if (
        request.method in ("GET", "HEAD")
        and request.url.startswith(BASE + "/")
        and not request.url.startswith((BASE + "/_server", BASE + "/api/"))
    ):
        return route.continue_()
    route.abort()


def check_sharing(browser):
    # Link scrapers need the initial HTML, without running the app or signing in.
    page = browser.new_page(java_script_enabled=False, service_workers="block")
    page.route("**/*", local_only)
    title = "Story Pros | Supporting Language Through Stories"
    description = (
        "Help your child learn new words, understand stories and practise retelling through "
        "interactive activities. Designed for ages 5–12, with DLD in mind."
    )
    image = "https://storypros.lovable.app/story-pros-dan-daria-ipad.jpg"
    for path in ["/", "/landingpage"]:
        assert page.goto(BASE + path, wait_until="domcontentloaded").ok
        assert page.locator("head title").count() == 1 and page.title() == title
        for key, value in {
            "description": description,
            "og:title": title,
            "og:description": description,
            "og:image": image,
            "og:image:width": "1200",
            "og:image:height": "630",
            "twitter:card": "summary_large_image",
            "twitter:title": title,
            "twitter:description": description,
            "twitter:image": image,
        }.items():
            attr = "property" if key.startswith("og:") else "name"
            tag = page.locator(f'head meta[{attr}="{key}"]')
            assert tag.count() == 1 and tag.get_attribute("content") == value, (path, key)
        assert page.locator('link[rel="icon"][href="/favicon.ico"]').count() == 1
        assert page.locator('link[rel="apple-touch-icon"]').get_attribute("href") == "/story-pros-icon.png"
    for path, kind in [(urlsplit(image).path, "image/jpeg"), ("/story-pros-icon.png", "image/png"),
                       ("/favicon.ico", "image/")]:
        asset = page.request.get(BASE + path, max_redirects=0)
        assert asset.ok and asset.headers["content-type"].startswith(kind), path
    page.close()
    print("Passed both link previews without JavaScript")


def check_content_layout(page):
    # The page clips decorative artwork. Check actual text and controls, since the
    # document's scrollWidth alone won't detect content cut off by that clipping.
    issues = page.locator(
        ":is(main section, footer) :is(h2,h3,p,li,figcaption,a,summary,button)"
    ).evaluate_all("""nodes => {
        const issues = [];
        for (const node of nodes) {
            const {left, right, width, height} = node.getBoundingClientRect();
            if (!width || !height) continue;
            const label = node.getAttribute('aria-label') || node.innerText.slice(0, 48);
            if (left < -1 || right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 2)
                issues.push(['horizontal overflow', label]);
            if (node.matches('a,summary,button') && Math.min(width, height) < 43.5)
                issues.push(['small target', label, width, height]);
        }
        return issues;
    }""")
    assert not issues, (page.viewport_size, issues)


def check_hero_layout(page):
    # Exercise the transitions between phone, landscape, tablet and desktop layouts.
    original = page.viewport_size
    hero = page.locator("section[aria-labelledby='landing-heading']")
    hero.locator("img").evaluate("image => image.decode()")
    page.evaluate("document.fonts.ready")
    for width, height in [(320, 568), (390, 844), (667, 375), (844, 390), (768, 1024),
                          (1024, 768), (1366, 768)]:
        page.set_viewport_size({"width": width, "height": height})
        heading = hero.locator("h1")
        title = heading.bounding_box()
        image = hero.locator("img").bounding_box()
        gap = max(image["x"] - title["x"] - title["width"], image["y"] - title["y"] - title["height"])
        assert gap >= 16, (width, "art too close to the heading", gap)
        assert heading.evaluate("""el => {
            const style = getComputedStyle(el);
            return parseFloat(style.lineHeight) >= 1.2 * parseFloat(style.fontSize);
        }"""), (width, "tight headline")
        for action in hero.get_by_role("link").all():
            box = action.bounding_box()
            assert box["height"] >= 44 and 0 <= box["x"] <= width - box["width"], (width, box)
        expect(hero.locator('a[href="/signup"]')).to_be_in_viewport(ratio=1)
        check_content_layout(page)
    page.set_viewport_size(original)


def check_page(browser, path, width):
    page = browser.new_page(
        viewport={"width": width, "height": 850}, has_touch=width < 768, service_workers="block"
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", local_only)
    page.set_default_timeout(15_000)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def link(name):
        return page.get_by_role("link", name=name, exact=True)

    def visit():
        page.goto(BASE + path, wait_until="domcontentloaded", timeout=60_000)
        expect(page.locator("#landing-heading")).to_be_visible()
        # The local shortcut mounts after hydration. Wait before following a client-side link.
        expect(button("Admin shortcuts")).to_be_attached()

    visit()
    admin = button("Admin shortcuts")
    expect(button("Open main dashboard")).to_be_hidden()
    admin.click()
    for label in ["Open main dashboard", "Stories", "Kids Home"]:
        expect(button(label)).to_be_visible()
    page.keyboard.press("Escape")
    expect(button("Open main dashboard")).to_be_hidden()
    expect(page.locator("main section")).to_have_count(11)
    expect(page.locator("#landing-heading")).to_have_text(
        "Supporting language skills through interactive stories"
    )
    expect(page.locator("main section").first).to_contain_text(
        "Includes Dan and the Paper Cut and all its activities. No card needed."
    )
    expect(page.locator("main section").first).to_contain_text("For kids ages 5–12")
    if width >= 768:
        check_hero_layout(page)
    expect(page.get_by_text("No diagnosis needed", exact=True)).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert page.evaluate("""Array.from(document.querySelectorAll('main a[href^="#"], footer a[href^="#"]'))
        .every(a => document.getElementById(a.hash.slice(1)))""")

    menu = page.get_by_role("navigation", name="Main menu")
    if width < 768:
        trigger = page.locator("header summary")
        trigger.tap()
        expect(menu).to_be_visible()
        page.keyboard.press("Escape")
        expect(menu).to_have_count(0)
        trigger.tap()
    menu.get_by_text("Community", exact=True).click()
    expect(page.locator("#community-heading")).to_be_in_viewport()

    # Both routes should keep the approved purple canvas regardless of device theme.
    purple = "rgb(33, 25, 55)"
    for theme in ("light", "dark"):
        page.emulate_media(color_scheme=theme)
        expect(page.locator("body")).to_have_css("background-color", purple)
        expect(page.locator("#top")).to_have_css("background-color", purple)
        expect(page.locator("main > div").first).to_have_css("background-color", purple)
        expect(page.locator("#landing-heading")).to_have_css("color", "rgb(253, 250, 255)")
        expect(page.locator("#how-it-works")).to_have_css("background-color", "rgb(255, 255, 255)")
        expect(page.locator("#peek-heading")).to_have_css("color", "rgb(48, 28, 77)")
        expect(page.locator("#how-it-works > svg")).to_have_css("color", purple)
        expect(page.locator("#faq")).to_have_css("background-color", "rgb(46, 36, 73)")

    link("Explore Membership").click()
    expect(page.locator("#membership-heading")).to_be_in_viewport()
    plans = page.locator("#membership article")
    expect(plans).to_have_count(2)
    free = plans.filter(has=page.get_by_role("heading", name="Free play", exact=True))
    paid = plans.filter(has=page.get_by_role("heading", name="Full membership", exact=True))
    expect(free.get_by_role("link")).to_have_count(2)
    expect(free.get_by_role("link", name="Start the Free Story")).to_have_attribute("href", "/signup")
    expect(free.get_by_role("link", name="Try the Playground")).to_have_attribute("href", "/playground")
    expect(paid.get_by_role("link")).to_have_accessible_name("Join the Waitlist")
    expect(link("Join the Waitlist")).to_have_attribute("href", "https://www.empowereddld.com/storypros")
    expect(link("Privacy Policy")).to_have_attribute("href", "/privacy")
    expect(link("Terms of Service")).to_have_attribute("href", "/terms")
    expect(page.locator('#faq details').first.locator('p')).to_be_visible()
    circle = page.locator("#faq details").filter(has_text="Who leads Community Circle?")
    circle.locator("summary").click()
    expect(circle.locator("p")).to_contain_text("Camesha and Jinean")
    expect(circle.locator("p")).to_contain_text("Speaking is always optional")
    check_content_layout(page)
    circle.locator("summary").click()
    expect(circle.locator("p")).to_be_hidden()

    link("Back to the top").click()
    film = page.locator("#in-action video")
    expect(film).to_have_attribute("preload", "none")
    assert film.evaluate("v => v.paused && v.playsInline && v.readyState === 0")
    if width < 768:
        trigger.tap()
    menu.get_by_text("How it works", exact=True).click()
    expect(page.locator("#peek-heading")).to_be_in_viewport()
    preview = page.locator("#how-it-works")
    for label in ("Explore three scenes", "Read & Understand", "Retell with Support", "Connect to Real Life"):
        expect(preview.get_by_text(label)).to_have_count(0)
    expect(preview.locator("button[aria-expanded]")).to_have_count(0)
    assert film.evaluate("v => v.paused && v.readyState === 0")
    play = button("Play Dan and the Paper Cut (50 seconds)")

    def check_playback(control, after=0):
        if width < 768:
            control.tap()
        else:
            control.press("Enter")
        expect(film).to_be_in_viewport(ratio=1)
        expect(film).to_be_focused()
        expect(play).to_be_hidden()
        page.wait_for_function("""after => {
            const v = document.querySelector('#in-action video');
            return v && v.controls && !v.paused && v.currentTime > after && v.videoWidth > 0;
        }""", arg=after)
        assert film.evaluate("v => Math.round(v.duration) === 50")
        film.evaluate("v => v.pause()")
        assert film.evaluate("v => v.paused")

    check_playback(play)
    visit()
    watch = link("Watch the 50-second preview")
    expect(watch).to_have_attribute("href", "#how-it-works")
    expect(play).to_be_visible()
    check_playback(watch)
    film.evaluate("v => v.currentTime = 20")
    check_playback(watch, after=20)

    equation = page.locator("#why-stories figure")
    expect(equation.locator("figcaption")).to_have_text("Think of it like a math formula")
    expect(equation.locator("li")).to_have_text(["Character", "Place", "Problem", "Feeling", "Action", "Result"])
    expect(equation.locator("p")).to_have_text("A Complete Story")
    skills = page.locator("#what-they-learn")
    expect(skills.locator("button")).to_have_count(0)
    expect(skills.locator("#skills-list h3")).to_have_text([
        "Vocabulary", "Comprehension", "Sentence building", "Storytelling", "Sound awareness", "Self-monitoring",
    ])
    expect(skills.locator("#skills-list li p")).to_have_count(6)
    expect(skills.get_by_role("link")).to_have_accessible_name("Create a free parent account")
    check_content_layout(page)
    if width >= 768:
        original = page.viewport_size
        larger = page.add_style_tag(content="html { font-size: 150% }")
        for size in (320, 390, 768, 844, 1024, 1366):
            page.set_viewport_size({**original, "width": size})
            check_content_layout(page)
        larger.evaluate("node => node.remove()")
        page.set_viewport_size(original)
    expect(link("Create a free parent account")).to_have_count(3)
    for action in link("Create a free parent account").all() + [link("Start the Free Story")]:
        expect(action).to_have_attribute("href", "/signup")

    link("Log in").click()
    expect(page).to_have_url(BASE + "/login")
    expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
    expect(page.locator("#login-email")).to_be_visible()
    expect(button("Open main dashboard")).to_be_visible()
    expect(page.locator("body")).not_to_have_css("background-color", purple)
    visit()
    link("Create a free parent account").first.click()
    expect(page).to_have_url(BASE + "/signup")
    expect(page.get_by_role("heading", name="Create your free parent account")).to_be_visible()
    guide = page.get_by_text("Use your own name and email.")
    expect(guide).to_be_visible()
    assert guide.inner_text().splitlines() == [
        "Use your own name and email.",
        "You’ll add your child’s details later.",
    ]
    expect(page.get_by_text("Dan and the Paper Cut", exact=True)).to_be_visible()
    expect(page.get_by_text("Try all the activities for free.", exact=True)).to_be_visible()
    google = button("Continue with Google")
    expect(google).to_be_in_viewport()
    name = page.get_by_label("Your name", exact=True)
    email = page.get_by_label("Your email", exact=True)
    password = page.get_by_label("Create a password", exact=True)
    expect(name).to_be_visible()
    expect(page.get_by_text("At least 6 characters", exact=True)).to_be_visible()
    expect(password).to_have_attribute("aria-describedby", "signup-password-hint")
    expect(button("Create free account")).to_be_disabled()
    expect(link("Terms")).to_have_attribute("href", "/terms")
    expect(link("Privacy Policy")).to_have_attribute("href", "/privacy")
    google.focus()
    page.keyboard.press("Tab")
    expect(name).to_be_focused()
    name.fill("Example")
    email.fill("parent@example.test")
    password.fill("short")
    expect(page.locator("form label")).to_have_text(["Your name", "Your email", "Create a password"])
    button("Show password").click()
    expect(password).to_have_attribute("type", "text")
    button("Hide password").click()
    expect(password).to_have_attribute("type", "password")
    expect(button("Create free account")).to_be_enabled()
    button("Already have an account? Log in").click()
    expect(page).to_have_url(BASE + "/login")
    visit()
    link("Try the Playground").click()
    expect(page).to_have_url(BASE + "/playground")
    expect(page.get_by_role("heading", name="Playground", exact=True)).to_be_visible()
    assert not errors, errors
    page.close()
    print(f"Passed {path} at {width}px")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        check_sharing(browser)
        check_page(browser, "/", 1366)
        check_page(browser, "/landingpage", 390)
        browser.close()
