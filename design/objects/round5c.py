import os, subprocess
from PIL import Image
O = "public/images/projects/opc/"
for n in ["opc-tall", "opc-1", "opc-2", "opc-3", "opc-4"]:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0.5", "-i", O + n + ".mp4", "-frames:v", "1", O + n + ".png"], check=True)
    Image.open(O + n + ".png").save(O + n + ".webp", quality=82); os.remove(O + n + ".png")
    print(n, os.path.getsize(O + n + ".webp") // 1024, "KB")
