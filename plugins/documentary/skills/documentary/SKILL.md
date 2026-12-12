---
name: documentary
description: >-
  Direct and produce single-take archival/editorial documentaries rendered entirely in code
  (WebGL2 + Canvas 2D via Lemo-Opuscar) in a prestige dark-teal tactical cartography and
  obsidian technical aesthetic — featuring real photos, documents, and video clips as physical
  objects on one continuous world, brushed-steel paperclips, vermilion crosshair reticles and
  curved strings, glowing node schematics, hand-drawn wax-pencil callouts, warm amber rolling-year
  transitions, luminous odometers, multi-plane optical DOF, 3D halftone dot-globes, velocity-weighted
  shutter motion blur, tactile foley, and investigative underscore, exported as 21:9 3840x1646
  30fps BT.709 MP4 (-14 LUFS). Use whenever the user asks to create a documentary, historical
  explainer, investigative short film, or single-take visual essay in the "Two Letters v2" style.
---

# Prestige Single-Take Documentary Skill

Produce cinema-grade, unbroken single-take documentaries over one continuous physical dark-teal cartographic and obsidian technical surface — combining real photos, scanned documents, video clips, and tactile motion graphics locked frame-accurately to narration.

All bundled references, scripts, and WebGL2/Canvas 2D engine templates live alongside this `SKILL.md` (referred to below as `<skill_dir>`). Rendering, TTS, ASR, audio sampling, and BT.709 mastering run cross-platform (macOS, Linux, and Windows) through the bundled Python runner `<skill_dir>/scripts/engine.py`, which automatically discovers or sparsely clones the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) render/audio core (`$LEMO_OPUSCAR_HOME`, current Lemo-Opuscar clone, or `~/lemo-opuscar`):

```bash
# macOS / Linux (or Git Bash):
ENG="<skill_dir>/scripts/engine.py"
python3 "$ENG" setup

# Windows PowerShell:
$ENG = "<skill_dir>\scripts\engine.py"
python $ENG setup
```

*(Examples below use `python3 "$ENG" ...`; on Windows PowerShell substitute `python $ENG ...`.)*

---

## 1. Mandatory Single-Round Intake (Before Building)

Never invent the script, invent facts, or guess missing media. On a new request, check what the user has already provided and ask **once** in a single concise message (skipping anything already answered) for:

1. **Script & Language:**
   - Do they have a finished narration script (paste or file path), or a topic/outline + key facts/dates/people to draft from?
   - **Identify narration language** (auto-detect from their script/prompt, or ask): **English** or **Hinglish** (conversational Romanized Hindi + English).
   - **Fixed visual rule:** Regardless of whether narration is in **English** or **Hinglish**, **ALL on-screen visuals, hero typography, map labels, schematics, odometers, and annotations are strictly in ENGLISH ONLY** (Latin script — never Devanagari or Hinglish text on screen).
2. **Visuals & Assets:** What real media should appear on screen — **photos**, **scanned documents/PDFs**, **video clips** (`.mp4`/`.mov`/`.webm`), **data/charts**, or **logos** (attach files, zip, or local folder path)? Note any archival rights/crop constraints and geographic locations to map.
3. **Audio & Voiceover:**
   - Does a **voiceover recording already exist** (attach or share path — used as the exact master clock), **or** should narration be **generated** (English via offline Kokoro `am_michael`/`bm_george`, or **Hinglish** via online Microsoft `edge-tts` Indian neural voices `hi-IN-MadhurNeural` / `hi-IN-SwaraNeural` / `en-IN-PrabhatNeural`)?
   - Confirm sound design: **(Recommended)** tactile foley + restrained dark investigative underscore ducked cleanly under voice (−14 LUFS), **or** voice + foley only, **or** voice only.
4. **Format, Review & Delivery (defaults stated upfront):**
   - Format: **21:9, `3840×1646`, `30 fps`** H.264 progressive `yuv420p` BT.709, AAC 48 kHz, fast-start, −14 LUFS, no burned-in subtitles (clean `.srt` exported alongside). Ask only if they want a different aspect ratio (e.g. 16:9 `1920×1080` or 9:16 vertical).
   - Review gate: whether to pause after showing the **beat table** (and/or 360 px hero beat stills) before running the full 4K render, or proceed straight to the final MP4 after internal QA.
   - Delivery target: local project folder (`<workspace>/<slug>/` or `<lemo_home>/films/<slug>/` when working inside a Lemo-Opuscar clone) and whether to also upload deliverables to cloud storage if connected (verify write access before rendering).

