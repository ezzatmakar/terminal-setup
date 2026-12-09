#!/usr/bin/env python3
"""Turn sprite.txt into pet.gif for the Hyper sidebar (the Ghostty sidebar reads
sprite.txt directly, compiled into the zellij plugin). Needs Pillow."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
SCALE = 4  # 16x12 sprite -> 64x48 gif


def load(path):
    palette, frames, fps = {}, [], 4
    cur = None
    for line in path.read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        if line == "---":
            cur = []
            frames.append(cur)
        elif cur is None and "=" in line:
            key, val = line.split("=", 1)
            if key == "fps":
                fps = int(val)
            else:
                palette[key] = tuple(int(val[i:i + 2], 16) for i in (1, 3, 5))
        elif cur is not None:
            cur.append(line)
    return palette, frames, fps


def main():
    palette, frames, fps = load(HERE / "sprite.txt")
    images = []
    for rows in frames:
        w, h = len(rows[0]), len(rows)
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in palette:
                    im.putpixel((x, y), palette[ch] + (255,))
        images.append(im.resize((w * SCALE, h * SCALE), Image.NEAREST))
    out = HERE.parent / "hyper" / "hyper-devdeck" / "pet.gif"
    images[0].save(out, save_all=True, append_images=images[1:], duration=1000 // fps,
                   loop=0, disposal=2, transparency=0, optimize=False)
    print(f"wrote {out} ({len(images)} frames)")


if __name__ == "__main__":
    main()
