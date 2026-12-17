// The clips for the Instagram carousel (1080 x 1350, 30 pictures a second, H.264), filmed on the built site:
// 01-table, 02-light, 03-list, 04-words, 06-project (05-iterations is iterations.js).
//   npm run build:pages, serve out/ as /portfolio (e.g. 127.0.0.1:3002; any static server: film.js answers the byte ranges
//   the clips need), then
//   SITE=http://127.0.0.1:3002/portfolio/ node design/showreel/reels.js <out folder> [name ...] [--stills 0,1,2.5]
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
    // the room leans with the pointer: the pointer at its first place, and the lean settled, so the loop closes
    await s.p.mouse.move(390, 850);
    await settle(s, 2, { x: close.cx - 180, y: close.cy - 225, w: 360, h: 450 });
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

  // down the list: every project shows itself behind its name. (1200 wide: at 960 and 1080 the Team column of the
  // restyled list runs into Status, "Solo and duoFinished")
  "03-list": async () => {
    const W = 1200;
    const H = 1500;
    const f = W / 960;
    const s = await open({ url: SITE + "#list", w: W, h: H, dpr: 2, ready: () => document.querySelectorAll(".ob-list tbody tr").length > 10 });
    await s.p.waitForTimeout(5000);
    // the close-up holds the years and the names, up to just before the text of the next column, and follows the
    // cursor down the list (at this size the whole list is on screen, so the page itself does not scroll)
    const near = await s.p.evaluate(() => Math.min(...[...document.querySelectorAll(".ob-list tr > :nth-child(3)")].map((c) => c.getBoundingClientRect().left + parseFloat(getComputedStyle(c).paddingLeft))) - 22);
    const rows = await s.p.evaluate((cap) => [...document.querySelectorAll(".ob-list tbody tr")].map((r) => { const b = r.querySelector("a").getBoundingClientRect(); return { y: b.top + b.height / 2 + scrollY, x: Math.min(b.left + b.width * 0.72, cap) }; }), near - 40);
    // the close-up stays under the bar with the name and the menu: a hovered row darkens the list, not that bar
    const top = await s.p.evaluate(() => document.querySelector("header")?.getBoundingClientRect().bottom || 0);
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
    const scroll = (t) => clamp(at(t).y - 620 * f, 0, Math.max(0, max)) * (t > END ? 1 - EASE.io(clamp((t - END - 0.15) / 1)) : 1);
    const home = { x: 640 * f, y: 90 * f };
    await shoot(s, {
      file: file("03-list"),
      secs: END + 1.3,
      stills,
      each: (p, t) => p.evaluate((y) => window.scrollTo(0, y), scroll(t)),
      cam: (t) => {
        const k = EASE.io(clamp((t - 0.5) / 1.4)) * (1 - EASE.io(clamp((t - END) / 1.1)));
        const w = W - (W - Math.min(W, near)) * k;
        const h = (w * 1350) / 1080;
        // a steady glide down the rows (the cursor steps from name to name; the camera does not)
        const g = clamp((t - START - 0.2) / EACH, 0, rows.length - 1);
        const i = Math.min(rows.length - 2, Math.floor(g));
        const y = rows[i].y + (rows[i + 1].y - rows[i].y) * (g - i) - scroll(Math.min(t, END));
        return { w, cx: w / 2, cy: H / 2 + (clamp(y, top + h / 2, H - h / 2) - H / 2) * k };
      },
      cur: (t) => {
        if (t < START) {
          const e = EASE.io(clamp(t / START));
          return { x: home.x + (rows[0].x - home.x) * e, y: home.y + (rows[0].y - home.y) * e, o: clamp(t / 0.3) };
        }
        const a = at(t);
        const y = a.y - scroll(Math.min(t, END));
        if (t <= END) return { x: a.x, y, o: 1 };
        const e = EASE.io(clamp((t - END) / 0.9));
        return { x: a.x + (home.x - a.x) * e, y: y + (home.y - y) * e, o: 1 - clamp((t - END - 0.8) / 0.4) };
      },
    });
    return s;
  },

  // listening, ordering, counting, shaping, playing: each word does what it says. A word acts once when the pointer
  // arrives on it: the cursor rests, the words come up under it one by one, and each starts as it reaches the cursor.
  // (A word also acts once when it comes into view. Here every word counts as in view from the start, so that act is
  // over before filming and the one on camera is the cursor's.)
  "04-words": async () => {
    const wide = `(() => {
      const IO = window.IntersectionObserver;
      window.IntersectionObserver = class extends IO {
        constructor(cb, o) { super(cb, o); this.__a = [cb, o || {}]; }
        observe(el) {
          if (!el.classList || !el.classList.contains("vb-line")) return super.observe(el);
          this.__w = this.__w || new IO(this.__a[0], { ...this.__a[1], rootMargin: "40000px 0px 40000px 0px" });
          return this.__w.observe(el);
        }
        disconnect() { if (this.__w) this.__w.disconnect(); return super.disconnect(); }
      };
    })()`;
    const s = await open({ url: SITE, w: 1080, h: 1350, dpr: 2, ready: scene, init: [wide] });
    await s.p.evaluate(() => document.querySelector(".vbs").scrollIntoView({ block: "start" }));
    await s.p.waitForTimeout(600);
    const words = await s.p.evaluate(() => [...document.querySelectorAll(".vb-line")].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY + b.height / 2, w: b.width, h: b.height }; }));
    // how long the camera stays with each word: its act (3.6, 4.5, 2.4, 3.6, 3.4 s) mostly, and all of the last one
    const SLOT = [2.6, 4.2, 2.5, 2.6, 3.9];
    const AT = SLOT.map((_, i) => SLOT.slice(0, i).reduce((a, b) => a + b, 0));
    const END = AT[4] + SLOT[4];
    const MOVE = 0.9;
    const CY = 675;
    const of = (i) => words[clamp(i, 0, 4)];
    const pos = (t) => {
      let i = AT.findIndex((a, k) => t < a + SLOT[k]);
      if (i < 0) i = 4;
      const into = t - AT[i];
      const e = i === 0 ? 1 : EASE.soft(clamp(into / MOVE));
      const a = of(i - 1);
      const b = of(i);
      return { i, into, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e };
    };
    const scroll = (t) => pos(t).y - CY;
    await s.p.evaluate((y) => window.scrollTo(0, y), scroll(0));
    // the acts that started when the page opened play out
    await settle(s, 5.5);
    // the cursor rests a little below the middle of the line, inside every word, and drifts slowly along it, so the
    // letters near it answer it (they follow the pointer)
    const cx = (t) => {
      const q = pos(t);
      return words[0].x + q.w * (0.5 + 0.2 * Math.sin((t / END) * Math.PI * 3.2 - 0.9));
    };
    const cyOn = CY + words[0].h * 0.16;
    await shoot(s, {
      file: file("04-words"),
      secs: END,
      stills,
      each: (p, t) => p.evaluate((y) => window.scrollTo(0, y), scroll(t)),
      cam: (t) => {
        const q = pos(t);
        const w = q.w * 1.2 + 14 * Math.sin((t / END) * Math.PI * 2);
        // the page's own margin on the left; the counter of "counting" needs the room on the right
        return { w, cx: w / 2, cy: CY };
      },
      // in from the right at the start (from below it would cross the next word and wake it too early)
      cur: (t) => {
        const e = EASE.out(clamp(t / 0.8));
        return { x: 640 + (cx(t) - 640) * e, y: cyOn, o: clamp(t / 0.3) };
      },
    });
    return s;
  },
};

