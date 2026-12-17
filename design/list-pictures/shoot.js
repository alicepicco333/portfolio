// The pictures behind the homepage's list: the graphic part of each project (a photo, a map, a chart), taken from its
// live site at two to four times the size, with the words around it hidden. make.py crops them to the screen's shape.
//   node design/list-pictures/shoot.js <raw folder> [name ...]   then   py design/list-pictures/make.py <raw folder>
// Plain browser requests: no contact details, no logins, nothing sent.
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright");
const fs = require("fs");
const OUT = process.argv[2];
const only = process.argv.slice(3);
fs.mkdirSync(OUT, { recursive: true });
const GH = "https://alicepicco333." + "github.io/";
const HOME = process.env.HOME_URL || GH + "portfolio/"; // HOME_URL=http://127.0.0.1:3001/ for objects not deployed yet
const wait = (p, ms) => p.waitForTimeout(ms);
const part = async (p, sel, name, pad = 0) => {
  const el = p.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  await wait(p, 2500);
  const b = await el.boundingBox();
  await p.screenshot({ path: `${OUT}/${name}.png`, clip: { x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2 } });
};

const JOBS = {
  // The Stolen Archive: its thirty object photos as one wall, in the site's own lilac print
  0: { url: GH + "the-stolen-archive/collection.html", dpr: 2, run: async (p) => {
    await p.evaluate(async () => {
      const figs = [...document.querySelectorAll("figure.card__image")].slice(0, 24).map((f) => f.cloneNode(true));
      const wall = document.createElement("div");
      wall.id = "wall";
      wall.style.cssText = "position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr);background:#0e0e10";
      figs.forEach((f) => {
        f.style.cssText = "margin:0;width:100%;height:100%;min-height:0;overflow:hidden;position:relative;aspect-ratio:auto";
        f.querySelectorAll("img").forEach((i) => { i.loading = "eager"; i.style.width = "100%"; i.style.height = "100%"; i.style.objectFit = "cover"; });
        wall.append(f);
      });
      document.body.append(wall);
      await Promise.all([...wall.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
    });
    await wait(p, 1500);
    await p.screenshot({ path: `${OUT}/0.png` });
  } },
  // The Meme Ontology: the figures around its title; make.py joins them as a graph, like the homepage's object
  12: { url: "https://thememeontology.netlify.app/", dpr: 1, run: async (p) => {
    const src = await p.evaluate(() => [...document.querySelectorAll(".hero-char img, img.hero-char, .hero-char")].map((e) => e.currentSrc || e.querySelector?.("img")?.currentSrc).filter(Boolean));
    for (const u of new Set(src)) fs.writeFileSync(`${OUT}/12-${u.split("/").pop()}`, await (await p.request.get(u)).body());
  } },
  // Teigetje & Woelrat: the photograph on the label's home page
  11: { url: "https://teigetje-en-woelrat.netlify.app/", dpr: 2, run: async (p) => {
    const src = await p.evaluate(() => [...document.querySelectorAll("main img")].filter((i) => /hero/.test(i.currentSrc)).map((i) => i.currentSrc));
    for (const [i, u] of src.entries()) fs.writeFileSync(`${OUT}/11-${i}.jpg`, await (await p.request.get(u)).body());
  } },
  // Culture4All: loans per library as stacks on the map, in the site's dark theme
  15: { url: GH + "culture4all/", dpr: 3.2, run: async (p) => {
    await p.click("#theme-btn");
    await p.addStyleTag({ content: "#index-map svg text{visibility:hidden!important}" });
    await wait(p, 800);
    // the two named regions' labels: their boxes and the lines that lead to them
    await p.evaluate(() => { const v = document.querySelector("#index-map svg"); const box = v.getBoundingClientRect(); v.querySelectorAll("rect, line, path, polyline").forEach((e) => { const r = e.getBoundingClientRect(); const label = e.tagName === "rect" && r.width > 30 && r.height > 12 && r.width < box.width * 0.5; const lead = e.tagName !== "rect" && getComputedStyle(e).fill === "none" && (r.width > 30 || r.height > 30) && r.height < box.height * 0.6; if (label || lead || (e.tagName !== "rect" && r.height < 8 && r.width > 30) || (e.tagName !== "rect" && r.width < 8 && r.height > 30 && getComputedStyle(e).fill === "none") || e.tagName === "line" || e.tagName === "polyline") e.style.visibility = "hidden"; }); });
    await part(p, "#index-map svg", "15");
  } },
  // wipEU: one dot for every seat
  3: { url: GH + "wipEU/", dpr: 3, run: async (p) => {
    await p.addStyleTag({ content: "#hemicycle svg text{visibility:hidden!important}" });
    await part(p, "#hemicycle svg", "3", 10);
  } },
  // Digitalian Folktales: the map with the two regions the tales come from
  1: { url: GH + "digitalian-folktales/", dpr: 4, run: async (p) => {
    await p.addStyleTag({ content: "svg.map-svg text{visibility:hidden!important} svg.map-svg line, svg.map-svg [stroke-dasharray]{visibility:hidden!important}" });
    await p.evaluate(() => document.querySelectorAll("svg.map-svg *").forEach((e) => { if (e.children.length === 0 && getComputedStyle(e).strokeDasharray !== "none") e.style.visibility = "hidden"; }));
    await part(p, "svg.map-svg", "1");
  } },
  // Words of Gender: its matrix of concepts and authors, in the site's dark theme
  21: { url: GH + "DigitalTextInTheHumanities/concepts.html", dpr: 6, run: async (p) => {
    await p.evaluate(() => [...document.querySelectorAll("button")].find((b) => /dark/i.test(b.textContent + b.getAttribute("aria-label")))?.click());
    await p.addStyleTag({ content: "#mwrap{max-height:none!important;overflow:visible!important}" });
    await wait(p, 800);
    const b = await p.evaluate(() => {
      const rows = [...document.querySelectorAll("#matrix tbody tr")].filter((r) => r.querySelectorAll("td").length > 5).slice(1);
      rows[0].scrollIntoView({ block: "start" });
      const cells = [...rows[0].querySelectorAll("td")].filter((c) => c.getBoundingClientRect().width < 60);
      const f = cells[0].getBoundingClientRect(), l = cells[8].getBoundingClientRect();
      return { x: f.left, y: f.top, width: l.right - f.left };
    });
    await wait(p, 600);
    await p.screenshot({ path: `${OUT}/21.png`, clip: { ...b, height: b.width / 1.6 } });
  } },
  // Cognitive Bias Ontology: the matrix of what each ontology reuses
  2: { url: GH + "cognitive-bias-explorer/#/patterns", dpr: 3.4, run: async (p) => {
    // only the patterns a story uses; the grid faint
    await p.addStyleTag({ content: "table.matrix td.file .m, table.matrix td.doc .m{visibility:hidden!important} table.matrix td{border-color:#d2d2d2!important}" });
    const b = await p.evaluate(() => {
      const rows = [...document.querySelectorAll("table.matrix tbody tr")].filter((r) => r.querySelectorAll("td").length > 20);
      const big = rows.slice(3);
      big[0].scrollIntoView({ block: "start" });
      const t = big[0].getBoundingClientRect(), c = [...big[0].querySelectorAll("td")].at(-3).getBoundingClientRect(), e = big.at(-2).getBoundingClientRect();
      return { right: c.right, y: t.top, height: e.bottom - t.top };
    });
    await wait(p, 600);
    const width = b.height * 1.6;
    await p.screenshot({ path: `${OUT}/2.png`, clip: { x: b.right - width, y: b.y, width, height: b.height } });
  } },
};

// Glove, Visor, Rover: the wiring diagram, the project page's own 3D model (glove, laptop and rover with every wire, taken
// apart as the page first shows it), alone in a 1200 x 750 window at twice the pixels, on the dark theme's ground. The
// laptop's screen is left blank: its camera labels would read as text in the list behind the titles. Its canvas
// (1024 x 640, the only 2D canvas on the page) keeps only its dark fill.
JOBS[18] = { url: HOME + "projects/18", dpr: 2, size: [1200, 750], dark: true, settle: 1500, init: () => {
  const C = CanvasRenderingContext2D.prototype;
  const screen = (x) => x.canvas.width === 1024 && x.canvas.height === 640;
  const [fillText, strokeRect, fillRect] = [C.fillText, C.strokeRect, C.fillRect];
  C.fillText = function (...a) { if (!screen(this)) fillText.apply(this, a); };
  C.strokeRect = function (...a) { if (!screen(this)) strokeRect.apply(this, a); };
  C.fillRect = function (x, y, w, h) { if (!screen(this) || (w === 1024 && h === 640)) fillRect.call(this, x, y, w, h); };
}, run: async (p) => {
  await p.locator("#wiring-title").scrollIntoViewIfNeeded();
  const stage = p.locator('[aria-label^="3D model of the wiring"]');
  await stage.locator("canvas").waitFor({ timeout: 30000 });
  await p.addStyleTag({ content: 'header,.br-head{visibility:hidden!important}[aria-label^="3D model of the wiring"]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:99999!important;border:0!important;margin:0!important;background:#0e0e10!important}' });
  await wait(p, 4000);
  await p.screenshot({ path: `${OUT}/18.png` });
} };

// Things that exist only as objects on the homepage: each drawn alone, large (?only=<id>)
// The camera stands far back, so the scene is drawn zoomed in: k times larger, with the thing's centre (cx, cy, where it
// stands in a 2400 x 1500 window) moved to 'at'. Real pixels, not an enlarged picture.
const zoomed = (id, k, [cx, cy], at) => ({ url: HOME + "?only=" + id, dpr: 1, size: [2400, 1500], settle: 10000, init: ([k, cx, cy, ax, ay]) => {
  const G = WebGL2RenderingContext.prototype;
  const { viewport, bindFramebuffer, scissor } = G;
  let onScreen = true;
  G.bindFramebuffer = function (t, f) { if (t !== this.READ_FRAMEBUFFER) onScreen = !f; return bindFramebuffer.call(this, t, f); };
  G.viewport = function (x, y, w, h) {
    if (!onScreen) return viewport.call(this, x, y, w, h);
    const s = w / 2400;
    return viewport.call(this, ax * w - k * cx * s, h - ay * 1500 * s - k * (h - cy * s), w * k, h * k);
  };
  G.scissor = function (x, y, w, h) { return onScreen ? scissor.call(this, 0, 0, 16384, 16384) : scissor.call(this, x, y, w, h); };
}, arg: [k, cx, cy, ...at], run: async (p) => {
  await p.locator(".sc-light input").fill("0");
  await p.addStyleTag({ content: "html,body,.ob-page,.ob-work,.sc-stage{background:#0e0e10!important}header,.br-head,.sc-say,.sc-light,.sc-turn,.sc-labels{visibility:hidden!important}" });
  await wait(p, 3000);
  await p.screenshot({ path: `${OUT}/${id}.png` });
} });
JOBS[22] = zoomed("22", 4.2, [623, 612], [0.76, 0.47]);

(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Users/awlic/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe", args: ["--ignore-gpu-blocklist"] });
  for (const [id, j] of Object.entries(JOBS)) {
    if (only.length && !only.includes(id)) continue;
    const [w, h] = j.size || [1440, 900];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: j.dpr, reducedMotion: "reduce", colorScheme: j.dark ? "dark" : "light" });
    if (j.init) await ctx.addInitScript(j.init, j.arg);
    const p = await ctx.newPage();
    try {
      await p.goto(j.url, { waitUntil: "load", timeout: 90000 });
      await wait(p, j.settle || 3500);
      await j.run(p);
      console.log("shot", id);
    } catch (e) { console.log("FAILED", id, e.message.split("\n")[0]); }
    await ctx.close();
  }
  await browser.close();
})();
