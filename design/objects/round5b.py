import os, subprocess
D = "C:/Users/awlic/Downloads/"
O = "public/images/projects/opc/"
# lighter: shorter loops, 24 frames a second, stronger compression (the tiles show them smaller than they are)
VIDS = [("Video_2.mov", "opc-tall", 0, None), ("Video_1.mov", "opc-1", 8, 20), ("Video_3.mov", "opc-2", 0, 15), ("Video_4.mov", "opc-3", 0, None), ("Video.mov", "opc-4", 0, 10)]
total = 0
for src, name, start, cut in VIDS:
    args = ["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", D + src] + (["-t", str(cut)] if cut else []) + ["-an", "-vf", "fps=24", "-c:v", "libx264", "-preset", "veryslow", "-crf", "32", "-pix_fmt", "yuv420p", "-movflags", "+faststart", O + name + ".mp4"]
    subprocess.run(args, check=True)
    k = os.path.getsize(O + name + ".mp4") // 1024; total += k; print(name, k, "KB")
print("total", total, "KB")
