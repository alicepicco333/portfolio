// Films the portfolio frame by frame: the page gets a clock that only moves when told to, so every frame is exact however
// long it takes to draw. 30 x SUB pictures a second are taken (SUB=4 by default: 120) and each SUB are mixed into one of
// the 30, which gives real motion blur; with only 2 a fast pan showed as two sharp copies instead of a blur.
// The camera is a 4:5 window on the page (cx, cy, w in page pixels). The 3D scene is drawn anew for that window, so a
// close-up is as sharp as the wide shot; text is redrawn at its size by the browser.
// Runs on a local copy of the built site (see reels.js); nothing is sent anywhere.
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright");
const { spawn } = require("child_process");
const fs = require("fs");
const EXE = "C:/Users/awlic/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe";
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const OUT_W = 1080;
const OUT_H = 1350;
const SUB = Math.max(1, Math.round(+process.env.SUB || 4));
const FPS = 30 * SUB;

// runs in the page before anything else
const clock = ([hour, dpr]) => {
  const R = { raf: requestAnimationFrame.bind(window), now: performance.now.bind(performance), st: setTimeout.bind(window), D: Date };
  // the scene hands over its renderer (see open). It keeps the filming resolution: the room lowers its own when frames
  // come slowly, and frames always come slowly while filming
  Object.defineProperty(window, "__gl", {
    configurable: true,
    get: () => window.__glr,
    set: (g) => {
      window.__glr = g;
      const sp = g.setPixelRatio.bind(g);
      g.setPixelRatio = () => sp(dpr);
      // what it last drew, so the camera's window can be drawn even when the room is at rest
      const r0 = g.render.bind(g);
      g.render = (sc, cam) => {
        if (g.getRenderTarget() === null && cam.isPerspectiveCamera) window.__glLast = [sc, cam];
        return r0(sc, cam);
      };
    },
  });
  let now = 0;
  let frozen = false;
  let id = 1;
  let last = R.now();
  const day = new R.D(`2026-12-14T${hour}:00+01:00`).getTime();
  const rafs = new Map();
  const timers = new Map();
  performance.now = () => now;
  window.Date = class extends R.D {
    constructor(...a) {
      if (a.length) super(...a);
      else super(day + now);
    }
    static now() {
      return day + now;
    }
  };
  window.requestAnimationFrame = (f) => (rafs.set(++id, f), id);
  window.cancelAnimationFrame = (i) => rafs.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => (timers.set(++id, { f: () => (typeof f === "function" ? f(...a) : 0), at: now + Math.max(0, +ms || 0) }), id);
  window.setInterval = (f, ms = 0, ...a) => (timers.set(++id, { f: () => f(...a), at: now + Math.max(1, +ms || 0), every: Math.max(1, +ms || 0) }), id);
  window.clearTimeout = window.clearInterval = (i) => timers.delete(i);
  window.requestIdleCallback = (f) => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 10 }), 1);
  window.cancelIdleCallback = (i) => timers.delete(i);
  // videos: while filming they are paused and moved along by hand
  const vids = new Set();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    vids.add(this);
    this.__on = true;
    return frozen ? Promise.resolve() : play.call(this);
  };
  const pause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause = function () {
    this.__on = false;
    return pause.call(this);
  };
  const due = (dt) => {
    const end = now + dt;
    for (let n = 0; n < 2000; n++) {
      let k = null;
      let t = null;
      timers.forEach((v, i) => {
        if (v.at <= end && (!t || v.at < t.at)) [k, t] = [i, v];
      });
      if (!t) break;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every;
      else timers.delete(k);
      try {
        t.f();
      } catch (e) {
        console.error(e);
      }
    }
    now = end;
    const q = [...rafs.values()];
    rafs.clear();
    q.forEach((f) => {
      try {
        f(now);
      } catch (e) {
        console.error(e);
      }
    });
  };
  const pump = () => {
    const n = R.now();
    if (!frozen) {
      due(Math.min(100, n - last));
      R.raf(pump);
    }
    last = n;
  };
  R.raf(pump);
  const anims = new WeakSet();
  const hold = (dt) =>
    document.getAnimations().forEach((a) => {
      if (!anims.has(a)) {
        anims.add(a);
        a.pause();
        if (a.__born === undefined) a.currentTime = a.__born = frozenAt === now ? a.currentTime : 0;
        return;
      }
      const end = a.effect?.getComputedTiming().endTime ?? Infinity;
      const t = (a.currentTime || 0) + dt;
      if (t >= end) a.finish();
      else a.currentTime = t;
    });
  let frozenAt = -1;
  window.__film = {
    freeze: () => {
      frozen = true;
      frozenAt = now;
      vids.forEach((v) => {
        v.__t = v.currentTime;
        pause.call(v);
      });
      hold(0);
    },
    step: async (dt) => {
      due(dt);
      // the room draws only while something happens; when only the camera's window has moved, it is drawn again here
      window.__film.redraw?.();
      hold(dt);
      for (const v of vids) {
        if (!v.__on) continue;
        if (v.readyState < 2) await Promise.race([new Promise((r) => v.addEventListener("loadeddata", r, { once: true })), new Promise((r) => R.st(r, 1500))]);
        if (v.__src !== v.currentSrc) {
          v.__src = v.currentSrc;
          if (v.__t === undefined || v.currentTime === 0) v.__t = 0;
        }
        v.__t += dt / 1000;
        if (v.duration && v.__t >= v.duration - 0.02) {
          if (v.loop) v.__t = 0;
          else {
            v.__t = 0;
            v.dispatchEvent(new Event("ended"));
            continue;
          }
        }
        // clips have 30 pictures a second at most: no need to look for one twice as often
        if (Math.abs(v.currentTime - v.__t) > 0.03) await new Promise((r) => {
          v.addEventListener("seeked", r, { once: true });
          R.st(r, 400);
          v.currentTime = v.__t;
        });
      }
      await new Promise((r) => R.st(r, 0));
    },
    real: R,
    vids,
  };
};

