# Visual System & Art Direction — Prestige Single-Take Documentary

This design system codifies the visual grammar validated in *Two Letters (v2)* and benchmarked against high-craft investigative single-take documentaries.

---

## 1. Color System (Strict Discipline)

| Role | Exact Hex | Usage |
|---|---|---|
| **Tactical Ocean Teal** | `#0D1B1D` / `#132224` | Primary world plane during geographic, map, and archival-card beats |
| **Landmass Slate-Teal** | `#172B2E` → `#20383C` | Natural Earth physical land fills with delicate coastal hairline `#54868C` (34% alpha) |
| **Slate-Obsidian Technical** | `#0A1214` (shader base `vec3(0.028, 0.044, 0.048)`) | Schematics, odometers, multi-plane DOF cards, 3D dot-globes — dark & moody without ever tripping `blackdetect` |
| **Single Signal Accent (Vermilion)** | `#E05242` / `#FF6A57` (glow) | Map crosshair reticles, curved strings, dashed routes, tack pins, live schematic pulses, wax-pencil circles/underlines, vertical KPI accent rules, luminous odometers, finale punctuation period, bottom timeline tick |
| **Warm Temporal Glow (Amber)** | `#9E6C3B` → `#E8A860` | Reserved strictly for temporal jump transitions (rolling years across decades) |
| **Archival Card Stock** | `#CFD3CE` / `#CFD1CB` | Polaroid mounts, editorial sheets, archival scans — shaded with an overhead radial lamp gradient (brighter center-left, rich darkened corners) |
| **Primary Display Ink / Text** | `#EFF3F5` (on dark), `#141718` (on paper) | Crisp off-white / deep graphite — never garish `#FFFFFF` over `#000000` |
| **Restrained Phosphor (Optional)** | `#6AE49C` / `#B8F7D0` | Used only for diegetic vintage terminal / CRT hardware beats |

**Never:** No sepia/vintage filters, no halftone newsprint noise overlays, no rainbow palettes, no neon cyan/magenta tech-slop gradients.

---

## 2. Typography Triad (Self-Hosted OFL in `fonts/` — English Only)

> **Language Rule:** Even when the voiceover is recorded or generated in **Hinglish**, **every on-screen word, hero headline, map reticle, schematic header, odometer unit, and annotation MUST be in English only** (clean Latin typography). Never mix Devanagari or Romanized Hindi onto the visual canvas.

1. **Classical Roman Lining Serif (`Cinzel 400` + `Cormorant Garamond 400`):**
   - Reserved for temporal milestone years (`1 9 6 9`, `1 9 8 9`) flanked by delicate horizontal rules and conceptual finale words. Always use lining numerals (`Cinzel`) for rolling years so digits align cleanly on one capline and baseline.
2. **Editorial Serif (`Newsreader 600/700`):**
   - Reserved for authoritative print headlines (`Baloney.`), encyclopedia/book titles (`Wikipedia`), and pull quotes. Pair key punchlines with a single vermilion period (`.`) or a thin vertical 1 px vermilion editorial rule on the left edge.
3. **Clean Technical Monospace & Sans (`IBM Plex Mono 500/600`, `Inter 500/600`, `Courier Prime 400`):**
   - `IBM Plex Mono`: wide-tracked map labels (`U C L A`, `G E N E V A · C E R N`), schematic column headers, luminous tabular odometers (`−78%`), diegetic terminals (`LO`), and the tiny bottom timeline year.
   - `Inter`: monumental clean figures (`5.5 billion`) and modern UI glass (`Home safe.`).
   - `Courier Prime`: diegetic typewriter text if an original typed slip is required.

### Readability Floors
- **Phone test:** Hero lettering must achieve **≥ 24 px cap height at 360 px preview width** (`≥ 256 px` cap height on a `3840×1646` canvas).
- **Zero oversized tiny UI on preview:** Never apply a hard `Math.max(13, ...)` floor to tiny HUD elements (like the bottom timeline year) or they will balloon on 360 px previews — scale purely from `H / 1646`.

---

## 3. Physical Artifact Craft

