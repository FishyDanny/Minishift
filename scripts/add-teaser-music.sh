#!/usr/bin/env bash
#
# Mux a music bed onto the silent teaser.
#
#   scripts/add-teaser-music.sh path/to/track.mp3 [output.mp4]
#
# Defaults to media/minishift-teaser-silent.mp4 as the video source and writes
# media/minishift-teaser.mp4.
#
# What it does beyond a plain mux:
#   - trims the music to the video length (tracks are always longer)
#   - fades in over the first second and out over the last two, so it does not
#     start or stop mid-bar
#   - normalises to -16 LUFS, the loudness target for speech-free social video.
#     Feed players are unforgiving: an unnormalised track is either inaudible
#     or the thing that makes someone mute the tab.
#
# Licensing is on you. Use a track cleared for commercial use and keep the
# licence receipt -- LinkedIn is a commercial post, not personal use, and
# "free to download" is not the same as "free to use in a business post".
set -euo pipefail

MUSIC="${1:-}"
if [ -z "$MUSIC" ] || [ ! -f "$MUSIC" ]; then
  echo "usage: $0 <music-file> [output.mp4]" >&2
  echo "  music file not found: '${MUSIC}'" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VIDEO="$ROOT/media/minishift-teaser-silent.mp4"
OUT="${2:-$ROOT/media/minishift-teaser.mp4}"

if [ ! -f "$VIDEO" ]; then
  echo "no silent teaser at $VIDEO -- re-record it first" >&2
  exit 1
fi

DUR="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO")"
FADE_OUT_AT="$(awk -v d="$DUR" 'BEGIN { printf "%.2f", d - 2 }')"

echo "video ${DUR}s  music $(basename "$MUSIC")  -> $(basename "$OUT")"

ffmpeg -v error -i "$VIDEO" -i "$MUSIC" \
  -filter_complex "[1:a]atrim=0:${DUR},afade=t=in:st=0:d=1,afade=t=out:st=${FADE_OUT_AT}:d=2,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
  -map 0:v -map "[a]" \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$OUT" -y

echo "wrote $OUT"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name -of default=noprint_wrappers=1 "$OUT"
