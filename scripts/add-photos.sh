#!/usr/bin/env bash
# Convert photos (HEIC, JPG, PNG) into web-ready JPEGs and copy them into an album.
#
#   scripts/add-photos.sh <album-folder> <photo> [photo ...]
#   scripts/add-photos.sh content/bridal-henna ~/Downloads/IMG_*.heic
#
# Each photo is rotated upright, resized to at most 2500px on the long edge,
# saved as JPEG (quality 85, sRGB) and stripped of all metadata, including GPS location.
# Files already in the album are skipped. Needs ImageMagick (brew install imagemagick).
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "usage: $0 <album-folder> <photo> [photo ...]" >&2
  exit 1
fi

album="$1"; shift
[ -d "$album" ] || { echo "no such album folder: $album" >&2; exit 1; }
command -v magick >/dev/null || { echo "ImageMagick not found: brew install imagemagick" >&2; exit 1; }

added=0; skipped=0
for src in "$@"; do
  name="$(basename "$src")"
  out="$album/${name%.*}.jpg"
  if [ -e "$out" ]; then
    echo "skip   $name (already in album)"; skipped=$((skipped+1)); continue
  fi
  magick "$src" -auto-orient -colorspace sRGB -resize '2500x2500>' -strip -quality 85 "$out"
  echo "added  $(basename "$out")"; added=$((added+1))
done
echo "done: $added added, $skipped skipped"