### Archival Photographs (Polaroid / Darkroom Cards)
- Mount real photos inside cool-neutral archival card stock (`#CFD3CE`) with subtle tactile paper grain (`addPaperGrain`) and an overhead studio lamp radial gradient.
- Match the card aspect ratio cleanly to the photo's natural aspect (tight archival print border, never leaving awkward empty half-cards).
- Add a realistic **brushed-steel 3D paperclip** gripping the top-left edge (multi-pass: soft blurred offset shadow → dark steel edge → metallic linear gradient → crisp specular wire highlight).
- Place the glossy **vermilion tack pin** on the border edge facing the target reticle (e.g. top-right when the reticle sits to the right) so the curved vermilion bezier string arcs over open map ocean and **never crosses over faces or other reticles**.
- Avoid digital zooming into low-resolution faces (`≤ 1.5` screen px per source px on weak scans).

### Real Scanned Documents
- Keep original archival files in `assets/` 100% untouched.
- Warm/tone raw 1-bit scans onto realistic archival paper (`#CFD1CB`) using `multiply` blending over paper fiber grain.
- **Veil non-hero prose (Rule 3):** Softly blur & dim surrounding rows/paragraphs into dark-teal shadow so only the one spoken line reads sharply.
- **Optical restoration of small/jagged scanned handwriting:** Upscale the handwriting crop `1.5–2×`, apply gentle `1.25 px` Gaussian melt to erase 1-bit pixel staircases, then apply a smooth sigmoid graphite ink curve to recover velvety, authentic pencil strokes without ever faking handwriting.
- **Hand-drawn wax-pencil annotations:** Animate slightly imperfect multi-harmonic red ovals (`drawWaxOval`) and hand-waved underlines synced directly to the spoken cue word.

### Video Clips on the World Surface
- Mount user video clips inside tactile **anodized dark-glass monitor bezels** or **archival 16 mm/35 mm film print plates** lying on the bench with cast contact shadows, subtle overhead glass catchlight, and optional thin vermilion frame/timecode accent — never pasted raw full-screen as a hard cut!

---

## 4. Signature Visual Moves (Use Sparingly — 1 Move per Major Turn)

1. **Tactical Map & Crosshair Reticle:** Pulsing concentric red circles + 4 angled crosshair ticks + hot white-red core + curved bezier string from pinned card + thick dashed red route line.
2. **Glowing 5-Stage Node Schematic:** Gossamer architectural columns, hollow circular nodes, subtle web routing wires, and blazing vermilion-orange signal traces lighting pure-white pin nodes on exact vocal beats (or snapping mid-wire on a failure/crash).
3. **Warm Amber Rolling-Year Temporal Leap:** GPU optical background DOF blurs/dims the world (`dof ≈ 0.78`) while a warm tungsten-amber radial spotlight blooms behind `Cinzel` lining numerals mechanically rolling digit-by-digit with exact odometer carry math and vertical motion-blur echoes.
4. **Obsidian Endpoints Telemetry + Glowing Vermilion Odometer:** Honest endpoints-only bar (crisp hairline 100% outline + contracting solid bar + faint crimson loss void) paired with huge blooming vermilion tabular numerals.
5. **Multi-Plane Z-Stack DOF River:** 3 depth layers of softly blurred archival note cards (soft grey non-text bars + vermilion accent edge on cards crossing a central hairline) drifting quietly behind a razor-sharp foreground editorial sheet.
6. **Rotating 3D Halftone Dot-Matrix Globe:** 1,788 physical Natural Earth 1:50m land points projected onto a rotating 3D sphere (recessed teal back hemisphere, crisp facing-scaled ivory front dots, pulsing vermilion hub dots + curved fiber arcs) behind monumental foreground typography.
7. **Persistent Subtle Timeline Ruler:** Razor-thin 1 px horizontal line at `y = 93.8%` with tiny milestone dots and one vermilion T-tick holding flat on each beat's year, fading cleanly away before the intimate finale.

---

## 5. Map & Geography Compliance
- **Coastlines only, zero political borders** unless the story explicitly requires borders (in which case follow full standard-map compliance).
- Always use **Natural Earth 1:50m Physical Land** (Public Domain / CC0) and inspect every map/globe shot enlarged before delivery.