// From the table into one project: the cursor goes to the RijksHunt phone (it turns, its screens swipe on, the label
// opens), a click, the room flies into the phone, and the project page arrives with the same screens; the camera goes
// down through its opening to the first pictures and the facts, and stays there.
REELS["06-project"] = async () => {
  const s = await open({ url: SITE, ready: scene });
  await quiet(s.p, BARE);
  // the page and its first pictures ready beforehand, as after a first visit, so the cut lands on a whole page
  await s.p.evaluate(async () => {
    await window.next?.router?.prefetch("/projects/17");
    const html = await (await fetch(`${location.pathname.replace(/\/$/, "")}/projects/17/`)).text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    window.__pre = [...doc.querySelectorAll("main img")].slice(0, 3).map((i) => Object.assign(new Image(), { src: i.getAttribute("src") }));
    await Promise.all(window.__pre.map((m) => m.decode().catch(() => {})));
  });
  await s.p.waitForTimeout(5000);
  // (the room leans with the pointer: settled at the cursor's first place, so the wide opening holds still)
  await s.p.mouse.move(1130, 1560);
  await settle(s, 2);
  const phone = { x: 826, y: 880 };
  const CLICK = 3.5;
  // the picture where the project page first shows; until then the camera is on the table
  const S = { at: null };
  const table = track([
    [0, { cx: 720, cy: 930, w: 1440 }],
    [0.5, { cx: 720, cy: 930, w: 1440 }],
    [2.3, { cx: 800, cy: 920, w: 1000 }, "soft"],
    [CLICK, { cx: 805, cy: 915, w: 960 }, "line"],
    // the room flies into the phone: the camera makes room for it, centred where it lands
    [CLICK + 0.75, { cx: 720, cy: 900, w: 1160 }, "io"],
  ]);
  // the end: the first picture near the top, the facts and the first sections under it (where it is on the page is
  // read at the cut)
  const page = (k) => {
    const y = (S.down || 0) * EASE.io(clamp((k - 1.3) / 3.4));
    return { y, cam: { cx: 720, cy: 900, w: 1440 } };
  };
  await shoot(s, {
    file: file("06-project"),
    secs: 11,
    stills,
    cam: (t) => (S.at === null ? table(t) : page(t - S.at).cam),
    each: (p, t) => (S.at === null ? null : p.evaluate((y) => window.scrollTo(0, y), page(t - S.at).y)),
    after: async (p, t) => {
      if (S.at !== null || !(await p.evaluate(() => !!document.querySelector(".pj-top")))) return false;
      S.at = t;
      S.down = await p.evaluate(() => {
        const f = document.querySelector("main figure");
        const most = document.documentElement.scrollHeight - innerHeight;
        return Math.max(0, Math.min(most, f ? f.getBoundingClientRect().top + scrollY - 30 : 800));
      });
      return true;
    },
    cur: (t) => {
      const c = track([
        [0, { x: 1130, y: 1560, o: 0 }],
        [0.5, { x: 1110, y: 1500, o: 1 }],
        [2.1, { ...phone, o: 1 }, "soft"],
        [CLICK, { x: phone.x - 6, y: phone.y + 4, o: 1 }, "line"],
      ])(t);
      return S.at === null ? c : { ...c, o: 1 - clamp((t - S.at) / 0.35) };
    },
    down: [[CLICK, CLICK + 0.1]],
  });
  return s;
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
