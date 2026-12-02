"""Weight and work of the homepage: bytes by type, biggest files, draw calls, CPU per second, frames on a slow CPU."""
import os, sys, collections
from playwright.sync_api import sync_playwright
EXE = os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe")
COUNT = "(()=>{window.__d=0;for(const P of [WebGL2RenderingContext.prototype])for(const k of ['drawElements','drawArrays','drawElementsInstanced']){const o=P[k];P[k]=function(...a){window.__d++;window.__t=(window.__t||0)+(a[k=='drawArrays'?2:1]/3);return o.apply(this,a)}}})()"
def run(p, w, h, slow, u=""):
    b = p.chromium.launch(executable_path=EXE, args=["--ignore-gpu-blocklist"]); c = b.new_context(viewport={"width": w, "height": h}, color_scheme="light", device_scale_factor=1.5); g = c.new_page(); g.add_init_script(COUNT)
    got = []; s = c.new_cdp_session(g); s.send("Network.enable"); s.send("Performance.enable"); url = {}
    s.on("Network.responseReceived", lambda e: url.__setitem__(e["requestId"], (e["response"]["url"], e["type"])))
    s.on("Network.loadingFinished", lambda e: got.append((e["encodedDataLength"], *url.get(e["requestId"], ("?", "?")))))
    g.goto("http://127.0.0.1:3007/portfolio/" + u, wait_until="load"); g.wait_for_timeout(9000)
    t = collections.Counter()
    for n, uu, k in got: t[k] += n
    print(w, u, "total KB", round(sum(t.values()) / 1024), {k: round(v / 1024) for k, v in t.items()})
    for n, uu, k in sorted(got, reverse=True)[:9]: print("   ", round(n / 1024), uu.split("/portfolio/")[-1][-70:])
    if slow: s.send("Emulation.setCPUThrottlingRate", {"rate": slow})
    m = lambda: {x["name"]: x["value"] for x in s.send("Performance.getMetrics")["metrics"]}
    def rest(tag):
        a = m(); d = g.evaluate("[window.__d,window.__t||0]"); g.wait_for_timeout(4000); z = m(); e = g.evaluate("[window.__d,window.__t||0]")
        print("   ", tag, "draws/s", round((e[0] - d[0]) / 4), "busy % of slow cpu", round((z["TaskDuration"] - a["TaskDuration"]) / 4 * 100), "script %", round((z["ScriptDuration"] - a["ScriptDuration"]) / 4 * 100))
    rest("at rest"); g.evaluate("scrollTo(0, innerHeight*2.2)"); g.wait_for_timeout(1500); rest("scrolled past"); b.close()
with sync_playwright() as p: run(p, 1440, 900, 4); run(p, 390, 844, 4); run(p, 1440, 900, 0, "projects/20/")
