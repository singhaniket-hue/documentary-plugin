// Reusable Prestige Documentary Motion Graphics Library (English-only visual typography!)
// Exports every validated signature move: reticles, bezier strings, wax-pencil callouts,
// glowing node schematics, warm amber rolling-year reels (exact carry math), luminous vermilion
// odometers, multi-plane blurred DOF cards, 3D halftone dot-Earth, monumental figures, and timeline ruler.
import { clamp, ss, lerp, mulberry } from '/core/lib.js';
import { TL } from './timeline_data.js';
import { OBJ, worldToScreen } from './camera.js';

export const RED = '#E05242';
export const RED_BRIGHT = '#FF6A57';
export const IVORY = '#EFF3F5';

// 1. Tactical Crosshair Map Reticle (English wide-tracked label)
export function drawReticle(ctx, x, y, r, alpha, pulse = 0, label = '', align = 'right') {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const pr = r * (1.0 + pulse * 1.4);
  ctx.strokeStyle = `rgba(224, 82, 66, ${(1 - pulse) * 0.45})`;
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 82, 66, 0.78)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 82, 66, 0.42)';
  ctx.lineWidth = Math.max(1.0, r * 0.05);
  ctx.beginPath(); ctx.arc(x, y, r * 0.56, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(224, 82, 66, 0.65)';
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI * 0.5 + 0.35;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68);
    ctx.lineTo(x + Math.cos(a) * r * 1.42, y + Math.sin(a) * r * 1.42);
    ctx.stroke();
  }

  ctx.shadowColor = 'rgba(224, 82, 66, 0.85)';
  ctx.shadowBlur = r * 0.75;
  ctx.fillStyle = RED_BRIGHT;
  ctx.beginPath(); ctx.arc(x, y, r * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFEAE6';
  ctx.beginPath(); ctx.arc(x, y, r * 0.11, 0, Math.PI * 2); ctx.fill();

  if (label) {
    const fs = Math.max(4, r * 1.05);
    ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = RED;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align === 'right' ? 'left' : 'right';
    const gap = r * 1.65;
    const lx = align === 'right' ? x + gap : x - gap;
    ctx.fillText(label.split('').join('\u200A'), lx, y);
  }
  ctx.restore();
}

