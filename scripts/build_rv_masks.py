from PIL import Image, ImageDraw, ImageFilter
import os

FRAMES = "/workspace/doki-deck-nomad-camp/tmp_frames"
OUT = "/workspace/doki-deck-nomad-camp/public/assets/masks"
os.makedirs(OUT, exist_ok=True)

MASKS = {
    "rv02_kitchen_camp.png": (
        "rv02_kitchen_fg.png",
        [
            # Counter + stacked meal boxes + kettle body (below steam) + lower cabinets
            (0.23, 0.64),
            (0.33, 0.62),
            (0.33, 0.51),
            (0.36, 0.44),
            (0.38, 0.37),
            (0.515, 0.37),
            (0.525, 0.44),
            (0.525, 0.48),
            (0.605, 0.48),
            (0.615, 0.64),
            (0.65, 0.64),
            (0.65, 0.475),
            (0.76, 0.475),
            (0.80, 0.52),
            (0.80, 0.67),
            (1.00, 0.72),
            (1.00, 1.00),
            (0.23, 1.00),
        ],
    ),
    "rv03_desk_camp.png": (
        "rv03_desk_fg.png",
        [
            # Leather swivel chair + walnut desk front + coffee machine (keep mug steam clear)
            (0.23, 0.52),
            (0.30, 0.51),
            (0.36, 0.64),
            (0.45, 0.66),
            (0.56, 0.67),
            (0.67, 0.65),
            (0.74, 0.65),
            (0.745, 0.41),
            (0.915, 0.41),
            (0.925, 0.75),
            (1.00, 0.76),
            (1.00, 1.00),
            (0.23, 1.00),
        ],
    ),
    "rv04_bedroom_camp.png": (
        "rv04_bedroom_fg.png",
        [
            # Chunky knit foreground blanket + sleeping orange cat
            (0.08, 0.72),
            (0.24, 0.66),
            (0.38, 0.63),
            (0.43, 0.59),
            (0.47, 0.555),
            (0.56, 0.55),
            (0.62, 0.585),
            (0.65, 0.61),
            (0.74, 0.60),
            (0.85, 0.64),
            (0.94, 0.70),
            (1.00, 0.76),
            (1.00, 1.00),
            (0.08, 1.00),
        ],
    ),
    "rv08_lounge_camp.png": (
        "rv08_lounge_fg.png",
        [
            # Foreground left/right sofa cushions + walnut table + lamp + vintage turntable
            (0.00, 0.66),
            (0.14, 0.69),
            (0.28, 0.74),
            (0.28, 0.65),
            (0.41, 0.61),
            (0.415, 0.42),
            (0.51, 0.42),
            (0.515, 0.565),
            (0.655, 0.585),
            (0.66, 0.65),
            (0.755, 0.69),
            (0.755, 0.78),
            (0.88, 0.74),
            (1.00, 0.70),
            (1.00, 1.00),
            (0.00, 1.00),
        ],
    ),
}

for src_name, (dst_name, pts) in MASKS.items():
    im = Image.open(os.path.join(FRAMES, src_name)).convert("RGBA")
    w, h = im.size
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    poly = [(int(x * w), int(y * h)) for x, y in pts]
    draw.polygon(poly, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=1.5))
    im.putalpha(mask)
    out_path = os.path.join(OUT, dst_name)
    im.save(out_path, "PNG", optimize=True)
    print(f"Saved {dst_name}: {w}x{h}, {os.path.getsize(out_path)//1024} KB")
