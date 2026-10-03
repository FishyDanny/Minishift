#!/usr/bin/env bash
# Renders every frame in kit.html to a PNG at its exact social size, then
# stitches the seven carousel slides into a PDF for a LinkedIn document post.
#
# Usage (Git Bash on Windows):  bash media/social/src/render.sh
# Needs Microsoft Edge (or Chrome) and an internet connection for Google Fonts.

set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
OUT="$(dirname "$SRC")"

BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
if [ ! -x "$BROWSER" ]; then
  BROWSER="/c/Program Files/Google/Chrome/Application/chrome.exe"
fi

to_win() { cygpath -w "$1" 2>/dev/null || echo "$1"; }
to_url() { echo "file:///$(cygpath -m "$1" 2>/dev/null || echo "$1")"; }

shoot() { # id width height outfile
  "$BROWSER" --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 --window-size="$2,$3" \
    --virtual-time-budget=6000 \
    --screenshot="$(to_win "$4")" "$(to_url "$SRC/kit.html")#$1" >/dev/null 2>&1
  echo "  $(basename "$4")"
}

echo "Carousel (1080x1350):"
for i in 1 2 3 4 5 6 7; do
  shoot "c$i" 1080 1350 "$OUT/carousel-0$i.png"
done

echo "Single posts (1080x1350):"
shoot p-headline 1080 1350 "$OUT/post-headline.png"
shoot p-question 1080 1350 "$OUT/post-question.png"

echo "Stories (1080x1920):"
for i in 1 2 3; do
  shoot "s$i" 1080 1920 "$OUT/story-0$i.png"
done

echo "LinkedIn document (PDF):"
PAGES="$SRC/.carousel-pdf.html"
{
  echo '<!doctype html><html><head><meta charset="utf-8"><style>'
  echo '@page { size: 1080px 1350px; margin: 0; }'
  echo 'html, body { margin: 0; } img { display: block; width: 1080px; height: 1350px; page-break-after: always; }'
  echo '</style></head><body>'
  for i in 1 2 3 4 5 6 7; do echo "<img src=\"../carousel-0$i.png\">"; done
  echo '</body></html>'
} > "$PAGES"
"$BROWSER" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$(to_win "$OUT/minishift-carousel.pdf")" "$(to_url "$PAGES")" >/dev/null 2>&1
rm -f "$PAGES"
echo "  minishift-carousel.pdf"
