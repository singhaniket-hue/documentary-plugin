# Audio Craft, Voice Alignment & Mandatory QC Gates

---

## 1. Two Voiceover Paths (Master Clock First)

Timing ALWAYS flows from the real audio waveform — never guess timestamps before voice alignment.

### Path A — User-Supplied Voiceover Recording
1. Keep the creator's original pacing and tail intact (never speed up or clip pauses).
2. Run `scripts/align_vo.py "<project_dir>" --vo "<path>" --cues "<cues_spec.json>" --fps 30`:
   - Resamples to 16 kHz mono for `faster-whisper` (`base.en` for English, `small` for Hinglish/Hindi/multilingual) to get word-level windows.
   - Snaps every named cue word to its true acoustic energy rise in the 48 kHz waveform (`±10 ms` accuracy).
   - Writes `timeline.json`, `timeline_data.js`, `cue-sheet.json`, `out/cues.json`, and exports `<slug>.srt`.
3. In `mix.py`, load the original recording directly (`soxr` HQ resample to 48 kHz if needed), apply gentle 75 Hz high-pass + light broadcast dynamics (`ratio 2.5–3.0`), and preserve its natural silence & ending tail.

### Path B — Generated Voiceover (When No Recording Exists)
1. Identify the narration language (**English** vs **Hinglish**) before writing `lines.json`:
   - **English (offline Kokoro):** `python3 "$ENG" tts lines.json out/voices` — `am_michael` (warm documentary American male), `bm_george` (refined British male), `af_bella` / `af_heart` (warm female). Spell out years & numbers in `text` (`"nineteen sixty-nine"`, `"five and a half billion"`); write standard digits in `sub`.
   - **Hinglish (online Microsoft `edge-tts`):** `python3 "$ENG" tts-edge lines.json out/voices` — NEVER use Kokoro for Hinglish (Kokoro is English-only and mangles Hindi phonemes). Cast natural Indian neural voices: `hi-IN-MadhurNeural` (authoritative warm Indian male), `hi-IN-SwaraNeural` (warm Indian female), or `en-IN-PrabhatNeural` / `en-IN-NeerjaNeural` (for English-heavy Hinglish). For `hi-IN-*Neural`, write Hindi words in natural Devanagari mixed with English words in Latin inside `text` for authentic cadence, and clean Romanized Hinglish in `sub` for `.srt`.
   - **Visual Language Invariant:** Even when narration is Hinglish, **100% of on-screen visuals, labels, map pins, hero words, and odometers remain strictly English only**. Map each English visual reveal directly onto the exact spoken Hinglish cue word in `cues_spec.json` (e.g. spoken `"crash"` → cursor extinguishes; spoken `"paanch"` / `"billion"` → `5.5 billion` locks).
   - Split key punchlines or dramatic pauses into separate clip IDs when clean air is needed; keep short single-letter sequences (`"L... O."`) inside a full sentence so TTS preserves natural prosody without cold-start glitches.
2. Run `python3 "$ENG" asr lines.json out/voices` (`--lang en` for English; `--model small --lang hi` or multilingual `--model small` for Hinglish, inspecting `words.json` + waveform peaks) until pronunciation is verified clean.
3. Run `scripts/align_vo.py "<project_dir>" --lines lines.json --cues cues_spec.json --fps 30 --lang <en|hinglish>` with directed breathing gaps (`LEAD` dict in `cues_spec.json`) including ≥2 deliberate silences (`1.5–1.9 s`).

---

## 2. Investigative Underscore & Tactile Foley (`mix.py`)

Match the tight, authoritative, dark-cinema audio profile of the reference documentary:

