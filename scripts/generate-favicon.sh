#!/bin/sh

set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
SOURCE="$ROOT_DIR/src/app/icon.svg"
OUTPUT="$ROOT_DIR/src/app/favicon.ico"
ICON_SIZES="256,128,64,48,32,16"

if [ ! -f "$SOURCE" ]; then
  printf 'Missing favicon source: %s\n' "$SOURCE" >&2
  exit 1
fi

if command -v magick >/dev/null 2>&1; then
  magick -background none "$SOURCE" -define "icon:auto-resize=$ICON_SIZES" "$OUTPUT"
elif command -v convert >/dev/null 2>&1; then
  convert -background none "$SOURCE" -define "icon:auto-resize=$ICON_SIZES" "$OUTPUT"
elif command -v rsvg-convert >/dev/null 2>&1 && command -v icotool >/dev/null 2>&1; then
  TEMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/circlelens-favicon.XXXXXX")
  trap 'rm -rf "$TEMP_DIR"' EXIT HUP INT TERM

  PNG_FILES=""
  for SIZE in 256 128 64 48 32 16; do
    PNG_FILE="$TEMP_DIR/favicon-$SIZE.png"
    rsvg-convert --width "$SIZE" --height "$SIZE" --output "$PNG_FILE" "$SOURCE"
    PNG_FILES="$PNG_FILES $PNG_FILE"
  done

  # Word splitting is intentional: icotool expects each generated PNG as an argument.
  # shellcheck disable=SC2086
  icotool --create --output="$OUTPUT" $PNG_FILES
else
  printf '%s\n' \
    'Unable to generate favicon.ico.' \
    'Install ImageMagick, or install both librsvg (rsvg-convert) and icoutils (icotool).' >&2
  exit 1
fi

printf 'Generated %s from %s\n' "$OUTPUT" "$SOURCE"
