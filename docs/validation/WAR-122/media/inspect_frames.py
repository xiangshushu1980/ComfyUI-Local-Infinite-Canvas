"""Sample matched timestamps including the terminal frame, and label the contact sheet."""
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(sys.argv[1])
src = root / "output-00.mp4"
frames = [0, 24, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168, 180, 191]
select = "+".join(f"eq(n\\,{n})" for n in frames)
w, h = 320, 180
cmd = ["ffmpeg", "-loglevel", "error", "-i", str(src), "-vf", f"select={select},scale={w}:{h}",
       "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]
raw = subprocess.check_output(cmd)
size = w * h * 3
assert len(raw) == len(frames) * size
sheet = Image.new("RGB", (w * 3, (h + 18) * 5))
draw = ImageDraw.Draw(sheet)
for i, frame in enumerate(frames):
    x, y = i % 3 * w, i // 3 * (h + 18)
    im = Image.frombytes("RGB", (w, h), raw[size*i:size*(i+1)])
    sheet.paste(im, (x, y))
    draw.text((x + 4, y + h + 1), f"{frame}/192   {frame/24:.2f}s", fill="white")
sheet.save(root / "contact.jpg", quality=88)
