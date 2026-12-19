// Films loop.html frame by frame. node design/unobravo/film.js [sheet]   (sheet: a few stills instead of the clip)
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright"); const fs = require("fs"), path = require("path"), { execFileSync: run } = require("child_process");
const D = __dirname, R = path.join(D, "../.."), W = path.join(R, ".tmp-perf/unobravo/loop"), FPS = 30;
(async () => {
  fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W + "/frames", { recursive: true }); fs.mkdirSync(W + "/out"); fs.mkdirSync(W + "/breathe"); fs.cpSync(D + "/screens", W + "/screens", { recursive: true });
  run("ffmpeg", ["-v", "error", "-i", D + "/breathe-source.mp4", "-vf", "scale=786:-2:flags=lanczos+accurate_rnd:in_color_matrix=bt709:in_range=tv,format=rgb24", W + "/frames/%03d.png"]);
  const n = fs.readdirSync(W + "/frames").length;
  const f = (x) => fs.readFileSync(R + "/public/fonts/" + x).toString("base64");
  fs.writeFileSync(W + "/loop.html", fs.readFileSync(D + "/loop.html", "utf8").replace("/*FONTS*/", `@font-face{font-family:"DM Sans";font-weight:400 500;src:url(data:font/woff2;base64,${f("unobravo-dm-sans-latin.woff2")})}`));
  const b = await chromium.launch({ executablePath: "C:/Users/awlic/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe" });
  const p = await b.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 }); const er = []; p.on("pageerror", (e) => er.push(e.message));
  await p.goto("file:///" + W.replace(/\\/g, "/") + "/loop.html"); await p.evaluate((x) => { window.LAST = x; return document.fonts.ready; }, n - 1); await p.waitForTimeout(400);
  const end = await p.evaluate(() => window.END); const shot = async (t, file) => { await p.evaluate((v) => window.at(v), t); await p.screenshot({ path: file, type: "jpeg", quality: 96 }); };
  if (process.argv[2]) { const ts = process.argv[2] === "sheet" ? Array.from({ length: 40 }, (_, i) => 5.3 + (i * (end - 5.3)) / 39) : process.argv[2].split(",").map(Number); let i = 0; for (const t of ts) await shot(t, `${W}/out/${String(i++).padStart(3, "0")}.jpg`); console.log(ts.map((t) => t.toFixed(2)).join(" ")); }
  else { const N = Math.round(end * FPS); for (let i = 0; i < N; i++) await shot(i / FPS, `${W}/out/${String(i).padStart(4, "0")}.jpg`); console.log(N, "frames"); for (let i = 0; i < n; i++) { await p.evaluate((v) => window.breathe(v), i / FPS); await p.screenshot({ path: `${W}/breathe/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 96 }); } }
  console.log(er.length ? er : "no errors"); await b.close();
})();
