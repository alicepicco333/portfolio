p = "pages/live-coding.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
# the tall clip sits in a frame that takes its height from the two rows, so its own height cannot stretch them
rep('''                m.src.endsWith(".mp4") ? (
                  <Clip key={m.src} m={m} />
                ) : (''', '''                m.tall ? (
                  <div key={m.src} className="is-tall">
                    <Clip m={m} />
                  </div>
                ) : m.src.endsWith(".mp4") ? (
                  <Clip key={m.src} m={m} />
                ) : (''')
rep('''      className={m.tall ? "is-tall" : undefined}
''', "")
open(p, "w", encoding="utf-8", newline="").write(s)
c = open("styles/pages.css", encoding="utf-8").read()
a = ".lc-grid > .is-tall { grid-row: span 2; height: 100%; aspect-ratio: auto; }"
assert a in c
c = c.replace(a, ".lc-grid > .is-tall { grid-row: span 2; position: relative; aspect-ratio: auto; }\n.lc-grid > .is-tall > video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }")
open("styles/pages.css", "w", encoding="utf-8", newline="").write(c)
