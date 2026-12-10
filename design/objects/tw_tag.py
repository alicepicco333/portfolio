import os, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe"))
    g = b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2); g.goto("https://teigetje-en-woelrat.netlify.app/"); g.wait_for_timeout(5000)
    g.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,150))}scrollTo(0,1e6)}"); g.wait_for_timeout(2500); g.screenshot(path=".next/twf.png")
    g.mouse.wheel(0, -700); g.wait_for_timeout(1500); g.screenshot(path=".next/twf2.png")
    print(g.evaluate("[...document.querySelectorAll('[class*=tag i],[class*=label i],[class*=swing i],[class*=care i]')].filter(e=>e.getBoundingClientRect().width>60&&e.getBoundingClientRect().height>80).map(e=>e.className.toString().slice(0,60)+' | '+e.innerText.slice(0,160)+' | '+e.outerHTML.slice(0,700)).slice(-4)"))
    print(g.evaluate("(()=>{const f=document.querySelector('footer');const p=f&&f.previousElementSibling;return [f&&f.outerHTML.slice(0,900),p&&p.outerHTML.slice(0,3000)]})()")); b.close()
from PIL import Image
o = Image.new("RGB", (1440, 900)); o.paste(Image.open(".next/twf2.png").convert("RGB").resize((720, 450)), (0, 0)); o.paste(Image.open(".next/twf.png").convert("RGB").resize((720, 450)), (720, 0)); o = o.crop((0, 0, 1440, 450)); o.save(".next/twf3.png")
