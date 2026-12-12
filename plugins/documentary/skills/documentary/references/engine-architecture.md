# Technical Engine Architecture — Single-Take WebGL2 + Canvas 2D

The documentary engine achieves ~35–45 ms per 4K frame (rendering a full 90 s `3840×1646 @ 30 fps` film in ~100–120 seconds across 4 GPU workers via `core/render/video.mjs`) by pairing a hardware WebGL2 3D perspective world plane with high-DPI deterministic Canvas 2D layers.

---

## 1. Three-Pass GPU Render Pipeline (`renderer.js`)

```text
[Pass 1A: World Scene (1 sample calm / 7 Hann-weighted shutter samples moving)]
   ├── Infinite matte dark-teal / obsidian bench plane (world-locked procedural grain + fold)
   ├── Embedded Natural Earth 1:50m regional coastline decals (anisotropic mipmaps)
   ├── Back Canvas2D Layer (multi-plane Z-stack blurred cards, rotating 3D halftone Earth)
   └── Physical Grounded Quads (directional height-dependent contact shadows -> Polaroids,
       archival scans, editorial sheets, deterministic video monitor plates, devices)
              │
[Pass 1B: Optional GPU Optical Background DOF Blur (when light.dof > 0.01)]
   └── Quarter/third-res separable Gaussian blur blended cleanly behind foreground focus
              │
[Pass 1C: Razor-Sharp Foreground Canvas2D Layer]
   └── World-projected reticles, curved strings, glowing node schematics, red wax-pencil loops,
       warm amber rolling-year reels, vermilion odometers, monumental type, timeline ruler
              │
[Pass 2: Quarter-Res Selective Emissive Bloom]
   └── Extracts ONLY vermilion signal traces, amber glow, phosphor light, and hot white nodes
       (matte archival paper never blows out!) -> 9-tap separable Gaussian blur
              │
[Pass 3: Final Optical Composite]
   └── Additive restrained bloom (0.28) + gentle filmic shoulder + cinematic edge vignette
       (per-frame living film grain added later in mux.sh via ffmpeg noise=c0s=2:allf=t)
```

---

## 2. Exact Shared Perspective Projection (`camera.js` ↔ GLSL)

Both `camera.js` (`worldToScreen()`) and `renderer.js` (`projectWorld()` in GLSL) use identical math so every vector line, reticle, wax-pencil loop, and `window.TEXTS(t)` bounding box locks pixel-for-pixel onto 3D world quads:

- World convention: `+x` right, `+y` **down** (negative `y` goes up), `+z` height above the bench toward camera.
- Subtle forward camera pitch (`pitch ≈ 0.068 rad` ≈ `3.9°`) gives genuine physical tabletop perspective depth without keystone distortion.
- Camera eye is shifted back by `(+0, +z*sin(pitch), +z*cos(pitch))` so optical center hits `(cam.x, cam.y, 0)` cleanly.
- `FOV_Y = 34°` (telephoto-macro rostrum prime feel).

### C¹-Continuous Shared-Tangent Hermite Camera
- Never interpolate beats with linear segments or zero-velocity pauses (which read as robotic stops).
- Every waypoint stores `{ t, x, y, w, roll, vx, vy, vw, vr }`:
  - During **holds**, set gentle positive drift velocities (`vx ≈ 0.006..0.016`, `vw ≈ -0.008..+0.012`) toward the next hero so the camera breathes like a filmed optical bench.
  - During **travel**, place a midpoint pull-back knot (`w` wider by `25–60%`) with matched velocity tangent so the camera smoothly pulls up, glides over physical geography, and dives cleanly ahead of the next vocal cue.
  - Keep roll strictly `|roll| < 1°` (`±0.014 rad`).
  - Add tiny deterministic multi-sine handheld breath (`amp ≈ 0.0014 * wView`) — zero `Math.random()`.

### Velocity-Weighted 7-Sample Shutter Motion Blur
- Compute `spd = cameraSpeed(t)` (normalized view-widths/second) + check active paper drops (`dropping`).
- Calm holds (`spd ≤ 0.16 && !dropping`): **1 single sample** → archival ink & typography stay **100% tack-sharp**.
- Fast travel or paper drops: **7 Hann-weighted temporal sub-samples** across `t ± 0.52 / (2 * fps)` accumulated in `RGBA16F` FBO (auto-fallback to `RGBA8`).

---

## 3. Deterministic Video Clips on the Bench (`prep_media.py` + `surfaces.js`)

Headless Chrome `<video>` decoding is asynchronous and breaks determinism across parallel render workers. Instead:

1. `scripts/prep_media.py` automatically probes every video in `assets/` (`.mp4`, `.mov`, `.webm`, `.mkv`) via `ffprobe` and extracts a crisp numbered JPEG sequence into `assets/clips/<stem>/f_0001.jpg` at the project's target `fps` (default 30 fps, max width 1280 px so GPU uploads stay <1 ms) and records `{ stem, fps, frames, width, height, duration }` in `assets/media_manifest.json`.
2. In `surfaces.js`, `createVideoPlateRenderer(entry, opts)` preloads the clip's frames cleanly before `window.READY = true` (or loads lazily for very long clips with an awaited frame cache) and draws frame `idx = clamp(Math.floor((t - tStart) * entry.fps), 0, frames - 1)` inside a sleek dark-glass monitor bezel or archival film border with overhead glass catchlight and cast shadow!
3. Because every frame is indexed purely by `t`, parallel workers (`--workers 4`) render identical frames in any order with zero glitches.
4. Optional clip audio: if the user wants original audio from a video clip mixed in (e.g. an archival speech or ambient clip), `prep_media.py` also extracts `assets/clips/<stem>/audio.wav` (48 kHz mono/stereo) so `mix.py` can place and duck it on the exact timeline!

---

## 4. Mechanical Odometer Carry Math (No Off-By-One Bugs!)

When rolling a multi-digit year (e.g. `1969 → 1989`):
- Compute `yOff = val - 1900.0` (`69.0 → 89.0`).
- `tensInt = Math.floor(yOff / 10)`, `onesMod = yOff - tensInt * 10`.
- `carry = ss(clamp((onesMod - 9.2) / 0.8, 0, 1))` — the tens wheel stays parked on `tensInt` until the ones wheel crosses `9.2 → 10.0`!
- Thus `1969.0` renders exact `tens=6.0, ones=9.0` (`1969`) and `1989.0` renders exact `tens=8.0, ones=9.0` (`1989`).

---

## 5. Preventing `blackdetect` False Positives in Dark Aesthetics

In dark obsidian schematic scenes, pure `#030506` backgrounds trip `ffmpeg blackdetect=d=0.1:pix_th=0.08` between heroes. Keep the obsidian shader floor at `vec3(0.028, 0.044, 0.048)` (visually rich deep slate-obsidian `#0A1214`), keep vignette falloff ≤ `0.46`, and keep subtle bench grain / fold / architectural grid hairlines alive during transitions so zero frames ever drop to black.
