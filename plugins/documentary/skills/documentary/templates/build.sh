#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
if [ -n "$LIB" ]; then
  :
elif [ -n "$LEMO_OPUSCAR_HOME" ]; then
  LIB="$LEMO_OPUSCAR_HOME"
elif [ -f "$HERE/../../core/render/video.mjs" ]; then
  LIB=$(cd "$HERE/../.." && pwd)
else
  LIB="$HOME/lemo-opuscar"
fi
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB or LEMO_OPUSCAR_HOME to the Lemo-Opuscar library folder"; exit 1; }

PY="$LIB/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$LIB/.venv/bin/python"

SLUG="__SLUG__"
LANG="__LANG__"
POSTER_T="${POSTER_T:-4.0}"

cd "$LIB"
if [ -f "$HERE/lines.json" ]; then
  if [ "$LANG" = "hinglish" ]; then
    "$PY" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/out/voices"
  else
    "$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/out/voices"
    "$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/out/voices" --lang en
  fi
fi

if [ -f "$HERE/out/cues.json" ]; then
  "$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/$SLUG.srt"
fi

node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE" --size 3840x1646
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
"$PY" "$HERE/mix.py"
node core/render/video.mjs "$HERE" --size 3840x1646 --fps 30 --workers 4 --out "$HERE/out/video.mp4"
LEMO_COLOR=bt709 sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$SLUG.mp4" 30 2
node core/render/still.mjs "$HERE" "$POSTER_T" --size 1920x824 --out "$HERE/out" --prefix "poster_"
cp "$HERE/out/poster_${POSTER_T}.jpg" "$HERE/poster.jpg"
echo "Done: $HERE/$SLUG.mp4"
