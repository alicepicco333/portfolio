// The five clips for the Instagram carousel (1080 x 1350, 30 pictures a second, H.264), filmed on the built site.
//   npm run build:pages, serve out/ as /portfolio on 127.0.0.1:3002, then
//   node design/showreel/reels.js <out folder> [name ...] [--stills 0,1,2.5]
// No words are added to the pictures (Alice's choice): only what the site does.
const path = require("path");
const fs = require("fs");
const { open, shoot, settle, track, EASE, clamp } = require("./film.js");
const SITE = process.env.SITE || "http://127.0.0.1:3002/portfolio/";
const [OUT, ...rest] = process.argv.slice(2);
const si = rest.indexOf("--stills");
const stills = si >= 0 ? rest[si + 1].split(",").map(Number) : null;
const only = rest.filter((x, i) => si < 0 || (i !== si && i !== si + 1));
fs.mkdirSync(OUT, { recursive: true });
const file = (n) => path.join(OUT, stills ? n : `${n}.mp4`);
const scene = () => document.querySelector("canvas") && !document.querySelector(".sc-hold");
const quiet = (p, css) => p.addStyleTag({ content: css });
// the page's furniture at the edges, out of the way of the close-ups
const BARE = ".sc-say,.sc-light,.sc-turn,.sc-reset{opacity:0!important}";
const real = (ms) => (p) => p.evaluate((m) => new Promise((r) => window.__film.real.st(r, m)), ms);

