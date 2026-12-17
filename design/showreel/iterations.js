// The site through its versions, oldest to newest, as one 4:5 reel (1080 x 1350, 30 pictures a second, H.264).
// Every version opens wide and pushes in slowly while the cursor goes to one thing and wakes it (a node, a pill, a label);
// hard cuts on a steady beat, and the cursor stays at the same place in the picture across each cut, so the page changes
// under it. The last shot ends where the first began, so the reel loops. With --final, the current site dissolves into
// the final one. No words are added.
//
// The versions are old builds from the gh-pages history (plus the 2023 static site and the 2024 template site built
// from the old `main`), each served locally from .tmp-iter/ (see .tmp-iter/serve.sh; the template runs with
// `npx next start -p 3025` in .tmp-iter/src-main). Nothing is fetched from the live site.
//
//   node design/showreel/iterations.js design/showreel/out [--stills 0.5,1.5] [--only 2023,main] [--final <url>] [--join]
//     [--refilm final]
// --join  only joins the pieces already filmed in .tmp-iter/seg (same list and --final as when they were filmed)
// --refilm final  films only those pieces again (e.g. the final, after the site changed) and joins them with the rest
//
// --final <url>  adds the last segment, THE FINAL PRODUCT: the restyled site (e.g. http://127.0.0.1:3005/), filmed
//                like the current table and dissolved in after it. Without it the reel ends on the current live site.
const path = require("path");
const fs = require("fs");
const { spawnSync } = require("child_process");
const { open, shoot, track } = require("./film.js");

const args = process.argv.slice(2);
const OUT = args[0];
const opt = (k) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : null);
const stills = opt("--stills") ? opt("--stills").split(",").map(Number) : null;
const only = opt("--only") ? opt("--only").split(",") : null;
const FINAL = opt("--final");
const JOIN = args.includes("--join");
const REFILM = opt("--refilm") ? opt("--refilm").split(",") : null;
const TMP = path.resolve(".tmp-iter/seg");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

// the 3D table is in (or 10 s have gone by, should a version come without one)
const scene = () => (!!document.querySelector("canvas") && !document.querySelector(".sc-hold")) || performance.now() > 10000;
// no email addresses in the pictures (old versions showed a personal one), and no second cursor
const tidy = `(() => {
  const mail = /\\S+@\\S+\\.\\S+/;
  for (const el of document.querySelectorAll("body *")) {
    if ([...el.childNodes].some((n) => n.nodeType === 3 && mail.test(n.textContent))) el.style.visibility = "hidden";
    if (el.tagName === "A" && /^mailto:/.test(el.getAttribute("href") || "") && mail.test(el.textContent)) el.style.visibility = "hidden";
  }
})()`;
// (nextjs-portal: the badge `next dev` puts on the page. sc-reset: "Put everything back", which shows up after the drag at
// the right edge, where the push-in cuts it)
const CSS = "nextjs-portal{display:none!important}*{cursor:none!important}.custom-cursor,[class*=cursor__],[class*=Cursor],#cursor{display:none!important}.sc-reset{opacity:0!important}";
// the centre of the first element whose own text is exactly `t` (optionally inside a box of the viewport)
const find = (p, t, box = [0, 0, 1440, 1800]) =>
  p.evaluate(([t, b]) => {
    for (const el of document.querySelectorAll("body *")) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
      if (own !== t) continue;
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      if (r.width && x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3]) return { x, y };
    }
    return null;
  }, [t, box]);

// oldest first. vp: the browser window; a, b: the camera at the start and at the end (cx, cy, w in page pixels);
// to: the text the cursor goes to (optionally only inside a box of the window)
const WIDE = { cx: 720, cy: 900, w: 1440 };
const VERSIONS = [
  { key: "2023", url: "http://127.0.0.1:3010/site/", secs: 2.2, vp: [800, 1000], a: { cx: 400, cy: 500, w: 800 }, b: { cx: 400, cy: 425, w: 680 }, to: ["animation"] },
  { key: "main", url: "http://127.0.0.1:3025/", secs: 2.2, a: WIDE, b: { cx: 720, cy: 720, w: 1150 }, to: ["Design", [700, 300, 1440, 800]] },
  { key: "8d2d417", url: "http://127.0.0.1:3016/react-portfolio-template/", secs: 2.2, a: WIDE, b: { cx: 720, cy: 790, w: 1260 }, to: ["DESIGN", [900, 100, 1440, 900]] },
  { key: "dec1195", url: "http://127.0.0.1:3018/react-portfolio-template/", secs: 2.0, a: WIDE, b: { cx: 680, cy: 860, w: 1300 }, to: ["Creative coding"] },
  { key: "f8eb077", url: "http://127.0.0.1:3019/react-portfolio-template/", secs: 2.0, a: WIDE, b: { cx: 680, cy: 830, w: 1300 }, to: ["Interaction design"] },
  { key: "0403dad", url: "http://127.0.0.1:3011/portfolio/", secs: 2.0, a: WIDE, b: { cx: 680, cy: 990, w: 1300 }, to: ["Live coding"] },
  { key: "f9fa720", url: "http://127.0.0.1:3020/portfolio/", secs: 3.4, a: WIDE, b: { cx: 720, cy: 880, w: 1330 }, to: ["Teigetje & Woelrat"], three: true, drag: true },
  // THE FINAL PRODUCT: the restyled site, added with --final <url>
  ...(FINAL ? [{ key: "final", url: FINAL, secs: 3.6, a: WIDE, b: { cx: 720, cy: 880, w: 1300 }, to: ["Teigetje & Woelrat"], three: true, fade: 0.6, drag: true }] : []),
];
const LIST = VERSIONS.filter((v) => !only || only.includes(v.key));