**Beat Table First:** Once the script and assets are known, present a concise **beat table** (`provisional time → narration → single hero on screen → permitted on-screen text → spoken cue & camera move`) and inspect actual pixel dimensions of every supplied photo/document/video before building. If the user asked to go straight to MP4 after confirming intake, proceed without extra pauses.

---

## 2. Core Storytelling & Visual System

Read [references/visual-system.md](./references/visual-system.md) before designing beats. The non-negotiable rules:

1. **One continuous unbroken world & camera:** Zero hard cuts and zero slide swaps. The camera glides, pulls back to reveal geography, pushes into details, and maintains a low continuous drift during holds (never dead-stops). Roll stays under `1°`.
2. **One hero per narration line:** Each beat spotlights ONE primary hero (photo, document, video clip, schematic, numeral, or device) while all neighboring objects dim and recede into dark-room geography.
3. **Never repeat spoken text & English-only visuals:** Show a phrase either on a real archival document OR as crisp **English-only** hero typography — never both, and never put Hinglish/Devanagari copy on screen even when narration is Hinglish. No lower thirds, no decorative corner dates, no fake filler body copy (background document prose is soft grey non-text bars or defocused veil).
4. **Phone-first readability:** Hero lettering must measure **≥ 24 px cap height at 360 px preview width** (`≥ 256 px` on a `3840 px` master) so a viewer reads it in under 1 second on a phone.
5. **Exact vocal-onset sync:** Every visual event (card settle, letter strike, schematic pulse, wax-pencil oval, underline, bar contraction, odometer lock, video clip start, message reveal) locks to `frame = round(onset_seconds * fps)` from the actual audio waveform.
6. **Signature aesthetic palette:** Deep tactical ocean-teal cartography (`#0D1B1D` / `#172B2E`, Natural Earth 1:50m physical coastlines ONLY — zero political borders), slate-obsidian technical stages (`#0A1214`, kept safely above `blackdetect` threshold), surgical **vermilion coral-red** single accent (`#E05242`), warm tungsten-amber temporal transitions (`#D9934E`), cool-neutral archival card stock (`#CFD3CE`) with 3D metallic paperclips & overhead lamp shading, optical background DOF, selective emissive bloom, and velocity-weighted shutter motion blur.

---

## 3. End-to-End Production Workflow

Read [references/engine-architecture.md](./references/engine-architecture.md) and [references/audio-and-qc.md](./references/audio-and-qc.md) when executing these steps:

### Step A — Scaffold Project & Prepare Assets
1. Check or bootstrap the render/audio engine:
   ```bash
   python3 "$ENG" status
   # If any required tier is missing (core, voice, music):
   python3 "$ENG" deps voice music
   ```
2. Scaffold a new project folder `<project_dir>` (inside `<workspace>/<slug>` or `films/<slug>` when standing in a Lemo-Opuscar clone):
   ```bash
   python3 "$ENG" py "<skill_dir>/scripts/scaffold_doc.py" "<project_dir>" --title "<Film Title>" --lang "<en|hinglish>"
   ```
   This copies starter engine templates (`index.html`, `camera.js`, `surfaces.js`, `graphics.js`, `renderer.js`, `mix.py`, `build.sh`) and self-hosts all 6 OFL Google Fonts (`Cinzel`, `Cormorant Garamond`, `Newsreader`, `IBM Plex Mono`, `Courier Prime`, `Inter`) into `<project_dir>/fonts/`.
