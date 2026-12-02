def load(p):
    global s, path
    path = p; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert a in s, (path, a[:90]); s = s.replace(a, b)
def save(): open(path, "w", encoding="utf-8").write(s)
load("components/Scene3D/index.js")
rep("    const t = new THREE.VideoTexture(v);\n", '''    // like THREE.VideoTexture, but read only when the scene is drawn: that one wakes the page for every video frame
    const t = new THREE.Texture(v);
    let shown = -1;
    t.isVideoTexture = true;
    t.update = () => {
      if (v.readyState >= 2 && v.currentTime !== shown) {
        shown = v.currentTime;
        t.needsUpdate = true;
      }
    };
''')
rep("}, 45);", "}, 60);"); save()
load("styles/objects.css"); rep(".vb-in { will-change: transform; }\n", ""); save()
load("components/Verbs/index.js")
rep("raf = -setTimeout(() => (raf = requestAnimationFrame(frame)), 28);", "raf = -setTimeout(() => (raf = requestAnimationFrame(frame)), 40 - (performance.now() % 40));"); save()
