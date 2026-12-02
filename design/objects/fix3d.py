def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:80]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
load("components/Scene3D/Props.js")
rep('position={[0, 0.55, -0.38]} rotation={[0.28, 0, 0]}', 'position={[0, 0.52, -0.62]} rotation={[0.38, 0, 0]}'); save()
load("components/Scene3D/index.js")
rep('id: "22", p: [-2.35, -2.5], r: 0.16', 'id: "22", p: [-2.75, -2.5], r: 0.16')
rep('id: "lamp", p: [-5.75, -2.6], r: 0.2, foot: [0, 0.65]', 'id: "lamp", p: [-5.45, -2.4], r: 0.2, foot: [0, 0], up: 4.1')
rep('id: "18", p: [2.75, 1.45]', 'id: "18", p: [3.1, 1.55]'); rep('id: "17", p: [1.3, -0.75]', 'id: "17", p: [1.25, -0.6]')
rep("An Amsterdam fashion label since 1972. I made their website.", "I designed and built this Amsterdam label's website.")
rep("5,000 memes, sorted like a library would.", "5,000 memes, and how each one changes."); save()
load("design/objects/check3d.py")
i = s.index("    L = lambda"); j = s.index("    g = page(1440, 900, color_scheme")
s = s[:i] + '''    L = lambda n: g.locator(".sc-labels a", has_text=n).bounding_box()
    print("light start", g.locator(".sc-light").inner_text(), g.locator(".sc-light input").input_value())
    g.locator(".sc-light input").fill("0"); g.wait_for_timeout(1800); g.screenshot(path=".next/s1.png")
    for i, (n, dy) in enumerate((("Thesis", 130), ("Luki", -90), ("Teigetje", -90))):
        r = L(n); g.mouse.move(r["x"] + r["width"] / 2, r["y"] + dy); g.wait_for_timeout(1500); print("hover", n, g.locator(".sc-labels .is-on").all_inner_texts()); g.screenshot(path=f".next/h{i}.png")
    g.mouse.move(400, 830); g.wait_for_timeout(700)
    r = L("Glove"); x, y = r["x"] + r["width"] / 2, r["y"] - 170
    g.mouse.move(x, y); g.wait_for_timeout(600); g.mouse.down(); g.mouse.move(x + 90, y + 30, steps=8); g.mouse.up(); g.wait_for_timeout(1500); n = L("Glove"); print("drag", round(n["x"] - r["x"]), g.url)
    g.locator(".sc-reset").click(); g.wait_for_timeout(1200)
    g.locator(".sc-labels button").click(); g.mouse.move(800, 600); g.wait_for_timeout(2500); print("lamp click night", g.locator(".sc-light input").input_value(), g.locator(".sc-stage").get_attribute("data-dark")); g.screenshot(path=".next/s4.png")
    g.locator(".sc-light input").fill("0.5"); g.wait_for_timeout(1500); g.screenshot(path=".next/s5.png"); g.locator(".sc-light input").fill("0")
    for _ in range(6): g.locator(".sc-turn button").nth(1).click()
    g.wait_for_timeout(1800); g.screenshot(path=".next/s6.png"); g.locator(".sc-reset").click(); g.wait_for_timeout(1000)
    g.locator(".sc-labels a", has_text="Meme").focus(); g.keyboard.press("Enter"); g.wait_for_timeout(5000); print("open", g.url); g.close()
''' + s[j:]
save()
