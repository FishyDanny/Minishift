#!/usr/bin/env bash
#
# Re-cut the 1600x900 desktop demo recording into a 1080x1350 (4:5) cut sized
# for the LinkedIn feed.
#
#   scripts/recut-demo.sh [in.mp4] [out.mp4]
#   default: media/minishift-demo.mp4 -> media/minishift-demo-social.mp4
#
# What it changes, and why:
#
#   Cold open on the empty week. The source opens on a login screen and then
#   spends 40 seconds on the onboarding checklist and the sample-week load.
#   SOFT_LAUNCH.md calls the login frame the weakest in the cut; the setup that
#   makes the solve land is the empty week, not the admin around it.
#
#   4:5 instead of 16:9. A vertical frame takes roughly 1.5x the feed height of
#   a 16:9 one on a phone, which is the only screen most of the audience uses.
#
#   Captions re-rendered instead of kept. The source captions are burned into
#   the bottom of the 1600x900 frame; cropping the app out of the browser
#   chrome removes them. Re-rendering also lets the numbers that carry the
#   pitch (12h/152h/10h, 21 of 21, no breaches) be drawn at a size that
#   survives a phone screen, which they do not at source scale.
#
# It cannot fix the size of the text inside the week grid. Seven day-columns
# span 1174px of the source, so no crop can enlarge them and still show a week
# -- that shot is framed to read as "a whole week just filled", not as text.
# Only re-recording with the browser zoomed in at capture time fixes that.
#
# The 10-hour daily maximum on screen against the 12 hours in the post copy is
# deliberate and stays: 12/152/10 are the defaults, 10 is what this venue
# chose, and the solver enforces whichever is set. See SOFT_LAUNCH.md.
#
# Requires ffmpeg. Font paths default to Windows; override to run elsewhere.

set -euo pipefail

IN=${1:-media/minishift-demo.mp4}
OUT=${2:-media/minishift-demo-social.mp4}

FONT_BOLD=${FONT_BOLD:-'C\:/Windows/Fonts/segoeuib.ttf'}
FONT_REG=${FONT_REG:-'C\:/Windows/Fonts/segoeui.ttf'}
FONT_SEMI=${FONT_SEMI:-'C\:/Windows/Fonts/seguisb.ttf'}

W=1080
H=1350
PANEL_Y=140        # top of the screen-recording panel; it renders 1080x693
RULE_Y=890        # hairline that separates the panel from the caption block
BG=0x0B0B0F
RULE=0x22222C
INK=0xFFFFFF
MUTED=0xB4B4C0
ACCENT=0xA78BFA
XF=0.25            # crossfade duration between segments

command -v ffmpeg >/dev/null || { echo "ffmpeg not found" >&2; exit 1; }
[ -f "$IN" ] || { echo "input not found: $IN" >&2; exit 1; }

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

# ffmpeg is a native binary here, so it needs a native path for textfile=, and
# drawtext treats a bare colon as an option separator.
if command -v cygpath >/dev/null; then
  TXT=$(cygpath -m "$WORK" | sed 's/:/\\:/')
else
  TXT=$WORK
fi

# start | duration | crop w:h:x:y | headline | subtitle | accent
#
# Source timings come from the caption-band scene changes in the 97.9s master.
# Every crop is 1.558:1 so the panel lands at the same size and the caption
# block never moves. Crops narrower than the source's ~1200px content column
# are the ones that genuinely enlarge: the constraints card and the publish
# modal end up around 2.3x the size they read at in the 16:9 cut.
SEGMENTS=(
  "42.6|6.2|1200:770:326:0|Sunday night. Next week is empty.|21 shifts to cover.\nOpen, mid and close, seven days.|"
  "15.1|5.2|1200:770:326:0|The limits this venue rosters to.|It starts on the Australian defaults.|12h day   ·   152h month   ·   10h rest"
  "20.9|6.2|1200:770:326:0|A venue can go tighter than the default.|Whichever number you set,\nthe solver treats it as hard.|Daily maximum: 10h"
  "49.8|3.2|1200:770:300:0|This is the part worth switching for.|A constraint solver, not a template.|"
  "53.2|5.5|700:449:326:321|Four hard constraints, every run.|If they cannot all be met it returns no roster,\nrather than publishing a breach.|"
  "58.8|2.6|1200:770:300:0|Solving…|OR-Tools CP-SAT, against this venue's limits.|"
  "65.0|4.8|1000:642:326:128|Solved. 21 of 21 shifts filled.|Availability respected. Nobody over ten hours.\nTen hours rest between shifts.|21 / 21 shifts   ·   100% coverage"
  "74.0|3.6|1200:770:326:0|The filled week.|Every name here was placed by the solver.|"
  "81.3|5.4|580:372:520:210|Checked once more before it goes out.|Every number here is read from\nthe roster you are publishing.|No compliance breaches found."
  "89.0|4.2|1200:770:326:0|Published.|One click from an empty week to a committed one.|"
)