// in the page: the cursor, and the scene drawn for the camera's window
const stageHands = () => {
  const c = document.createElement("div");
  c.id = "film-cursor";
  c.style.cssText = "position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#0e0e10;box-shadow:0 0 0 3.5px #fff,0 5px 18px rgb(0 0 0/.28);z-index:2147483647;pointer-events:none;transform-origin:50% 50%;opacity:0";
  document.documentElement.append(c);
  const F = window.__film;
  F.cursor = (x, y, s, o) => {
    c.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    c.style.opacity = o;
  };
  F.lens = (win) => {
    F.win = win;
    const gl = window.__gl;
    // (no room on this page, or it has been left)
    if (!gl || !gl.domElement.isConnected) return;
    const el = gl.domElement;
    if (!F.glass || F.glass.__of !== el) {
      const g = document.createElement("canvas");
      g.width = el.width;
      g.height = el.height;
      g.__of = el;
      g.style.cssText = "position:absolute;pointer-events:none;z-index:0";
      el.parentElement.append(g);
      el.style.opacity = 0;
      F.glass = g;
      const render = gl.render.bind(gl);
      const x = g.getContext("2d");
      const key = (b) => (b ? `${b.x.toFixed(2)},${b.y.toFixed(2)},${b.w.toFixed(2)}` : "");
      gl.render = (scene, cam) => {
        const b = F.win;
        const main = gl.getRenderTarget() === null && cam.isPerspectiveCamera;
        if (main && b) cam.setViewOffset(innerWidth, innerHeight, b.x, b.y, b.w, b.h);
        render(scene, cam);
        if (main && b) {
          cam.clearViewOffset();
          x.clearRect(0, 0, g.width, g.height);
          x.drawImage(el, 0, 0, g.width, g.height);
          F.last = [scene, cam, key(b)];
        }
      };
      F.redraw = () => {
        const last = F.last || (window.__glLast && [...window.__glLast, ""]);
        if (!last || !el.isConnected || last[2] === key(F.win)) return;
        const sm = gl.shadowMap.needsUpdate;
        gl.shadowMap.needsUpdate = false;
        gl.render(last[0], last[1]);
        gl.shadowMap.needsUpdate = sm;
      };
    }
    Object.assign(F.glass.style, { left: `${win.x}px`, top: `${win.y}px`, width: `${win.w}px`, height: `${win.h}px` });
  };
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const EASE = {
  io: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2), // leaves and lands softly
  soft: (t) => t * t * t * (t * (t * 6 - 15) + 10),
  out: (t) => 1 - (1 - t) ** 4,
  in: (t) => t ** 3,
  line: (t) => t,
  // lands a little past and comes back
  back: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};
// keys: [time, {values}, easing into it]. Holds still before the first and after the last.
const track = (keys) => (t) => {
  let i = keys.findIndex((k) => k[0] > t);
  if (i === 0) return { ...keys[0][1] };
  if (i < 0) return { ...keys.at(-1)[1] };
  const [t0, a] = keys[i - 1];
  const [t1, b, e = "io"] = keys[i];
  const k = EASE[e](clamp((t - t0) / (t1 - t0)));
  return Object.fromEntries(Object.keys(b).map((n) => [n, n === "w" ? a.w * (b.w / a.w) ** k : a[n] + (b[n] - a[n]) * k]));
};

