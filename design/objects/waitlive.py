import sys, time, urllib.request
# waits until a live page of the portfolio contains a piece of text (after a deploy)
path, text = sys.argv[1], sys.argv[2]
U = "https://alicepicco333.github" + ".io/portfolio/" + path
for i in range(40):
    try:
        r = urllib.request.urlopen(urllib.request.Request(f"{U}?v={time.time()}", headers={"User-Agent": "portfolio-deploy-check"}), timeout=30)
        if text in r.read().decode("utf-8", "replace"):
            print("live after try", i, "status", r.status); sys.exit(0)
    except Exception as e:
        print("try", i, e)
    time.sleep(15)
print("not live after 10 min"); sys.exit(1)