3. Copy user media into `<project_dir>/assets/` (keep original archival files pristine!) and run media prep + map generation:
   ```bash
   python3 "$ENG" py "<skill_dir>/scripts/prep_media.py" "<project_dir>" --fps 30 --regions "<name:lon0,lon1,lat0,lat1>" --globe
   ```
   - Inspects pixel dimensions of all photos/scans (warns if low-res so you avoid over-zooming faces).
   - Extracts any user **video clips** (`.mp4`/`.mov`/`.webm`) into deterministic 30 fps numbered JPEG sequences (`assets/clips/<stem>/f_0001.jpg`) and writes `assets/media_manifest.json` so parallel Chromium workers render video frames deterministically with zero seek glitches.
   - Generates `<project_dir>/map_data.js` from **Natural Earth 1:50m Physical Land** (CC0 / Public Domain, coastlines only — zero political borders!) plus a 1,788-dot 3D Earth point cloud if `--globe` is passed.
4. Write `<project_dir>/TREATMENT.md` (3 candidate structures + chosen one, arc, shot list, cue map, sound table) and `<project_dir>/FACTS.md` (historical/factual sources and asset rights ledger).

### Step B — Lock Audio Master Clock (Existing VO or Generated TTS)
- **Option 1 — User provided an existing voiceover file** (`voice.wav` / `.mp3` / `.m4a`):
  1. Copy into `<project_dir>/assets/vo_source.<ext>` and define `<project_dir>/cues_spec.json` naming the cue words to snap.
  2. Run:
     ```bash
     python3 "$ENG" py "<skill_dir>/scripts/align_vo.py" "<project_dir>" --vo "<project_dir>/assets/vo_source.<ext>" --cues "<project_dir>/cues_spec.json" --fps 30 --lang "<en|hinglish>"
     ```
     This transcribes with `faster-whisper`, snaps every target word to its true acoustic waveform onset (`±10 ms`), preserves the creator's exact pace and tail, and writes `timeline.json`, `timeline_data.js`, `cue-sheet.json`, `out/cues.json`, and `<slug>.srt`.
- **Option 2 — Voiceover needs to be generated:**
  1. Write `<project_dir>/lines.json`:
     - **English:** Use offline Kokoro (`python3 "$ENG" tts "<project_dir>/lines.json" "<project_dir>/out/voices"`, e.g. `am_michael`, `bm_george`, `af_bella`), spelling numbers out in `text` and using digits in `sub`.
     - **Hinglish:** Never use Kokoro for Hindi words (it mispronounces them). Use online `edge-tts` (`python3 "$ENG" tts-edge "<project_dir>/lines.json" "<project_dir>/out/voices"` with `hi-IN-MadhurNeural` / `hi-IN-SwaraNeural` for natural Hindi-cadence Hinglish, or `en-IN-PrabhatNeural` / `en-IN-NeerjaNeural` for English-dominant Hinglish). In `lines.json`, write natural Devanagari for Hindi words + English words in Latin (`"October 1969 में UCLA पर, Charley Kline बैठते हैं..."`) in `text` so `edge-tts` nails authentic Indian pronunciation, while keeping clean Romanized Hinglish (or English) in `sub` for `.srt` — and keep **100% of on-screen visuals in English only**!
  2. Verify every single line with `python3 "$ENG" asr` (`--lang en` for English, or `--model small --lang auto` for Hinglish) until **0 mismatches** (or inspect `words.json` + waveform if Whisper transliterates a Hinglish loanword differently).
  3. Run:
     ```bash
     python3 "$ENG" py "<skill_dir>/scripts/align_vo.py" "<project_dir>" --lines "<project_dir>/lines.json" --cues "<project_dir>/cues_spec.json" --fps 30 --lang "<en|hinglish>"
     ```
  4. Export subtitles:
     ```bash
     python3 "$ENG" srt "<project_dir>/out/cues.json" "<project_dir>/<slug>.srt"
     ```