// opens a page ready to be filmed
// hour: Amsterdam time on the page's clock (13:00 is full daylight in the room). init: more scripts to run first.
const open = async ({ url, w = 1440, h = 1800, dpr = 1.5, hour = "13:00", theme = "light", ready, holdAt, init = [] }) => {
  const b = await chromium.launch({ executablePath: EXE, args: ["--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-background-timer-throttling"] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: theme });
  // nothing leaves this computer. The scarf's woven label asks Google Fonts for EB Garamond: it gets the Garamond that
  // comes with Windows instead (without it the label falls back to Georgia)
  await ctx.route(
    (u) => !/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u.href),
    (r) =>
      /fonts\.googleapis\.com\/css2\?family=EB\+Garamond/.test(r.request().url())
        ? r.fulfill({ status: 200, contentType: "text/css", body: "@font-face{font-family:'EB Garamond';font-weight:500;src:local('Garamond')}" })
        : r.abort()
  );
  // clips are moved along by seeking, picture by picture, and a browser can only seek in a file whose server answers
  // byte ranges; a plain static server (python -m http.server) does not, so the clips stood still on their first
  // picture. The file is read once and its ranges are answered here.
  const media = new Map();
  await ctx.route(/^https?:\/\/(127\.0\.0\.1|localhost)[:/][^?#]*\.(mp4|webm|m4v)(\?|#|$)/i, async (r) => {
    const u = r.request().url();
    if (!media.has(u)) {
      try {
        let res = null;
        for (let k = 0; k < 6 && !res; k++) res = await fetch(u).catch(() => new Promise((ok) => setTimeout(ok, 120 * (k + 1))).then(() => null));
        if (!res || !res.ok) throw new Error(res ? res.status : "refused");
        media.set(u, { body: Buffer.from(await res.arrayBuffer()), type: res.headers.get("content-type") || "video/mp4" });
      } catch (e) {
        // (a file that is not there, or a server that is not up: the browser asks as it would have)
        return r.continue().catch(() => {});
      }
    }
    const { body, type } = media.get(u);
    const m = /bytes=(\d*)-(\d*)/.exec(r.request().headers().range || "");
    if (!m) return r.fulfill({ status: 200, headers: { "content-type": type, "accept-ranges": "bytes", "content-length": String(body.length) }, body });
    const a = m[1] === "" ? Math.max(0, body.length - +m[2]) : +m[1];
    const z = m[1] !== "" && m[2] !== "" ? Math.min(+m[2], body.length - 1) : body.length - 1;
    return r.fulfill({ status: 206, headers: { "content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${a}-${z}/${body.length}`, "content-length": String(z - a + 1) }, body: body.subarray(a, z + 1) });
  });
  await ctx.addInitScript(clock, [hour, dpr]);
  for (const s of init) await ctx.addInitScript(s);
  // stop the clock the moment this comes true, to film what happens right after
  if (holdAt) await ctx.addInitScript(`(() => { const ok = ${holdAt}; const look = () => (ok() ? window.__film.freeze() : window.__film.real.st(look, 4)); look(); })()`);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("   page:", e.message.slice(0, 160)));
  // the scene hands over its renderer, at full resolution and with finer shadows
  await p.route(/_next\/static\/chunks\/.*\.js/, async (r) => {
    // a plain static server turns connections away when many come at once (python's keeps 5 waiting): ask again
    let res = null;
    for (let k = 0; k < 8 && !res; k++) res = await r.fetch().catch(() => new Promise((ok) => setTimeout(ok, 120 * (k + 1))).then(() => null));
    if (!res) return r.continue().catch(() => {});
    let s = await res.text();
    // (and draws every picture: it skips any that comes sooner than 13 ms after the last, as 120 a second do)
    s = s.replace(/<\((\w+)\?13:30\)/, "<($1?4:30)").replace(/(\w+)\.debug\.checkShaderErrors=/, "window.__gl=$1,$1.debug.checkShaderErrors=").replace(/\[1,1\.5\]/g, `[${dpr},${dpr}]`).replace(/"shadow-mapSize":\[1024,1024\]/, '"shadow-mapSize":[4096,4096]');
    await r.fulfill({ response: res, body: s });
  });
  await p.goto(url, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  if (ready) while (!(await p.evaluate(ready))) await p.waitForTimeout(50);
  await p.addStyleTag({ content: "*{cursor:none!important}::-webkit-scrollbar{display:none}html{scrollbar-width:none}:focus-visible{outline-color:transparent!important}" });
  await p.evaluate(stageHands);
  return { b, p, w, h, dpr, cdp: await ctx.newCDPSession(p) };
};

// one picture's worth of time, in the page and in anything framed inside it
const tick = async (p, win, dt = 1000 / FPS) => {
  await p.evaluate(([d, v]) => {
    if (v) window.__film.lens(v);
    return window.__film.step(d);
  }, [dt, win]);
  for (const f of p.frames()) if (f !== p.mainFrame()) await f.evaluate((d) => window.__film?.step(d), dt).catch(() => {});
};
// lets things load and settle without filming: real time and the page's time both go on
const settle = async (s, secs, win) => {
  for (const f of s.p.frames()) await f.evaluate(() => window.__film?.freeze()).catch(() => {});
  for (let i = 0; i < secs * 30; i++) {
    await tick(s.p, win, 1000 / 30);
    if (i % 3 === 0) await s.p.waitForTimeout(15);
  }
};

// films `secs` seconds: cam and cur are tracks; on = [[time, (page) => ...]] are things to do once.
// after(page, t): called once the picture is drawn, before it is taken; if it returns true the camera is asked again
// (for a cut that has to land on the very picture where the page changes)
const shoot = async (s, { file, secs, cam, cur, down = [], on = [], each, after, stills, from = 0 }) => {
  const { p, cdp, w: W, h: H, dpr } = s;
  const write = !stills;
  let ff = null;
  if (write) {
    // pairs of pictures mixed into one; a silent sound track, since some upload screens ask for one.
    // -reinit_filter 0: Chrome puts a colour profile on some pictures and not on others; without it ffmpeg rebuilds the
    // filters at every change and loses pictures (clips came out at 10-15 a second instead of 30)
    const a = ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-reinit_filter", "0", "-i", "-", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-vf", `scale=${OUT_W}:${OUT_H}:flags=lanczos:in_range=full:out_range=tv,tmix=frames=${SUB}:weights='${Array(SUB).fill(1).join(" ")}',fps=30:round=down,format=yuv420p`, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "15", "-maxrate", "18M", "-bufsize", "24M", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", file];
    ff = spawn(FFMPEG, a, { stdio: ["pipe", "inherit", "inherit"] });
  }
  await p.evaluate(() => window.__film.freeze());
  const todo = [...on].sort((a, b) => a[0] - b[0]);
  const press = [...down];
  let held = false;
  const n = Math.round(secs * FPS);
  const t0 = Date.now();
  const frame = (c) => {
    const v = { w: c.w, h: (c.w * OUT_H) / OUT_W };
    v.x = c.cx - v.w / 2;
    v.y = c.cy - v.h / 2;
    return v;
  };
  for (let i = 0; i < n; i++) {
    const t = from + i / FPS;
    let win = frame(cam(t));
    while (todo.length && todo[0][0] <= t) await todo.shift()[1](p, s);
    let sy = 0;
    if (cur) {
      const m = cur(t);
      await p.mouse.move(m.x, m.y);
      const want = press.some(([a, b]) => t >= a && t < b);
      if (want !== held) {
        held = want;
        await (held ? p.mouse.down() : p.mouse.up());
      }
      await p.evaluate(([x, y, k, o]) => window.__film.cursor(x, y, k, o), [m.x, m.y, (win.w / OUT_W) * (held ? 0.72 : 1) * (m.s ?? 1), m.o ?? 1]);
    }
    if (each) await each(p, t);
    await tick(p, win);
    if (after && (await after(p, t))) {
      win = frame(cam(t));
      if (each) await each(p, t);
    }
    sy = await p.evaluate(() => window.scrollY);
    const pick = stills ? stills.find((x) => Math.abs(x - t) < 0.5 / FPS) !== undefined : true;
    if (!pick) continue;
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 96, clip: { x: win.x, y: win.y + sy, width: win.w, height: win.h, scale: (OUT_W * (write ? 1.5 : 1)) / (win.w * dpr) } });
    const buf = Buffer.from(data, "base64");
    if (stills) fs.writeFileSync(`${file}-${t.toFixed(1).padStart(4, "0")}.jpg`, buf);
    else if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (write && i % (FPS * 2) === 0) console.log(`   ${t.toFixed(1)} s, ${(((Date.now() - t0) / (i + 1)) | 0)} ms a picture`);
  }
  if (ff) {
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    console.log("   written", file, (fs.statSync(file).size / 1e6).toFixed(1), "MB in", Math.round((Date.now() - t0) / 1000), "s");
  }
};
module.exports = { open, shoot, settle, tick, track, EASE, clamp, OUT_W, OUT_H };
