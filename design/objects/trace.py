import os, json, collections
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"), args=["--ignore-gpu-blocklist"])
    for tag, y in (("scene", 0), ("words", 2.2)):
        g = b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(8000); g.evaluate(f"scrollTo(0,innerHeight*{y})"); g.wait_for_timeout(2500)
        b.start_tracing(page=g, categories=["devtools.timeline", "cc", "gpu", "viz", "disabled-by-default-devtools.timeline"]); g.wait_for_timeout(3000); t = json.loads(b.stop_tracing()); ev = t["traceEvents"]
        names = {(e["pid"], e["tid"]): e["args"]["name"] for e in ev if e.get("name") == "thread_name"}; c = collections.Counter(); n = collections.Counter()
        for e in ev:
            if e.get("ph") == "X" and e.get("dur"): k = (names.get((e["pid"], e["tid"]), "?")[:16], e["name"]); c[k] += e["dur"] / 3000; n[k] += 1
        print(tag, "ms per second:"); [print("   ", k, round(v), "x", n[k] // 3) for k, v in c.most_common(22)]; g.close()
    b.close()