render_segment() {
  local idx=$1 start=$2 dur=$3 crop=$4 head=$5 sub=$6 accent=$7

  printf '%b' "$head"   > "$WORK/h$idx.txt"
  printf '%b' "$sub"    > "$WORK/s$idx.txt"

  local vf="crop=$crop,scale=$W:-2:flags=lanczos"
  vf="$vf,pad=$W:$H:(ow-iw)/2:$PANEL_Y:color=$BG"
  vf="$vf,drawbox=x=0:y=$RULE_Y:w=$W:h=2:color=$RULE:t=fill"
  vf="$vf,drawtext=expansion=none:fontfile='$FONT_BOLD':textfile='$TXT/h$idx.txt':x=64:y=936:fontsize=54:fontcolor=$INK:line_spacing=10"
  vf="$vf,drawtext=expansion=none:fontfile='$FONT_REG':textfile='$TXT/s$idx.txt':x=64:y=1016:fontsize=34:fontcolor=$MUTED:line_spacing=12"

  if [ -n "$accent" ]; then
    printf '%b' "$accent" > "$WORK/a$idx.txt"
    vf="$vf,drawtext=expansion=none:fontfile='$FONT_SEMI':textfile='$TXT/a$idx.txt':x=64:y=1144:fontsize=34:fontcolor=$ACCENT"
  fi

  vf="$vf,drawtext=expansion=none:fontfile='$FONT_SEMI':text='Minishift':x=64:y=1300:fontsize=26:fontcolor=0x5A5A66"
  vf="$vf,setsar=1,fps=30,format=yuv420p"

  ffmpeg -v error -y -ss "$start" -t "$dur" -i "$IN" \
    -vf "$vf" -an -c:v libx264 -preset slow -crf 18 "$WORK/seg$idx.mp4"
}

echo "Rendering ${#SEGMENTS[@]} segments..."
i=0
DURS=()
for s in "${SEGMENTS[@]}"; do
  IFS='|' read -r start dur crop head sub accent <<< "$s"
  render_segment "$i" "$start" "$dur" "$crop" "$head" "$sub" "$accent"
  DURS+=("$dur")
  i=$((i + 1))
done

# End card, drawn rather than lifted from the source so the ask is legible.
END_DUR=4.0
printf '%b' 'Minishift'                                                   > "$WORK/e1.txt"
printf '%b' 'Compliance-enforced rostering for\nAustralian venues with shift staff.' > "$WORK/e2.txt"
printf '%b' "Looking for 5 Australian venues to try it with me.\nFree — I'll walk you through it on your own roster." > "$WORK/e3.txt"

ffmpeg -v error -y -f lavfi -i "color=c=$BG:s=${W}x${H}:d=$END_DUR:r=30" -vf "\
drawtext=expansion=none:fontfile='$FONT_BOLD':textfile='$TXT/e1.txt':x=(w-tw)/2:y=540:fontsize=96:fontcolor=$INK,\
drawtext=expansion=none:fontfile='$FONT_REG':textfile='$TXT/e2.txt':x=(w-tw)/2:y=680:fontsize=38:fontcolor=$MUTED:line_spacing=14:text_align=C,\
drawbox=x=340:y=830:w=400:h=2:color=$RULE:t=fill,\
drawtext=expansion=none:fontfile='$FONT_SEMI':textfile='$TXT/e3.txt':x=(w-tw)/2:y=900:fontsize=38:fontcolor=$ACCENT:line_spacing=16:text_align=C,\
setsar=1,format=yuv420p" -c:v libx264 -preset slow -crf 18 "$WORK/seg$i.mp4"
DURS+=("$END_DUR")
COUNT=$((i + 1))

# Chain the segments with short crossfades. Each xfade offset is the running
# total of the preceding segments, less the transitions already consumed.
inputs=()
for n in $(seq 0 $((COUNT - 1))); do inputs+=(-i "$WORK/seg$n.mp4"); done

chain=""
prev="[0:v]"
acc=$(awk -v d="${DURS[0]}" 'BEGIN{print d}')
for n in $(seq 1 $((COUNT - 1))); do
  off=$(awk -v a="$acc" -v n="$n" -v x="$XF" 'BEGIN{printf "%.3f", a - n * x}')
  out="[x$n]"
  [ "$n" -eq $((COUNT - 1)) ] && out="[v]"
  chain="$chain$prev[$n:v]xfade=transition=fade:duration=$XF:offset=$off$out;"
  prev="$out"
  acc=$(awk -v a="$acc" -v d="${DURS[$n]}" 'BEGIN{printf "%.3f", a + d}')
done
chain=${chain%;}

TOTAL=$(awk -v a="$acc" -v c="$COUNT" -v x="$XF" 'BEGIN{printf "%.1f", a - (c - 1) * x}')
echo "Joining into a ${TOTAL}s cut..."

# A silent AAC track: some feed players mishandle a video with no audio stream.
ffmpeg -v error -y "${inputs[@]}" \
  -f lavfi -i "anullsrc=channel_layout=stereo:sample_rate=48000" \
  -filter_complex "$chain" \
  -map "[v]" -map "${COUNT}:a" -shortest \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 64k "$OUT"

# Thumbnail: the filled week, never the login screen. Taken from the finished
# cut rather than the master, so it carries the caption and the wordmark -- it
# is the frame the feed shows before anyone presses play.
THUMB="${OUT%.mp4}-thumbnail.jpg"
ffmpeg -v error -y -ss 33.5 -i "$OUT" -frames:v 1 -q:v 2 "$THUMB"

echo "Wrote $OUT"
echo "Wrote $THUMB"
