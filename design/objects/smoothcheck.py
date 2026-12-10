import os
from playwright.sync_api import sync_playwright
JS = """async i=>{const L=document.querySelectorAll('.vb-line')[i],a=[...L.querySelectorAll('.vb-in')];let max=0,n=0,prev=null;const t0=performance.now();let last=t0;return await new Promise(r=>{const f=t=>{const now=a.map(e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.height]});if(prev&&t-last<25)now.forEach((p,k)=>{max=Math.max(max,Math.abs(p[0]-prev[k][0])/(t-last)*16.7,Math.abs(p[1]-prev[k][1])/(t-last)*16.7)});prev=now;last=t;n++;t-t0>5000?r([Math.round(max*10)/10,n]):requestAnimationFrame(f)};requestAnimationFrame(f)})}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe")); er = []
    g = b.new_page(viewport={"width": 1440, "height": 900}); g.on("pageerror", lambda e: er.append(str(e)[:200])); g.goto("http://127.0.0.1:3007/portfolio/"); g.wait_for_timeout(2500)
    for w in range(5):
        g.evaluate("i=>document.querySelectorAll('.vb')[i].scrollIntoView({block:'center',behavior:'instant'})", w); g.wait_for_timeout(100)
        print(w, "largest step px per frame", g.evaluate(JS, w)); r = g.locator(".vb-line").nth(w).bounding_box(); g.mouse.move(r["x"] + 300, r["y"] + 80); print("   with mouse", g.evaluate(JS, w)); print("   text", g.locator(".vb-line").nth(w).inner_text().replace("\\n", "")); g.mouse.move(5, 5)
    print(er); b.close()
