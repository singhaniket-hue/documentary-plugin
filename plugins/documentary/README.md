# Documentary Plugin

Produces prestige, unbroken single-take documentaries rendered in code (WebGL2 + Canvas 2D via [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar)) in the *Two Letters (v2)* dark-teal tactical cartography and slate-obsidian technical aesthetic.

## Highlights

- **Single-round intake:** Collects your script (or topic/facts), narration language (**English** or **Hinglish**), visual assets (photos, scans, PDFs, video clips), and whether voiceover already exists or should be generated.
- **English-only visual invariant:** Even when narration is in Hinglish, all on-screen typography, map labels, schematics, odometers, and annotations remain strictly in English.
- **Real physical media:** Archival Polaroids with 3D brushed-steel paperclips and tack pins, optically smoothed scanned handwriting, deterministic frame-sequence video monitor plates, and borderless Natural Earth 1:50m maps + 3D halftone dot-globes.
- **Broadcast mastering & QC:** 21:9 `3840×1646`, `30 fps`, progressive H.264 `yuv420p` BT.709, AAC 48 kHz, fast-start, tactile foley + dark investigative underscore mastered to `−14 LUFS`, verified with pre-render `readcheck` / 360 px phone sheets and post-render `ffprobe` / `blackdetect` / final-MP4 ASR checks.

## Contents

- `skills/documentary/SKILL.md` — end-to-end production runbook
- `skills/documentary/references/` — visual system, WebGL2 engine architecture, and audio/QC standards
- `skills/documentary/scripts/` — `engine.py` (cross-platform Lemo-Opuscar runner), `scaffold_doc.py`, `prep_media.py`, `align_vo.py`
- `skills/documentary/templates/` — starter WebGL2/Canvas 2D renderer, camera rig, surfaces, graphics library, mixer, and `build.sh`
