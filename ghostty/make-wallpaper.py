import sys
from PIL import Image, ImageOps, ImageFilter, ImageDraw
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("L")                     # grayscale moon + trees
# Violet duotone: shadows deep indigo, highlights lavender
duo = ImageOps.colorize(im, black=(10, 8, 22), mid=(70, 45, 130), white=(214, 196, 255))
# Widescreen canvas, moon pushed to the right third
W, H = 3456, 2234
canvas = Image.new("RGB", (W, H), (10, 8, 22))
scale = 1.15
moon = duo.resize((int(duo.width * scale), int(duo.height * scale)), Image.LANCZOS)
x = W - moon.width + 380
y = (H - moon.height) // 2 - 160
# Feathered elliptical mask so the photo's edges melt into the background
mask = Image.new("L", moon.size, 0)
ImageDraw.Draw(mask).ellipse((moon.width * 0.12, moon.height * 0.1, moon.width * 0.88, moon.height * 0.85), fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(320))
canvas.paste(moon, (x, y), mask)
# Soft purple glow around the moon
glow = Image.new("RGB", (W, H), (0, 0, 0))
d = ImageDraw.Draw(glow)
cx, cy, r = x + int(1195 * scale), y + int(1045 * scale), int(520 * scale)
d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(120, 70, 220))
glow = glow.filter(ImageFilter.GaussianBlur(260))
canvas = Image.composite(glow, canvas, glow.convert("L").point(lambda v: int(v * 0.45)))
canvas = Image.blend(canvas, canvas, 1)
# Darken the left (where text and the sidebar sit) with a horizontal fade
fade = Image.linear_gradient("L").rotate(90).resize((W, H))
canvas = Image.composite(canvas, Image.new("RGB", (W, H), (10, 8, 22)), ImageOps.invert(fade).point(lambda v: min(255, int(v * 1.4))))
# Fine grain breaks up the banding that smooth dark gradients get at 8 bits
import random
noise = Image.effect_noise((W, H), 18).convert("RGB")
canvas = Image.blend(canvas, Image.composite(noise, canvas, Image.new("L", (W, H), 255)), 0.035)
canvas.save(dst, quality=95, subsampling=0)
print(canvas.size)
