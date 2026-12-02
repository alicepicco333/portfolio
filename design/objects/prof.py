import os, collections, sys
from playwright.sync_api import sync_playwright
def top(s, g, tag):
    s.send("Profiler.start"); g.wait_for_timeout(4000); p = s.send("Profiler.stop")["profile"]; t = collections.Counter(); n = {x["id"]: x for x in p["nodes"]}
    for i, d in zip(p["samples"], p["timeDeltas"]): c = n[i]["callFrame"]; t[(c["functionName"] or "anon", c["url"].split("/")[-1][:22], c["lineNumber"], c["columnNumber"])] += d
    print(tag, [(k[0], k[1], k[3], round(v / 4000)) for k, v in t.most_common(9)])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    for (w, h) in ((1440, 900), (390, 844)):
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1.5); g = c.new_page(); s = c.new_cdp_session(g); s.send("Profiler.enable"); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(9000)
        top(s, g, f"{w} rest (ms per s)")
        print("   anims", g.evaluate("document.getAnimations().map(a=>(a.animationName||a.transitionProperty)+' '+a.playState).slice(0,8)"), "raf/s", g.evaluate("new Promise(r=>{let n=0;const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return o(f)};setTimeout(()=>{window.requestAnimationFrame=o;r(n)},1000)})"))
        g.evaluate("scrollTo(0,innerHeight*2.2)"); g.wait_for_timeout(1500); top(s, g, f"{w} scrolled"); c.close()
    print(g if 0 else ""); b.close()