// the camera's window, kept inside the page
const fit = (c, [PW, PH]) => {
  const w = Math.min(c.w, PW, (PH * 1080) / 1350);
  const h = (w * 1350) / 1080;
  return { cx: Math.min(Math.max(c.cx, w / 2), PW - w / 2), cy: Math.min(Math.max(c.cy, h / 2), PH - h / 2), w };
};
const box = (c) => ({ x: c.cx - c.w / 2, y: c.cy - (c.w * 1350) / 1080 / 2, w: c.w, h: (c.w * 1350) / 1080 });
// from a place in the picture (0..1) to the page and back
const toPage = (f, c) => ((b) => ({ x: b.x + f.fx * b.w, y: b.y + f.fy * b.h }))(box(c));
const toPic = (q, c) => ((b) => ({ fx: (q.x - b.x) / b.w, fy: (q.y - b.y) / b.h }))(box(c));

(async () => {
  // the cursor stays at the same place in the picture across every cut; the reel ends where it began, so it loops
  const START = { fx: 0.6, fy: 0.8 };
  let at = START;
  const files = [];
  for (const [i, v] of LIST.entries()) {
    // --join: the pieces are already filmed, only put them together again; --refilm: only these are filmed again
    if (JOIN || (REFILM && !REFILM.includes(v.key))) {
      const secs = v.secs + (LIST[i + 1]?.fade || 0);
      files.push({ file: path.join(TMP, `${String(i).padStart(2, "0")}-${v.key}.mp4`), secs, fade: LIST[i + 1]?.fade || 0 });
      // where the cursor left the picture, for the next one (known without the page only after a drag, which ends on
      // the floor; otherwise it stays where it was)
      if (v.drag) at = toPic({ x: 700, y: 1440 }, fit(v.b, v.vp || [1440, 1800]));
      continue;
    }
    const vp = v.vp || [1440, 1800];
    const s = await open({ url: v.url, w: vp[0], h: vp[1], hour: "13:00", ready: v.three ? scene : null });
    await s.p.addStyleTag({ content: CSS });
    await s.p.evaluate(tidy);
    await s.p.waitForTimeout(v.three ? 5000 : 2500);
    const last = i === LIST.length - 1;
    // a dissolve needs the outgoing shot to run on under the incoming one
    const secs = v.secs + (LIST[i + 1]?.fade || 0);
    const A = fit(v.a, vp);
    const B = fit(v.b, vp);
    const cam = track([[0, A], [secs, B, "soft"]]);
    const target = (await find(s.p, v.to[0], v.to[1] || [0, 0, ...vp])) || toPage({ fx: 0.5, fy: 0.5 }, B);
    const land = Math.min(1.1, v.secs * 0.5);
    const keys = [[0, { ...toPage(at, A), o: 1 }], [land, { ...target, o: 1 }]];
    const down = [];
    let end = target;
    if (v.drag) {
      // over to the floor and turn the room a little by hand
      keys.push([land + 0.25, { ...target, o: 1 }], [land + 0.75, { x: 980, y: 1460, o: 1 }], [land + 1.55, { x: 700, y: 1440, o: 1 }, "soft"]);
      down.push([land + 0.8, land + 1.55]);
      end = { x: 700, y: 1440 };
    }
    if (last) {
      end = toPage(START, B);
      keys.push([secs - 0.05, { ...end, o: 1 }, "soft"]);
    }
    const file = path.join(TMP, `${String(i).padStart(2, "0")}-${v.key}${stills ? "" : ".mp4"}`);
    console.log(`${v.key}: ${secs.toFixed(1)} s, cursor to "${v.to[0]}" at ${Math.round(target.x)},${Math.round(target.y)}`);
    await shoot(s, { file, secs, stills, cam, cur: track(keys), down });
    await s.b.close();
    files.push({ file, secs, fade: LIST[i + 1]?.fade || 0 });
    at = toPic(end, B);
  }
  if (stills) return;
  // join: hard cuts, except where the next version dissolves in
  const inputs = files.flatMap((f) => ["-i", f.file]);
  // every piece on the same clock first: xfade refuses two inputs whose time bases differ (a concat's and a file's)
  let chain = files.map((_, k) => `[${k}:v]fps=30,setpts=PTS-STARTPTS,settb=AVTB[s${k}];`).join("");
  let cur = "[s0]";
  let len = files[0].secs;
  for (let k = 1; k < files.length; k++) {
    const prev = files[k - 1];
    const o = `[v${k}]`;
    if (prev.fade) {
      chain += `${cur}[s${k}]xfade=transition=fade:duration=${prev.fade}:offset=${(len - prev.fade).toFixed(3)}${o};`;
      len += files[k].secs - prev.fade;
    } else {
      chain += `${cur}[s${k}]concat=n=2:v=1:a=0,settb=AVTB${o};`;
      len += files[k].secs;
    }
    cur = o;
  }
  const out = path.join(OUT, "05-iterations.mp4");
  const a = ["-y", "-loglevel", "error", ...inputs, "-f", "lavfi", "-t", len.toFixed(3), "-i", "anullsrc=r=44100:cl=stereo", "-filter_complex", `${chain}${cur}format=yuv420p[v]`, "-map", "[v]", "-map", `${files.length}:a`, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "15", "-maxrate", "18M", "-bufsize", "24M", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-r", "30", "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", out];
  const r = spawnSync(process.env.FFMPEG || "ffmpeg", a, { stdio: "inherit" });
  console.log(r.status === 0 ? `written ${out}, ${len.toFixed(1)} s` : "ffmpeg failed");
})();
