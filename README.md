# Documentary Plugin

A cross-agent plugin for **OpenAI Codex**, **Claude Code**, and **Google Antigravity** that directs and produces prestige, unbroken single-take archival/editorial documentaries rendered entirely in code (WebGL2 + Canvas 2D via [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar)) in the *Two Letters (v2)* dark-teal tactical cartography and slate-obsidian technical aesthetic.

---

## Install

### Google Antigravity (`agy`)

```bash
# Install directly from GitHub
agy plugin install https://github.com/singhaniket-hue/documentary-plugin/tree/main/plugins/documentary

# Or clone and install from local directory
git clone https://github.com/singhaniket-hue/documentary-plugin.git
agy plugin install ./documentary-plugin/plugins/documentary
```

Verify with `agy plugin list` (or validate directly via `agy plugin validate --strict https://github.com/singhaniket-hue/documentary-plugin/tree/main/plugins/documentary`).

### Claude Code (`claude`)

```bash
claude plugin marketplace add singhaniket-hue/documentary-plugin
claude plugin install documentary@documentary-plugin
```

*(Or interactively inside Claude Code: `/plugin marketplace add singhaniket-hue/documentary-plugin` then `/plugin install documentary@documentary-plugin`.)*

### OpenAI Codex (`codex`)

```bash
codex plugin marketplace add singhaniket-hue/documentary-plugin
codex plugin add documentary@documentary-plugin
```

Verify with `codex plugin list --marketplace documentary-plugin`.

---

## Prerequisites & Engine Setup

Rendering, TTS, Whisper alignment, VCSL audio sampling, and BT.709 loudness mastering use the open-source [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) core tools alongside:

- **Git** (on Windows, Git for Windows also provides Git Bash `sh.exe`)
- **Node.js 20+**
- **FFmpeg 7+** (`ffmpeg` and `ffprobe` on `PATH`)
- **Python 3.11–3.13** (or [`uv`](https://docs.astral.sh/uv/))

The bundled cross-platform runner (`plugins/documentary/skills/documentary/scripts/engine.py`) automatically discovers an existing checkout (`$LEMO_OPUSCAR_HOME`, `$LIB`, current Lemo-Opuscar git clone, or `~/lemo-opuscar`) or sparsely clones it on first run:

```bash
# Bootstrap Lemo-Opuscar core and check tool readiness
python3 plugins/documentary/skills/documentary/scripts/engine.py setup

# Install Playwright headless Chromium + Python core, voice (Kokoro/edge-tts/faster-whisper), and music tiers
python3 plugins/documentary/skills/documentary/scripts/engine.py deps voice music
```

If you already keep Lemo-Opuscar in a custom directory, point the plugin to it via environment variable:

```bash
# macOS / Linux
export LEMO_OPUSCAR_HOME=/path/to/lemo-opuscar

# Windows PowerShell
$env:LEMO_OPUSCAR_HOME = "C:\path\to\lemo-opuscar"
```

---

## Highlights

- **Single-round intake:** Collects your script (or topic/facts), narration language (**English** or **Hinglish**), visual assets (photos, scans, PDFs, video clips), and whether voiceover already exists or should be generated.
- **English-only visual invariant:** Even when narration is in Hinglish, all on-screen typography, map labels, schematics, odometers, and annotations remain strictly in English.
- **Real physical media:** Archival Polaroids with 3D brushed-steel paperclips and tack pins, optically smoothed scanned handwriting, deterministic frame-sequence video monitor plates, and borderless Natural Earth 1:50m maps + 3D halftone dot-globes.
- **Broadcast mastering & QC:** 21:9 `3840×1646`, `30 fps`, progressive H.264 `yuv420p` BT.709, AAC 48 kHz, fast-start, tactile foley + dark investigative underscore mastered to `−14 LUFS`, verified with pre-render `readcheck` / 360 px phone sheets and post-render `ffprobe` / `blackdetect` / final-MP4 ASR checks.

---

## Repository Layout

Single source of truth under `plugins/documentary/` with zero file duplication across all three agent harnesses:

```text
documentary-plugin/
├── .claude-plugin/
│   └── marketplace.json                # Claude Code marketplace catalog
├── .agents/
│   └── plugins/
│       └── marketplace.json            # OpenAI Codex marketplace catalog
└── plugins/
    └── documentary/
        ├── plugin.json                 # Google Antigravity plugin manifest
        ├── .claude-plugin/
        │   └── plugin.json             # Claude Code plugin manifest
        ├── .codex-plugin/
        │   └── plugin.json             # OpenAI Codex plugin manifest
        ├── assets/
        │   └── logo.svg                # Plugin icon (Antigravity & Codex)
        ├── README.md                   # In-plugin overview
        └── skills/
            └── documentary/
                ├── SKILL.md            # End-to-end production runbook
                ├── references/         # Visual system, WebGL2 engine, audio & QC guides
                ├── scripts/            # engine.py, scaffold_doc.py, prep_media.py, align_vo.py
                └── templates/          # WebGL2/Canvas 2D renderer, camera, surfaces, graphics, mix.py, build.sh
```

---

## Credits & Third-Party Assets

- **Render & Audio Engine:** [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) (`core/` tools)
- **Cartography:** Natural Earth 1:50m Physical Land (Public Domain / CC0)
- **Typography:** Self-hosted OFL Google Fonts (`Cinzel`, `Cormorant Garamond`, `Newsreader`, `IBM Plex Mono`, `Courier Prime`, `Inter`)
- **Acoustic Samples:** Versilian Community Sample Library (VCSL, CC0) via Lemo-Opuscar's sampler