### Step C — Build the Single-Take World & Camera
Customize the scaffolded files in `<project_dir>` for the user's specific story:
1. **`camera.js`:** Place all physical objects along one continuous horizontal/curved bench coordinate system (negative `y` goes up), define exact UV focal points for archival scans, author C¹-continuous Hermite waypoints with non-zero hold drift tangents, subtle `<1°` roll, lighting pool + obsidian/amber/DOF mood track (`lightAt(t)`), and `heroWeights(t)`.
2. **`surfaces.js`:** Mount user photos in archival Polaroid/darkroom cards with 3D metallic paperclips & red tack pins, veil non-hero rows on scanned documents while optically smoothing fragile handwriting, build editorial cards, and bind any user video clips via `createVideoPlateRenderer(manifestEntry)` for deterministic frame playback on physical monitor/film frames.
3. **`graphics.js`:** Author story-specific tactical reticles, curved vermilion strings, dashed routes, glowing node schematics (`kf05` grammar), hand-drawn wax-pencil loops (`kf03`), warm amber rolling-year reels (exact mechanical carry math), luminous vermilion odometers, multi-plane blurred background cards (`kf11`), rotating 3D dot-Earth (`kf12`), and the subtle bottom timeline ruler.
4. **`index.html`:** Populate `window.EV` with exact cue-locked foley events and `window.TEXTS(t)` with exact world-projected bounding boxes for every permitted on-screen text block.

### Step D — Mandatory Pre-Render Visual QA (Before Full 4K Export!)
Run all checks and **visually inspect every output image directly using your image-viewing / file-reading tool**:
1. `python3 "$ENG" events "<project_dir>"`
2. `python3 "$ENG" readcheck "<project_dir>" --size 3840x1646` — **must exit 0 (every text item passes dwell time!)**.
3. Render **all hero beat stills** at `1280×548` + exact **`360×154` phone-readability beat stills** + **6 fps camera-move & transition strips**, tile with `python3 "$ENG" sheet`, and visually audit every sheet:
   - Cover the transcript: is every beat's single hero unmistakable within 1 second at 360 px width?
   - Check zero crossed strings over faces, zero clipped paper edges, zero blown-out white paper bloom, zero accidental text overlap, zero blackout gaps, and exact mechanical digit carry on rolling years/odometers.
4. Fix everything caught before launching the 4K render.

### Step E — Audio Mix, 4K Render, Final QC & Delivery
1. Customize `<project_dir>/mix.py` (driving all foley from `events.json`, balancing voice `+10 to +12 dB` above ducked dark investigative underscore + VCSL CC0 instruments, including ≥2 dramatic silences, keeping 20–120 Hz music energy controlled), fetch needed VCSL samples (`python3 "$ENG" sampler --need "<project_dir>/mix.py"`), and run `python3 "$ENG" py "<project_dir>/mix.py"`.
2. Render 4K master video & BT.709 mux (`engine.py mux` defaults `LEMO_COLOR=bt709`):
   ```bash
   python3 "$ENG" video "<project_dir>" --size 3840x1646 --fps 30 --workers 4 --out "<project_dir>/out/video.mp4"
   python3 "$ENG" mux "<project_dir>/out/video.mp4" "<project_dir>/out/mix.wav" "<project_dir>/<slug>.mp4" 30 2
   ```
3. Render `poster.jpg` (`1920×824`, even dimensions!) from the signature visual moment.
4. Run **final evidence-backed QC** on the encoded MP4 (details in [references/audio-and-qc.md](./references/audio-and-qc.md)):
   - `ffprobe`: confirm H.264 progressive, `3840×1646`, constant `30/1 fps`, `yuv420p`, `bt709`, AAC `48000 Hz`, fast-start (`moov` before `mdat`), matching A/V duration.
   - `mux.sh` loudness: confirm `−14 ± 1 LUFS` and true peak `≤ −1.0 dBTP`.
   - `ffmpeg blackdetect` (`d=0.1:pix_th=0.08`): confirm **0 black frames**.
   - Decode key cue frames + very last frame + enlarged map/globe frames directly from the finished MP4 and visually inspect the contact sheet.
   - Re-transcribe finished MP4 audio with `faster-whisper` to confirm zero A/V drift and clean intelligibility.
   - `python3 "$ENG" clean-check "<project_dir>"`: confirm **0** forbidden LemoLab / Opus references.
5. Deliver `<slug>.mp4`, `poster.jpg`, `<slug>.srt`, `cue-sheet.json`, `TREATMENT.md`, `FACTS.md`, `CREDITS`, `build.sh`, and `qa/` sheets locally (and upload if requested), clearly noting `PENDING_HUMAN_PHYSICAL` for real speaker/phone review and reminding the user of rights responsibility for supplied assets.