// 2. Partial Quadratic Bezier Segment (for red curved strings & dashed routes)
export function drawBezierSegment(ctx, x0, y0, cx, cy, x1, y1, prog) {
  if (prog <= 0.002) return;
  const steps = 36;
  const n = Math.max(2, Math.ceil(steps * prog));
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = Math.min(prog, i / steps);
    const mu = 1 - u;
    const x = mu * mu * x0 + 2 * mu * u * cx + u * u * x1;
    const y = mu * mu * y0 + 2 * mu * u * cy + u * u * y1;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// 3. Hand-Drawn Red Wax-Pencil Oval & Underline (organic multi-harmonic wobble)
export function drawWaxOval(ctx, cx, cy, rx, ry, rot, prog, lw) {
  if (prog <= 0.002) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = 'rgba(224, 72, 56, 0.90)';
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const totalAng = Math.PI * 2.12 * prog;
  const steps = 64;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI * 0.82 + (i / steps) * totalAng;
    const wob = 1.0 + 0.035 * Math.sin(a * 3.0 + 0.7) + 0.02 * Math.cos(a * 5.0);
    const x = Math.cos(a) * rx * wob;
    const y = Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawWaxUnderline(ctx, x0, y0, x1, y1, prog, lw, scale) {
  if (prog <= 0.002) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 72, 56, 0.88)';
  ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * prog;
    const x = lerp(x0, x1, f);
    const y = lerp(y0, y1, f) + Math.sin(f * Math.PI * 3.0) * 3.5 * scale;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

// 3B. Glowing Multi-Stage Node Schematic (kf05 architectural web + vermilion signal traces + pure-white pin nodes)
export function makeSchematicSpec(colLabels, rows = 11, seed = 1969) {
  const rng = mulberry(seed);
  const cols = colLabels.map((label, i) => ({
    u: colLabels.length > 1 ? 0.08 + (0.84 * i) / (colLabels.length - 1) : 0.5,
    label,
  }));
  const bgWires = [];
  for (let c = 0; c < cols.length - 1; c++) {
    for (let r = 0; r < rows; r++) {
      bgWires.push([c, r, c + 1, Math.floor(rng() * rows)]);
      if (rng() < 0.45) bgWires.push([c, r, c + 1, (r + 1 + Math.floor(rng() * 3)) % rows]);
    }
  }
  return { cols, rows, bgWires };
}

export function drawNodeSchematic(ctx, spec, center, sw, sh, signals, deadFade, vis, scale) {
  if (vis <= 0.005) return;
  const x0 = center.x - sw * 0.5, y0 = center.y - sh * 0.5;
  const colX = ci => x0 + spec.cols[ci].u * sw;
  const rowY = ri => y0 + ((ri + 0.5) / spec.rows) * sh;

  ctx.save();
  ctx.globalAlpha = vis;

  ctx.font = `500 ${Math.max(4, 22 * scale)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for (let c = 0; c < spec.cols.length; c++) {
    const cx = colX(c);
    ctx.fillStyle = `rgba(186, 208, 214, ${0.62 * deadFade})`;
    ctx.fillText(spec.cols[c].label.split('').join('\u200A'), cx, y0 - 20 * scale);
    ctx.strokeStyle = `rgba(135, 174, 182, ${0.26 * deadFade})`;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.roundRect(cx - 30 * scale, y0 - 10 * scale, 60 * scale, sh + 20 * scale, 12 * scale);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(155, 192, 198, ${0.22 * deadFade})`;
  ctx.lineWidth = 1.4 * scale;
  for (const [c1, r1, c2, r2] of spec.bgWires) {
    ctx.beginPath(); ctx.moveTo(colX(c1), rowY(r1)); ctx.lineTo(colX(c2), rowY(r2)); ctx.stroke();
  }

  ctx.strokeStyle = `rgba(168, 202, 208, ${0.42 * deadFade})`;
  ctx.lineWidth = 1.7 * scale;
  for (let c = 0; c < spec.cols.length; c++) {
    for (let r = 0; r < spec.rows; r++) {
      ctx.beginPath(); ctx.arc(colX(c), rowY(r), 5.0 * scale, 0, Math.PI * 2); ctx.stroke();
    }
  }

  for (const sig of (signals || [])) {
    const eff = Math.min(sig.prog || 0, sig.breakAt ?? 1.0);
    const intensity = sig.intensity ?? 1.0;
    if (eff <= 0.002 || intensity <= 0.005) continue;
    const rowsArr = sig.rows;
    const segs = rowsArr.length - 1, total = eff * segs;

    ctx.save();
    ctx.globalAlpha = vis * intensity;
    ctx.shadowColor = 'rgba(235, 86, 62, 0.90)'; ctx.shadowBlur = 18 * scale;
    ctx.strokeStyle = RED_BRIGHT; ctx.lineWidth = 4.2 * scale;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(colX(0), rowY(rowsArr[0]));
    for (let s = 0; s < segs; s++) {
      const f = clamp(total - s, 0, 1);
      if (f <= 0) break;
      ctx.lineTo(lerp(colX(s), colX(s + 1), f), lerp(rowY(rowsArr[s]), rowY(rowsArr[s + 1]), f));
    }
    ctx.stroke();

    ctx.shadowColor = 'rgba(255, 255, 255, 0.95)'; ctx.shadowBlur = 16 * scale;
    ctx.fillStyle = '#FFFFFF';
    for (let c = 0; c < rowsArr.length; c++) {
      if (total >= c - 0.02) {
        ctx.beginPath(); ctx.arc(colX(c), rowY(rowsArr[c]), 6.8 * scale, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// 4. Warm Tungsten-Amber Spotlight + Mechanically Rolling Classical Year ("1 9 6 9 -> 1 9 8 9")
// Uses Cinzel lining numerals + exact mechanical carry math (zero off-by-one carry bugs!)
export function drawAmberRollingYear(ctx, W, H, t, cfg, scale) {
  const { fromYear = 1969, toYear = 1989, tIn = 0, tRoll0 = 0.5, tRoll1 = 1.75, tOut = 2.4 } = cfg;
  const vis = Math.min(ss((t - tIn) / 0.55), 1 - ss((t - tOut) / 0.65));
  if (vis <= 0.005) return;

  ctx.save();
  const ambA = Math.min(ss((t - tIn) / 0.65), 1 - ss((t - (tOut - 0.25)) / 0.75));
  const ag = ctx.createRadialGradient(W * 0.52, H * 0.49, 20, W * 0.52, H * 0.49, H * 0.72);
  ag.addColorStop(0.00, `rgba(232, 168, 96, ${0.42 * ambA})`);
  ag.addColorStop(0.42, `rgba(174, 108, 52, ${0.24 * ambA})`);
  ag.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ag;
  ctx.fillRect(0, 0, W, H);

  const cy = H * 0.50;
  const fs = 210 * scale;
  const slotW = fs * 0.68;
  const trackX = [W * 0.5 - slotW * 1.5, W * 0.5 - slotW * 0.5, W * 0.5 + slotW * 0.5, W * 0.5 + slotW * 1.5];

  const ru = ss(clamp((t - tRoll0) / Math.max(0.05, tRoll1 - tRoll0), 0, 1));
  const val = lerp(fromYear, toYear, ru);

  // Generalized exact mechanical odometer carry for all 4 decimal wheels
  const wheelVal = (v, place) => {
    const p = Math.pow(10, place);
    if (place === 0) return v;
    const base = Math.floor(v / p);
    const rem = v - base * p;
    const threshold = p - 0.8;
    const carry = ss(clamp((rem - threshold) / 0.8, 0, 1));
    return base + carry;
  };

  ctx.globalAlpha = vis;
  ctx.font = `400 ${fs}px "Cinzel", Georgia, serif`;
  ctx.fillStyle = IVORY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const halfSpan = slotW * 2.15, ruleW = 190 * scale;
  ctx.strokeStyle = `rgba(236, 224, 206, ${0.42 * vis})`;
  ctx.lineWidth = 1.8 * scale;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - halfSpan - ruleW, cy); ctx.lineTo(W * 0.5 - halfSpan, cy);
  ctx.moveTo(W * 0.5 + halfSpan, cy);         ctx.lineTo(W * 0.5 + halfSpan + ruleW, cy);
  ctx.stroke();

  const drawReel = (x, reelVal, blurAmt) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - slotW * 0.58, cy - fs * 0.56, slotW * 1.16, fs * 1.12);
    ctx.clip();
    const baseInt = Math.floor(reelVal);
    const frac = reelVal - baseInt;
    const dy = fs * 1.08;
    for (let d = -1; d <= 1; d++) {
      const digit = ((baseInt + d) % 10 + 10) % 10;
      const y = cy + (d - frac) * dy;
      const edgeFade = clamp(1.0 - Math.abs(y - cy) / (fs * 0.58), 0, 1);
      ctx.globalAlpha = vis * edgeFade;
      if (blurAmt > 0.08) {
        ctx.fillStyle = `rgba(242, 245, 247, ${0.28 * blurAmt})`;
        ctx.fillText(String(digit), x, y - 16 * blurAmt * scale);
        ctx.fillText(String(digit), x, y + 16 * blurAmt * scale);
      }
      ctx.fillStyle = IVORY;
      ctx.fillText(String(digit), x, y);
    }
    ctx.restore();
  };

  const vel = 6 * ru * (1 - ru);
  drawReel(trackX[0], wheelVal(val, 3), vel * 0.15);
  drawReel(trackX[1], wheelVal(val, 2), vel * 0.25);
  drawReel(trackX[2], wheelVal(val, 1), vel * 0.50);
  drawReel(trackX[3], wheelVal(val, 0), vel * 1.00);
  ctx.restore();
}

// 5. Obsidian Endpoints Telemetry Bar + Blooming Vermilion Odometer
export function drawOdometerBar(ctx, center, scale, cfg, u, vis) {
  if (vis <= 0.005) return;
  const { endFrac = 0.22, label = '', numAlpha = 1.0 } = cfg;
  const bw = 0.66 * center.scale, bh = 0.068 * center.scale;
  const bx = center.x - bw * 0.5, by = center.y + 0.078 * center.scale;
  const frac = 1.0 - (1.0 - endFrac) * u;
  const curW = bw * frac;

  ctx.save();
  ctx.globalAlpha = vis;
  ctx.strokeStyle = 'rgba(130, 162, 168, 0.11)';
  ctx.lineWidth = 1.2 * scale;
  for (let k = 0; k <= 5; k++) {
    const gx = bx + (bw * k) / 5;
    ctx.beginPath(); ctx.moveTo(gx, by - 46 * scale); ctx.lineTo(gx, by + bh + 34 * scale); ctx.stroke();
  }
  if (u > 0.01 && curW < bw) {
    ctx.fillStyle = `rgba(224, 82, 66, ${0.13 * u})`;
    ctx.fillRect(bx + curW, by, bw - curW, bh);
  }
  ctx.strokeStyle = 'rgba(218, 228, 232, 0.42)';
  ctx.lineWidth = 2.4 * scale;
  ctx.strokeRect(bx, by, bw, bh);

  const barGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
  barGrad.addColorStop(0, '#E4E9EC');
  barGrad.addColorStop(1, '#B4BFC4');
  ctx.fillStyle = barGrad;
  ctx.fillRect(bx + 2, by + 2, Math.max(4, curW - 4), bh - 4);

  if (u > 0.01) {
    ctx.save();
    ctx.shadowColor = 'rgba(224, 82, 66, 0.85)';
    ctx.shadowBlur = 16 * scale;
    ctx.strokeStyle = RED_BRIGHT;
    ctx.lineWidth = 4.0 * scale;
    ctx.beginPath();
    ctx.moveTo(bx + curW, by - 28 * scale);
    ctx.lineTo(bx + curW, by + bh + 24 * scale);
    ctx.stroke();
    ctx.restore();
  }

  if (label && numAlpha > 0.005) {
    const numY = center.y - 0.058 * center.scale;
    const fs = 0.145 * center.scale;
    ctx.save();
    ctx.globalAlpha = vis * numAlpha;
    ctx.font = `600 ${fs}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(224, 72, 56, 0.70)';
    ctx.shadowBlur = 38 * scale;
    ctx.fillStyle = '#EB5947';
    ctx.fillText(label, center.x, numY);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FF7E6B';
    ctx.globalAlpha = vis * numAlpha * 0.35;
    ctx.fillText(label, center.x, numY);
    ctx.restore();
  }
  ctx.restore();
}

// 6. Multi-Plane Z-Stack Blurred Contribution Cards (call from drawBackLayer!)
export function makeMultiPlaneCards(seed = 2001, count = 20) {
  const rng = mulberry(seed);
  const cards = [];
  for (let i = 0; i < count; i++) {
    const layer = i < Math.floor(count * 0.35) ? 0 : (i < Math.floor(count * 0.7) ? 1 : 2);
    cards.push({
      layer,
      x0: -0.95 + (i / count) * 1.95 + (rng() - 0.5) * 0.14,
      y: (rng() - 0.5) * 0.62,
      speed: 0.045 + layer * 0.028 + rng() * 0.015,
      w: 0.16 + layer * 0.045 + rng() * 0.03,
      h: 0.095 + layer * 0.025 + rng() * 0.015,
      rot: (rng() - 0.5) * 0.06,
      lines: 2 + Math.floor(rng() * 3),
    });
  }
  return cards;
}

export function drawMultiPlaneCards(ctx, cards, anchorObj, cam, W, H, t, t0, vis, scale) {
  if (vis <= 0.005) return;
  ctx.save();
  const centerS = worldToScreen(anchorObj.x, anchorObj.y, 0.0, cam, W, H);
  ctx.strokeStyle = `rgba(224, 82, 66, ${0.22 * vis})`;
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath(); ctx.moveTo(centerS.x, H * 0.08); ctx.lineTo(centerS.x, H * 0.88); ctx.stroke();

  for (let layer = 0; layer <= 2; layer++) {
    const blurPx = (layer === 0 ? 11 : layer === 1 ? 5.5 : 2.2) * scale;
    const alpha = (layer === 0 ? 0.18 : layer === 1 ? 0.30 : 0.44) * vis;
    ctx.save();
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    for (const c of cards) {
      if (c.layer !== layer) continue;
      const dt = t - t0;
      const wx = anchorObj.x + ((((c.x0 + dt * c.speed + 1.1) % 2.2) + 2.2) % 2.2) - 1.1;
      const wy = anchorObj.y + c.y;
      const p = worldToScreen(wx, wy, -0.02 * (3 - layer), cam, W, H);
      const cw = c.w * p.scale, ch = c.h * p.scale;
      if (p.x + cw < -100 || p.x - cw > W + 100) continue;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(c.rot); ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(-cw * 0.5 + 8 * scale, -ch * 0.5 + 10 * scale, cw, ch);
      ctx.fillStyle = layer === 0 ? '#8E9492' : layer === 1 ? '#B0B5B1' : '#C8CCC7';
      ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      ctx.fillStyle = 'rgba(34, 38, 40, 0.24)';
      for (let l = 0; l < c.lines; l++) {
        const ly = -ch * 0.28 + l * (ch * 0.18);
        ctx.fillRect(-cw * 0.38, ly, cw * (l === c.lines - 1 ? 0.48 : 0.72), Math.max(2, ch * 0.06));
      }
      ctx.fillStyle = wx > anchorObj.x ? 'rgba(224, 82, 66, 0.78)' : 'rgba(65, 72, 74, 0.30)';
      ctx.fillRect(-cw * 0.38, ch * 0.34, cw * 0.76, Math.max(2, ch * 0.032));
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

// 7. Rotating 3D Natural Earth 1:50m Halftone Dot-Globe (call from drawBackLayer!)
export function makeGlobePoints(globeDots, seed = 2024) {
  const rng = mulberry(seed);
  return (globeDots || []).map(([lon, lat]) => {
    const lo = lon * Math.PI / 180, la = lat * Math.PI / 180;
    return {
      x: Math.cos(la) * Math.sin(lo),
      y: -Math.sin(la),
      z: Math.cos(la) * Math.cos(lo),
      isHub: rng() < 0.022,
      phase: rng() * Math.PI * 2,
    };
  });
}

export function drawHalftoneGlobe(ctx, globePts, center, R, t, t0, vis, scale) {
  if (vis <= 0.005 || !globePts.length) return;
  const rotY = -0.30 + (t - t0) * 0.12;
  const tiltX = 0.24;
  const cY = Math.cos(rotY), sY = Math.sin(rotY);
  const cX = Math.cos(tiltX), sX = Math.sin(tiltX);

  ctx.save();
  const rim = ctx.createRadialGradient(center.x, center.y, R * 0.65, center.x, center.y, R * 1.15);
  rim.addColorStop(0.0, 'rgba(26, 56, 62, 0.22)');
  rim.addColorStop(0.7, 'rgba(28, 62, 68, 0.14)');
  rim.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = vis;
  ctx.fillStyle = rim;
  ctx.beginPath(); ctx.arc(center.x, center.y, R * 1.15, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = `rgba(130, 188, 196, ${0.14 * vis})`;
  ctx.lineWidth = 1.4 * scale;
  ctx.beginPath(); ctx.arc(center.x, center.y, R, 0, Math.PI * 2); ctx.stroke();

  const hubs = [];
  for (let i = 0; i < globePts.length; i++) {
    const pt = globePts[i];
    const rx = pt.x * cY + pt.z * sY;
    const rz0 = -pt.x * sY + pt.z * cY;
    const ry = pt.y * cX - rz0 * sX;
    const rz = pt.y * sX + rz0 * cX;
    const sx = center.x + rx * R, sy = center.y + ry * R;

    if (rz < -0.05) {
      const a = clamp((rz + 1.0) * 0.16, 0.04, 0.16) * vis;
      ctx.fillStyle = `rgba(98, 152, 160, ${a.toFixed(3)})`;
      const rad = 2.4 * scale;
      ctx.fillRect(sx - rad * 0.5, sy - rad * 0.5, rad, rad);
    } else {
      const face = clamp((rz + 0.08) / 1.08, 0, 1);
      const dotR = (2.1 + face * 3.4) * scale;
      if (pt.isHub && face > 0.20) {
        const pulse = 0.65 + 0.35 * Math.sin(t * 2.6 + pt.phase);
        ctx.fillStyle = `rgba(235, 88, 68, ${(0.68 + 0.30 * pulse) * face * vis})`;
        ctx.beginPath(); ctx.arc(sx, sy, dotR * 1.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255, 232, 224, ${0.85 * pulse * face * vis})`;
        ctx.beginPath(); ctx.arc(sx, sy, dotR * 0.60, 0, Math.PI * 2); ctx.fill();
        if (hubs.length < 12) hubs.push([sx, sy]);
      } else {
        ctx.fillStyle = `rgba(226, 236, 238, ${((0.30 + 0.64 * face) * vis).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, dotR, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (hubs.length >= 2) {
    ctx.strokeStyle = `rgba(228, 86, 68, ${0.34 * vis})`;
    ctx.lineWidth = 1.8 * scale;
    for (let i = 0; i < hubs.length - 1; i += 2) {
      const a = hubs[i], b = hubs[i + 1];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22, b[0], b[1]);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 8. Monumental Figure Over Dark Stage (scrim + left vermilion vertical editorial rule + Inter 600)
export function drawMonumentalFigure(ctx, center, label, scale, vis) {
  if (vis <= 0.005 || !label) return;
  const fs = 0.140 * center.scale;
  ctx.save();
  ctx.globalAlpha = vis;
  const sg = ctx.createRadialGradient(center.x, center.y, fs * 0.25, center.x, center.y, fs * 2.4);
  sg.addColorStop(0.0, 'rgba(3, 6, 8, 0.64)');
  sg.addColorStop(0.60, 'rgba(3, 6, 8, 0.24)');
  sg.addColorStop(1.0, 'rgba(3, 6, 8, 0.0)');
  ctx.fillStyle = sg;
  ctx.fillRect(center.x - fs * 3.0, center.y - fs * 1.5, fs * 6.0, fs * 3.0);

  ctx.font = `600 ${fs}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = RED;
  ctx.fillRect(center.x - tw * 0.5 - 38 * scale, center.y - fs * 0.42, 4.5 * scale, fs * 0.84);
  ctx.shadowColor = 'rgba(235, 242, 245, 0.32)';
  ctx.shadowBlur = 24 * scale;
  ctx.fillStyle = '#F2F5F7';
  ctx.fillText(label, center.x, center.y);
  ctx.restore();
}

// 9. Persistent Subtle Bottom Chronological Timeline Ruler (pure proportional scaling — zero 360px ballooning!)
export function drawTimelineRuler(ctx, W, H, t, knots, milestones, vis, scale) {
  if (vis <= 0.005 || !knots || knots.length < 2) return;
  const ry = H * 0.938, xL = W * 0.12, xR = W * 0.88;
  let ki = 0;
  while (ki < knots.length - 2 && t > knots[ki + 1][0]) ki++;
  const a = knots[ki], b = knots[ki + 1];
  const u = ss(clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1));
  const yr = Math.round(lerp(a[1], b[1], u));
  const tx = lerp(xL, xR, lerp(a[2], b[2], u));

  ctx.save();
  ctx.globalAlpha = vis;
  const lg = ctx.createLinearGradient(xL, ry, xR, ry);
  lg.addColorStop(0.0, 'rgba(180, 205, 210, 0.0)');
  lg.addColorStop(0.1, 'rgba(180, 205, 210, 0.18)');
  lg.addColorStop(0.9, 'rgba(180, 205, 210, 0.18)');
  lg.addColorStop(1.0, 'rgba(180, 205, 210, 0.0)');
  ctx.strokeStyle = lg;
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath(); ctx.moveTo(xL, ry); ctx.lineTo(xR, ry); ctx.stroke();

  ctx.fillStyle = 'rgba(180, 205, 210, 0.30)';
  for (const mf of (milestones || [])) {
    ctx.beginPath(); ctx.arc(lerp(xL, xR, mf), ry, 2.2 * scale, 0, Math.PI * 2); ctx.fill();
  }

  ctx.strokeStyle = RED;
  ctx.lineWidth = 2.4 * scale;
  ctx.beginPath();
  ctx.moveTo(tx - 9 * scale, ry); ctx.lineTo(tx + 9 * scale, ry);
  ctx.moveTo(tx, ry);             ctx.lineTo(tx, ry + 20 * scale);
  ctx.stroke();

  ctx.font = `500 ${24 * scale}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = RED;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(String(yr), tx, ry - 12 * scale);
  ctx.restore();
}

// =========================================================================
// PROJECT LAYER HOOKS — Customize these two functions for your film!
// =========================================================================
export function drawBackLayer(ctx, t, cam, W, H) {
  ctx.clearRect(0, 0, W, H);
  // Add multi-plane DOF cards or 3D halftone dot-Earth here (drawn behind foreground objects)
}

export function drawFrontLayer(ctx, t, cam, W, H) {
  ctx.clearRect(0, 0, W, H);
  const scale = H / 1646;
  const dur = Math.max(12.0, TL.dur || 18.0);

  // Starter opening milestone example — replace with your beat choreography!
  const openA = Math.min(ss(t / 0.75), 1 - ss((t - 2.35) / 0.85));
  if (openA > 0.005) {
    ctx.save();
    ctx.globalAlpha = openA;
    const cy = H * 0.50, fs = 176 * scale;
    ctx.font = `400 ${fs}px "Cinzel", Georgia, serif`;
    ctx.fillStyle = IVORY; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const txt = '2  0  2  6';
    ctx.fillText(txt, W * 0.5, cy);
    const tw = ctx.measureText(txt).width, ruleW = 180 * scale, gap = 52 * scale;
    ctx.strokeStyle = 'rgba(220, 232, 234, 0.36)'; ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - tw * 0.5 - gap - ruleW, cy); ctx.lineTo(W * 0.5 - tw * 0.5 - gap, cy);
    ctx.moveTo(W * 0.5 + tw * 0.5 + gap, cy);         ctx.lineTo(W * 0.5 + tw * 0.5 + gap + ruleW, cy);
    ctx.stroke();
    ctx.restore();
  }

  // Starter center telemetry example
  const midVis = Math.min(ss((t - dur * 0.42) / 1.0), 1 - ss((t - dur * 0.70) / 1.0));
  if (midVis > 0.005) {
    const center = worldToScreen(OBJ.stageMid.x, OBJ.stageMid.y, 0.002, cam, W, H);
    const u = ss(clamp((t - dur * 0.52) / 1.15, 0, 1));
    drawOdometerBar(ctx, center, scale, { endFrac: 0.28, label: `\u2212${Math.round(72 * u)}%`, numAlpha: u }, u, midVis);
  }
}