const REELS = {
  // the things drop on the table, the name answers the cursor, the car is picked up, the room turns
  "01-table": async () => {
    const s = await open({ url: SITE, holdAt: scene.toString() });
    // (from out here: the page's own clock has stopped by then)
    while (!(await s.p.evaluate(scene))) await s.p.waitForTimeout(50);
    await quiet(s.p, BARE);
    await s.p.waitForTimeout(2500);
    await shoot(s, {
      file: file("01-table"),
      secs: 11,
      stills,
      cam: track([
        [0, { cx: 720, cy: 930, w: 1440 }],
        [1.9, { cx: 720, cy: 900, w: 1290 }, "soft"],
        [2.9, { cx: 400, cy: 720, w: 720 }],
        [4.5, { cx: 1040, cy: 720, w: 720 }, "soft"],
        [5.5, { cx: 960, cy: 1090, w: 680 }],
        [7.0, { cx: 900, cy: 1110, w: 700 }, "soft"],
        [8.1, { cx: 720, cy: 930, w: 1440 }],
        [11, { cx: 720, cy: 930, w: 1440 }, "line"],
      ]),
      cur: track([
        [0, { x: 160, y: 1500, o: 0 }],
        [1.7, { x: 160, y: 1400, o: 0 }],
        [2.6, { x: 90, y: 690, o: 1 }],
        [4.6, { x: 1370, y: 690, o: 1 }, "soft"],
        [5.35, { x: 1067, y: 1090, o: 1 }],
        [5.6, { x: 1067, y: 1090, o: 1 }],
        [6.3, { x: 800, y: 1230, o: 1 }],
        [6.6, { x: 800, y: 1230, o: 1 }],
        [7.9, { x: 720, y: 1500, o: 1 }],
        [8.1, { x: 720, y: 1500, o: 1 }],
        [9.2, { x: 600, y: 1490, o: 1 }],
        [10.6, { x: 720, y: 1500, o: 1 }],
        [11, { x: 720, y: 1500, o: 0 }, "line"],
      ]),
      down: [[5.45, 6.4], [8.0, 10.65]],
      on: [[0.95, real(3500)]],
    });
    return s;
  },

  // five switches that do not agree: pressed, they go over one by one and the day goes with them; and back
  "02-light": async () => {
    const s = await open({ url: SITE, ready: scene });
    await quiet(s.p, BARE + ".sc-labels{opacity:0!important}");
    await s.p.waitForTimeout(6000);
    const close = { cx: 343, cy: 792, w: 360 };
    const wide = { cx: 720, cy: 900, w: 1440 };
    await settle(s, 1, { x: close.cx - 180, y: close.cy - 225, w: 360, h: 450 });
    await shoot(s, {
      file: file("02-light"),
      secs: 10,
      stills,
      cam: track([
        [0, close],
        [1.7, { ...close, w: 350 }, "line"],
        [3.9, wide],
        [5.0, { cx: 500, cy: 1010, w: 760 }],
        [6.4, { cx: 960, cy: 1010, w: 760 }, "soft"],
        [7.7, { ...close, w: 350 }],
        [10, close, "line"],
      ]),
      cur: track([
        [0, { x: 390, y: 850, o: 1 }],
        [0.7, { x: 322, y: 796, o: 1 }],
        [2.4, { x: 330, y: 800, o: 1 }],
        [4.6, { x: 190, y: 1120, o: 1 }],
        [6.4, { x: 1270, y: 1120, o: 1 }, "soft"],
        [7.6, { x: 322, y: 796, o: 1 }],
        [8.9, { x: 322, y: 796, o: 1 }],
        [10, { x: 390, y: 850, o: 1 }],
      ]),
      down: [[1.15, 1.28], [8.05, 8.18]],
    });
    return s;
  },

  // down the list: every project shows itself behind its name
  "03-list": async () => {
    const s = await open({ url: SITE + "#list", w: 960, h: 1200, dpr: 2, ready: () => document.querySelectorAll(".ob-list tbody tr").length > 10 });
    await s.p.waitForTimeout(5000);
    const rows = await s.p.evaluate(() => [...document.querySelectorAll(".ob-list tbody tr")].map((r) => { const b = r.querySelector("a").getBoundingClientRect(); return { y: b.top + b.height / 2 + scrollY, x: Math.min(b.left + b.width * 0.72, 430) }; }));
    const START = 0.7;
    const EACH = 0.5;
    const END = START + rows.length * EACH;
    const max = await s.p.evaluate(() => document.querySelector(".ob-list").getBoundingClientRect().bottom + scrollY - innerHeight);
    const at = (t) => {
      const k = clamp((t - START) / EACH, 0, rows.length - 1e-6);
      const i = Math.floor(k);
      const a = rows[Math.max(0, i - 1)];
      const b = rows[i];
      const e = EASE.out(clamp((k - i) * 1.7)); // quick to the next name, then a moment on it
      return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
    };
    const scroll = (t) => clamp(at(t).y - 620, 0, Math.max(0, max)) * (t > END ? 1 - EASE.io(clamp((t - END - 0.15) / 1)) : 1);
    await shoot(s, {
      file: file("03-list"),
      secs: END + 1.3,
      stills,
      each: (p, t) => p.evaluate((y) => window.scrollTo(0, y), scroll(t)),
      cam: (t) => {
        const k = EASE.io(clamp((t - 0.5) / 1.4)) * (1 - EASE.io(clamp((t - END) / 1.1)));
        const w = 960 - 290 * k;
        return { w, cx: 480 - 145 * k, cy: 600 + 10 * k };
      },
      cur: (t) => {
        if (t < START) {
          const e = EASE.io(clamp(t / START));
          return { x: 640 + (rows[0].x - 640) * e, y: 90 + (rows[0].y - 90) * e, o: clamp(t / 0.3) };
        }
        const a = at(t);
        const y = a.y - scroll(Math.min(t, END));
        if (t <= END) return { x: a.x, y, o: 1 };
        const e = EASE.io(clamp((t - END) / 0.9));
        return { x: a.x + (640 - a.x) * e, y: y + (90 - y) * e, o: 1 - clamp((t - END - 0.8) / 0.4) };
      },
    });
    return s;
  },

  // listening, ordering, counting, shaping, playing: each word does what it says
  "04-words": async () => {
    const s = await open({ url: SITE, w: 1080, h: 1350, dpr: 2, ready: scene });
    await s.p.evaluate(() => document.querySelector(".vbs").scrollIntoView({ block: "start" }));
    await s.p.waitForTimeout(600);
    const words = await s.p.evaluate(() => [...document.querySelectorAll(".vb-line")].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY + b.height / 2, w: b.width, h: b.height }; }));
    const EACH = 2.15;
    const top = await s.p.evaluate(() => scrollY);
    const of = (i) => words[clamp(i, 0, 4)];
    const pos = (t) => {
      const k = t / EACH;
      const i = Math.min(4, Math.floor(k));
      const e = EASE.io(clamp((k - i) * EACH / 0.75));
      const a = of(i - 1);
      const b = of(i);
      return { i, k: k - i, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e };
    };
    const scroll = (t) => pos(t).y - 675;
    await s.p.evaluate((y) => window.scrollTo(0, y), scroll(0));
    await settle(s, 0.6);
    await shoot(s, {
      file: file("04-words"),
      secs: EACH * 5,
      stills,
      each: (p, t) => p.evaluate((y) => window.scrollTo(0, y), scroll(t)),
      cam: (t) => {
        const q = pos(t);
        const w = q.w * 1.22 + 24 * Math.sin((t / (EACH * 5)) * Math.PI * 2);
        return { w, cx: words[0].x + q.w / 2, cy: 675 };
      },
      cur: (t) => {
        const q = pos(t);
        const e = EASE.soft(clamp((q.k * EACH - 0.5) / (EACH - 0.75)));
        const back = q.i % 2 ? 1 - e : e;
        const b = of(q.i);
        return { x: b.x + b.w * (-0.02 + 1.04 * back), y: 675 + b.h * 0.1, o: 1 };
      },
    });
    return s;
  },
};

(async () => {
  for (const n of Object.keys(REELS)) {
    if (only.length && !only.some((o) => n.includes(o))) continue;
    console.log(n);
    const s = await REELS[n]();
    await s.b.close();
  }
})().catch((e) => {
  console.log("FAILED", e.stack);
  process.exit(1);
});
module.exports = {};