- **Voice bus:** 75 Hz high-pass, gentle compression (`thr=0.16, ratio=3.2–3.4`), normalized to `−17.2 dBFS` active RMS. Generates a smooth fast-attack / musical-release sidechain envelope ducking the music bed by `~7–8 dB` during active speech (`+10 to +12.5 dB` voice-over-music RMS delta).
- **Dark-room ambience bed:** Stereo-decorrelated warm low-passed room air (`70–520 Hz`, `~−43 dBFS`) continuous underneath dialogue so pauses never sound digitally dead. Add diegetic hums (e.g. CRT glass hum) that cut cleanly on story events.
- **Tactile procedural foley (100% driven by `events.json` / `window.EV`):**
  - `paper_slide`, `paper_settle`, `paper_slap`, `paper_glide`
  - `pin_lock` (metallic reticle lock), `signal_zip` (schematic trace pulse), `key_L`/`key_O` (relay clicks), `crt_crash` (dry power-off snap)
  - `wax_oval` / `pencil_under` / `wiki_stroke` (organic bandpassed graphite-on-paper tooth texture)
  - `year_roll` (low-pass warm cinema whoosh + decelerating mechanical flip-drum ticks)
  - `bar_slide` + `odometer_tick` (weighted bar friction + rapid mechanical counter ticks)
  - `arrow_trace` / `arrow_arrive`, `crane_air`, `scale_swell` (deep warm harmonic sub-resonance), `phone_chime` (pure quiet open-fifth glass bell)
- **Minimal investigative underscore (zero generic piano/strings!):**
  - Warm low-mid pulsing drone (`≥ 130 Hz` root + 2nd/3rd harmonics so small phone speakers hear it without sub-bass mud; keep `20–120 Hz` relative energy controlled).
  - Understated muted clockwork/tactical pulse during active investigation segments.
  - Real CC0 VCSL instruments via `core/audio/sampler.py` (`vibraphone_bowed`, `vibraphone`, `harp`, `hand_chimes`) convolved through subtle studio room reverb (`size=0.56, mix=0.26`).
  - **At least 2 real silences / near-silences** gated cleanly around the turn and before the emotional finale.
- **Mastering (`mux.sh`):** Always export with `LEMO_COLOR=bt709` and `grain = 2`, targeting **−14 LUFS** (`±1 LU`), true peak **≤ −1.0 dBTP**, AAC `48 kHz` stereo, `-movflags +faststart`.

---

## 3. Mandatory Evidence-Based QC Checklist

Never claim a gate passed without actually running it and recording its output. Run in order:

### Pre-Render Visual Gates (before 4K render)
1. `python3 "$ENG" events "<P>"` — confirm all sound cues exported cleanly.
2. `python3 "$ENG" readcheck "<P>" --size 3840x1646` — **must exit 0 (every text block passes dwell time)**.
3. Render & visually inspect every sheet directly using your image-viewing / file-reading tool:
   - `qa/hero_sheet.jpg` (`1280×548` per beat)
   - `qa/phone_360_sheet.jpg` (`360×154` exact phone-width beat stills — verify 1-second readability without reading the script!)
   - `qa/move_review_sheet.jpg` (`6 fps` strips of every major glide, paper drop, rolling year, and climax reveal)
4. Perform **one consolidated fix round** for anything spotted, then re-verify.

### Post-Render Master MP4 Gates
5. **`ffprobe` stream check:** H.264 progressive, exact `3840×1646` (or requested WxH), constant `30/1 fps`, `yuv420p`, `bt709` (`color_range=tv`), AAC `48000 Hz`, stereo, matching A/V durations.
6. **Fast-start atom check:** Verify `moov` appears before `mdat` in the first 64 KB of the MP4.
7. **Loudness check:** Record exact `mux.sh` `I` (LUFS), `LRA` (LU), and `Peak` (dBFS) — confirm `−15 ≤ I ≤ −13` and `Peak ≤ −1.0`.
8. **`blackdetect` check:** `ffmpeg -i <mp4> -vf "blackdetect=d=0.1:pix_th=0.08" -an -f null -` — must report **0 black segments**.
9. **Decoded frame inspection:** Extract actual frames from the finished MP4 (opening, every key spoken cue, enlarged map/globe frames, and the very last frame) into `qa/final_decoded_qa.jpg` and visually inspect to confirm BT.709 color, zero encoding glitches, borderless maps, and zero watermarks.
10. **Final-MP4 ASR check:** Decode the finished MP4's audio stream to 16 kHz mono and run `faster-whisper` to confirm complete narration intelligibility and zero A/V sync drift from first cue to last cue.
11. **`python3 "$ENG" clean-check "<P>"`:** Must exit 0 with zero LemoLab / Opus 5.5 references (keep any reference clips/transcripts in scratch outside `<P>`).
12. **Physical Playback (`PENDING_HUMAN_PHYSICAL`):** Always note clearly in delivery that real phone/speaker listening remains pending the user's physical review.
