p = "pages/live-coding.js"
s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
rep('''// every live-coding project on one page, newest first
const IDS = ["14", "10", "5"];''', '''// every live-coding project on one page, newest first
const IDS = ["14", "10", "5"];
// not a portfolio project yet, so it has no page of its own
const TOOL = {
  id: "0pent0cl0se",
  title: "Hydra 0pent0cl0se",
  when: "Since Nov 2026, in progress",
  text: "An offline interface for long live-coding sets, built on the Hydra engine: it listens to the music through the sound card and calls each sketch by one word. To be shared as open source.",
  embed: null,
  image: null,
  with: [],
  page: false,
};''')
rep("      with: p.collaborators || [],\n    };\n  });\n  return { props: { items } };", "      with: p.collaborators || [],\n      page: true,\n    };\n  });\n  return { props: { items: [TOOL, ...items] } };")
rep('''                <Link href={`/projects/${p.id}`}>
                  Read more<span className="sr-only"> about {p.title}</span>
                </Link>''', '''                {p.page && (
                  <Link href={`/projects/${p.id}`}>
                    Read more<span className="sr-only"> about {p.title}</span>
                  </Link>
                )}''')
rep('''          <figure className="pj-wide">
            {p.embed ? (''', '''          {(p.embed || p.image) && (
          <figure className="pj-wide">
            {p.embed ? (''')
rep('''            )}
          </figure>''', '''            )}
          </figure>
          )}''')
rep("performances and a workshop.", "performances, a workshop and an interface for live coding.")
open(p, "w", encoding="utf-8", newline="").write(s)
