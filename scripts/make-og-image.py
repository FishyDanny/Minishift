"""
Generate the OpenGraph share card (1200x630) used for LinkedIn link previews.

Kept in the repo as a script rather than a one-off so the card can be
regenerated when the positioning line changes, instead of being an
unreproducible binary someone is afraid to touch.
"""

import pathlib
from PIL import Image, ImageDraw, ImageFont

OUT = (
    pathlib.Path(__file__).resolve().parent.parent
    / "client"
    / "public"
    / "og-image.png"
)

W, H = 1200, 630

# The #127 design tokens (client/src/theme/colors.ts): paper surfaces, stone
# ink, eucalypt as the working colour and burnt clay for the brand mark.
BG = "#f7f5f0"
SURFACE = "#ffffff"
HEADING = "#1c1917"
SECONDARY = "#5f5851"
BORDER = "#e5e0d6"
PRIMARY = "#155e63"
ACCENT = "#a8481f"

# Windows ships these; fall back to the bundled default rather than crashing.
FONT_CANDIDATES = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]
FONT_REGULAR_CANDIDATES = [
    r"C:\Windows\Fonts\segoeui.ttf",
    r"C:\Windows\Fonts\arial.ttf",
]
FONT_MONO_CANDIDATES = [
    r"C:\Windows\Fonts\consola.ttf",
    r"C:\Windows\Fonts\cour.ttf",
]


def load(candidates, size):
    for path in candidates:
        if pathlib.Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


bold_xl = load(FONT_CANDIDATES, 62)
bold_sm = load(FONT_CANDIDATES, 27)
regular = load(FONT_REGULAR_CANDIDATES, 30)
mono = load(FONT_MONO_CANDIDATES, 22)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

# Accent bar along the top edge.
d.rectangle([0, 0, W, 10], fill=PRIMARY)

M = 84  # left margin

# Wordmark: filled square + name, echoing the app's logo lockup.
d.rounded_rectangle([M, 74, M + 42, 116], radius=10, fill=ACCENT)
for i, y in enumerate((85, 94, 103)):
    d.rectangle([M + 11, y, M + 11 + (20 if i != 2 else 12), y + 4], fill=BG)
d.text((M + 58, 78), "Minishift", font=bold_sm, fill=HEADING)

# Headline. Hand-wrapped: two balanced lines beat a greedy wrap at this size.
d.text((M, 178), "Roster your crew in minutes", font=bold_xl, fill=HEADING)
d.text((M, 250), "— not your whole weekend.", font=bold_xl, fill=PRIMARY)

d.text(
    (M, 356),
    "Fills next week's shifts inside the hour and rest",
    font=regular,
    fill=SECONDARY,
)
d.text((M, 396), "limits you set, and says why any shift is still open.", font=regular, fill=SECONDARY)

# Compliance figures: the concrete, checkable claim, which is the whole
# positioning. Vague benefit copy on a share card reads like every other SaaS.
chips = [("12h", "daily cap"), ("152h", "monthly cap"), ("10h", "rest gap")]
x = M
for value, label in chips:
    box_w = 210
    d.rounded_rectangle([x, 470, x + box_w, 556], radius=14, fill=SURFACE, outline=BORDER, width=2)
    d.text((x + 22, 486), value, font=bold_sm, fill=PRIMARY)
    d.text((x + 22, 522), label, font=mono, fill=SECONDARY)
    x += box_w + 20

img.save(OUT, "PNG", optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes) {img.size}")
