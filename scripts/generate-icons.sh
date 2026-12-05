#!/bin/sh

set -eu

ROOT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SOURCE="$ROOT_DIR/src/app/icon.svg"
ICONS="$ROOT_DIR/public/icons"
TILE="#050505"

if command -v magick >/dev/null 2>&1; then
  IM=magick
elif command -v convert >/dev/null 2>&1; then
  IM=convert
else
  printf 'Install ImageMagick to generate icons.\n' >&2
  exit 1
fi

# Arguments: size, logo size as a share of the tile, corner radius as a share of the tile, output.
tile() {
  LOGO=$(($1 * $2 / 100))
  RADIUS=$(($1 * $3 / 100))
  EDGE=$(($1 - 1))
  SHAPE="roundrectangle 0,0,$EDGE,$EDGE,$RADIUS,$RADIUS"
  [ "$RADIUS" -eq 0 ] && SHAPE="rectangle 0,0,$EDGE,$EDGE"
  "$IM" -size "${1}x${1}" xc:none -fill "$TILE" -draw "$SHAPE" \
    \( -background none -density 1536 "$SOURCE" -resize "${LOGO}x${LOGO}" \) \
    -gravity center -composite -strip -depth 8 "$4"
}

mkdir -p "$ICONS"
"$IM" -background none "$SOURCE" -define icon:auto-resize=256,128,64,48,32,16 "$ROOT_DIR/src/app/favicon.ico"
tile 192 100 22 "$ICONS/icon-192.png"
tile 512 100 22 "$ICONS/icon-512.png"
tile 512 80 0 "$ICONS/maskable-512.png"
tile 180 90 0 "$ROOT_DIR/src/app/apple-icon.png"

printf 'Generated favicon and app icons from %s\n' "$SOURCE"
