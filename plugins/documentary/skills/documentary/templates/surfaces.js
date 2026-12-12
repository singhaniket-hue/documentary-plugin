// Reusable High-Resolution Archival, Cartographic, Editorial & Deterministic Video Surface Builders
// Prestige Single-Take Documentary Skill — ALL on-screen text strictly English only!
import { clamp, mulberry } from '/core/lib.js';

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image: ' + src));
    img.src = src;
  });
}

export function addPaperGrain(ctx, w, h, seed = 42, alpha = 0.044) {
  const rng = mulberry(seed);
  const patch = document.createElement('canvas');
  patch.width = 256; patch.height = 256;
  const pctx = patch.getContext('2d');
  const id = pctx.createImageData(256, 256);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 115 + Math.floor((rng() - 0.5) * 68);
    d[i] = v + 1; d[i + 1] = v; d[i + 2] = v - 2; d[i + 3] = Math.floor(alpha * 255);
  }
  pctx.putImageData(id, 0, 0);
  pctx.strokeStyle = `rgba(75, 76, 72, ${alpha * 0.65})`;
  pctx.lineWidth = 0.8;
  for (let k = 0; k < 24; k++) {
    const x = rng() * 256, y = rng() * 256;
    const ang = rng() * Math.PI * 2, len = 4 + rng() * 14;
    pctx.beginPath();
    pctx.moveTo(x, y);
    pctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    pctx.stroke();
  }
  ctx.save();
  ctx.fillStyle = ctx.createPattern(patch, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Brushed-steel 3D paperclip gripping the top edge of an archival Polaroid or document card
export function drawMetallicPaperclip(ctx, x, y, scale = 1.0, rot = -0.02) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-14, 18);
    ctx.lineTo(-14, -46);
    ctx.arc(0, -46, 14, Math.PI, 0, false);
    ctx.lineTo(14, 72);
    ctx.arc(3, 72, 11, 0, Math.PI, false);
    ctx.lineTo(-8, -28);
    ctx.arc(0, -28, 8, Math.PI, 0, false);
    ctx.lineTo(8, 48);
  };

  ctx.save();
  ctx.translate(6, 7);
  ctx.strokeStyle = 'rgba(10, 14, 16, 0.36)';
  ctx.lineWidth = 9.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.filter = 'blur(3.5px)';
  path(); ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = '#52575B';
  ctx.lineWidth = 8.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.stroke();

  const mg = ctx.createLinearGradient(-16, -60, 18, 85);
  mg.addColorStop(0.00, '#D4D9DC');
  mg.addColorStop(0.28, '#939A9F');
  mg.addColorStop(0.55, '#E4E8EB');
  mg.addColorStop(0.82, '#7D8489');
  mg.addColorStop(1.00, '#C8CDD0');
  ctx.strokeStyle = mg;
  ctx.lineWidth = 5.4;
  path(); ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.translate(-1.0, -0.8);
  path(); ctx.stroke();
  ctx.restore();
}

// 1. Dark Tactical Cartography Map Builder (Natural Earth 1:50m coastlines ONLY — zero political borders!)
// Accepts a region object `{ bounds: [lon0, lon1, lat0, lat1], rings }` from map_data.js MAP_REGIONS.
export function buildTacticalMapTexture(region, w = 2048, h = 1300) {
  const [lon0, lon1, lat0, lat1] = region.bounds;
  const rings = region.rings || [];
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const proj = (lon, lat) => [
    ((lon - lon0) / (lon1 - lon0)) * w,
    ((lat1 - lat) / (lat1 - lat0)) * h,
  ];

  // Faint coordinate hairlines (adapt spacing to map span)
  const step = Math.max(1, Math.round((lon1 - lon0) / 14));
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 190, 195, 0.055)';
  ctx.lineWidth = 1.2;
  for (let lon = Math.ceil(lon0 / step) * step; lon <= lon1; lon += step) {
    const [x] = proj(lon, lat0);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let lat = Math.ceil(lat0 / step) * step; lat <= lat1; lat += step) {
    const [, y] = proj(lon0, lat);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();

  // Natural Earth 1:50m physical land silhouettes (slate-teal land + delicate coastal hairline)
  ctx.save();
  for (const ring of rings) {
    if (ring.length < 4) continue;
    ctx.beginPath();
    const [x0, y0] = proj(ring[0][0], ring[0][1]);
    ctx.moveTo(x0, y0);
    for (let i = 1; i < ring.length; i++) {
      const [xi, yi] = proj(ring[i][0], ring[i][1]);
      ctx.lineTo(xi, yi);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(32, 56, 60, 0.62)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(84, 134, 140, 0.34)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }
  ctx.restore();

  // Radial alpha feather so map dissolves cleanly into the infinite dark-teal world bench
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.52);
  rad.addColorStop(0.0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.75, 'rgba(255,255,255,0.92)');
  rad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  return cv;
}

// 2. Archival Polaroid / Darkroom Print Card (cool-neutral stock + 3D paperclip + optional vermilion tack pin)
// Use `crop: [0.028, 0.070, 0.028, 0.021]` on drawShadow so shadow matches paper card cleanly under paperclip!
export function buildPolaroidCard(img, opts = {}) {
  const aspect = (img && img.width && img.height) ? (img.width / img.height) : 1.5;
  const W = opts.width || 1280;
  const topOff = 74;
  const cx = 36, cw = W - 72, pad = 54;
  const pw = cw - pad * 2;
  const ph = Math.round(pw / clamp(aspect, 0.65, 2.0));
  const bottomMargin = opts.bottomMargin ?? 138;
  const ch = 60 + ph + bottomMargin;
  const H = topOff + ch + 22;

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = opts.stock || '#CFD3CE';
  ctx.fillRect(cx, topOff, cw, ch);

  const lamp = ctx.createRadialGradient(cx + cw * 0.44, topOff + ch * 0.38, 60, cx + cw * 0.5, topOff + ch * 0.5, cw * 0.85);
  lamp.addColorStop(0.0, 'rgba(255, 255, 252, 0.24)');
  lamp.addColorStop(0.7, 'rgba(210, 214, 210, 0.04)');
  lamp.addColorStop(1.0, 'rgba(84, 92, 90, 0.28)');
  ctx.fillStyle = lamp;
  ctx.fillRect(cx, topOff, cw, ch);

  const px = cx + pad, py = topOff + 60;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = opts.photoFilter || 'contrast(1.10) saturate(0.76) brightness(0.97)';
  if (img) {
    ctx.drawImage(img, px, py, pw, ph);
  } else {
    ctx.fillStyle = '#1A2B2E';
    ctx.fillRect(px, py, pw, ph);
  }
  ctx.filter = 'none';

  const pv = ctx.createRadialGradient(px + pw * 0.48, py + ph * 0.45, pw * 0.15, px + pw * 0.5, py + ph * 0.5, pw * 0.72);
  pv.addColorStop(0, 'rgba(0,0,0,0)');
  pv.addColorStop(1, 'rgba(8,14,16,0.28)');
  ctx.fillStyle = pv;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(22, 26, 28, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(px, py, pw, ph);
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.rect(cx, topOff, cw, ch); ctx.clip();
  addPaperGrain(ctx, W, H, opts.seed || 1969, 0.048);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx + 1, topOff + 1, cw - 2, ch - 2);

  if (opts.paperclip !== false) {
    const clipX = opts.clipSide === 'right' ? (cx + cw - 148) : (cx + 148);
    drawMetallicPaperclip(ctx, clipX, topOff + 22, 1.55, -0.03);
  }

  // Place tack pin on edge facing target reticle so curved string never crosses faces!
  const tackEdge = opts.tackEdge ?? 'right';
  let tackUV = null;
  if (tackEdge !== 'none') {
    const tx = tackEdge === 'left' ? (cx + cw * 0.12) : tackEdge === 'top' ? (cx + cw * 0.50) : (cx + cw * 0.88);
    const ty = topOff + 26;
    tackUV = [tx / W, ty / H];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#E05242';
    ctx.beginPath(); ctx.arc(tx, ty, 13, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 220, 210, 0.55)';
    ctx.beginPath(); ctx.arc(tx - 3.5, ty - 3.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  return { canvas: cv, aspect: W / H, tackUV, crop: [cx / W, topOff / H, cx / W, 22 / H] };
}

// 3. Pristine Archival Scan Builder (optional local non-hero veil + optical smoothing for jagged 1-bit handwriting)
export function buildArchivalDocument(img, opts = {}) {
  const W = opts.width || 2048;
  const H = Math.round(W * (img.height / Math.max(1, img.width)));
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (opts.warmStock) {
    ctx.fillStyle = opts.stock || '#CFD1CB';
    ctx.fillRect(0, 0, W, H);
    addPaperGrain(ctx, W, H, opts.seed || 1989, 0.048);
    const edge = ctx.createRadialGradient(W * 0.46, H * 0.44, W * 0.16, W * 0.5, H * 0.5, H * 0.72);
    edge.addColorStop(0, 'rgba(255,254,248,0.22)');
    edge.addColorStop(1, 'rgba(90,96,94,0.28)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = opts.inkAlpha ?? 0.90;
    ctx.drawImage(img, 0, 0, W, H);
    ctx.restore();
  } else {
    ctx.drawImage(img, 0, 0, W, H);
  }

  // Optional soft dark-teal veil over everything outside `opts.focusBand = [vTop, vBot]` (Rule 3!)
  if (opts.focusBand) {
    const [vTop, vBot] = opts.focusBand;
    const blurCv = document.createElement('canvas');
    blurCv.width = 512; blurCv.height = Math.round(512 * (H / W));
    const bctx = blurCv.getContext('2d');
    bctx.filter = 'blur(2.6px) brightness(0.70) saturate(0.45)';
    bctx.drawImage(img, 0, 0, blurCv.width, blurCv.height);

    const veil = document.createElement('canvas');
    veil.width = W; veil.height = H;
    const vctx = veil.getContext('2d');
    vctx.drawImage(blurCv, 0, 0, W, H);
    vctx.fillStyle = 'rgba(14, 22, 24, 0.50)';
    vctx.fillRect(0, 0, W, H);

    vctx.globalCompositeOperation = 'destination-out';
    const y0 = H * vTop, y1 = H * vBot;
    const grad = vctx.createLinearGradient(0, y0 - 55, 0, y1 + 55);
    grad.addColorStop(0.00, 'rgba(0,0,0,0)');
    grad.addColorStop(0.16, 'rgba(0,0,0,1)');
    grad.addColorStop(0.84, 'rgba(0,0,0,1)');
    grad.addColorStop(1.00, 'rgba(0,0,0,0)');
    vctx.fillStyle = grad;
    vctx.fillRect(0, y0 - 55, W, (y1 - y0) + 110);
    ctx.drawImage(veil, 0, 0);
  }

  // Optional optical graphite ink smoothing for fragile/aliased scanned handwriting regions `[u0, v0, uw, vh]`
  for (const reg of (opts.smoothRegions || [])) {
    const [u0, v0, uw, vh] = reg;
    const mx = Math.floor(img.width * u0), my = Math.floor(img.height * v0);
    const mw = Math.floor(img.width * uw), mh = Math.floor(img.height * vh);
    const mCv = document.createElement('canvas');
    mCv.width = Math.round(W * uw); mCv.height = Math.round(H * vh);
    const mctx = mCv.getContext('2d');
    mctx.fillStyle = '#FFFFFF';
    mctx.fillRect(0, 0, mCv.width, mCv.height);
    mctx.imageSmoothingEnabled = true; mctx.imageSmoothingQuality = 'high';
    mctx.filter = 'blur(1.25px)';
    mctx.drawImage(img, mx, my, mw, mh, 0, 0, mCv.width, mCv.height);
    mctx.filter = 'none';
    const mData = mctx.getImageData(0, 0, mCv.width, mCv.height);
    const md = mData.data;
    for (let i = 0; i < md.length; i += 4) {
      const lum = md[i] / 255;
      const ink = clamp((0.88 - lum) / 0.42, 0, 1);
      const s = ink * ink * (3 - 2 * ink);
      const out = Math.round(255 - s * 224);
      md[i] = out; md[i + 1] = Math.max(0, out - 1); md[i + 2] = Math.max(0, out - 2); md[i + 3] = 255;
    }
    mctx.putImageData(mData, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.98;
    ctx.drawImage(mCv, W * u0, H * v0);
    ctx.restore();
  }

  return cv;
}

// 4. Editorial Pull-Quote Sheet (Rule 3: soft grey non-text bars + monumental English serif + optional vermilion period)
export function buildEditorialCard(headline, opts = {}) {
  const W = opts.width || 1600, H = opts.height || 1056;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = opts.stock || '#CFD1CB';
  ctx.fillRect(0, 0, W, H);
  addPaperGrain(ctx, W, H, opts.seed || 1995, 0.052);

  const g = ctx.createRadialGradient(W * 0.45, H * 0.44, 80, W * 0.5, H * 0.5, W * 0.68);
  g.addColorStop(0.0, 'rgba(255, 255, 250, 0.25)');
  g.addColorStop(0.65, 'rgba(210, 212, 206, 0.02)');
  g.addColorStop(1.0, 'rgba(72, 78, 76, 0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const rng = mulberry((opts.seed || 1995) * 7 + 3);
  ctx.fillStyle = 'rgba(42, 46, 46, 0.16)';
  ctx.fillRect(140, 118, W - 280, 2.5);
  ctx.fillRect(140, H - 122, W - 280, 2.5);

  const drawDummyLines = (x, yStart, colW, count) => {
    for (let i = 0; i < count; i++) {
      const y = yStart + i * 28;
      const frac = i === count - 1 ? 0.48 + rng() * 0.28 : 0.90 + rng() * 0.10;
      ctx.beginPath(); ctx.roundRect(x, y, colW * frac, 9.5, 3); ctx.fill();
    }
  };
  ctx.fillStyle = 'rgba(54, 58, 58, 0.14)';
  drawDummyLines(140, 162, 600, 6);
  drawDummyLines(860, 162, 600, 6);
  drawDummyLines(140, 742, 600, 5);
  drawDummyLines(860, 742, 600, 5);

  ctx.fillStyle = 'rgba(28, 30, 32, 0.26)';
  ctx.fillRect(340, 388, W - 680, 2);
  ctx.fillRect(340, 682, W - 680, 2);

  // Auto-fit English headline cleanly inside margins
  const hasDot = headline.endsWith('.');
  const mainTxt = hasDot ? headline.slice(0, -1) : headline;
  const dotTxt = hasDot ? '.' : '';
  let fs = opts.fontSize || 276;
  ctx.font = `700 ${fs}px "Newsreader", Georgia, serif`;
  while (ctx.measureText(headline).width > W - 260 && fs > 96) {
    fs -= 10;
    ctx.font = `700 ${fs}px "Newsreader", Georgia, serif`;
  }
  ctx.textBaseline = 'middle';
  const wMain = ctx.measureText(mainTxt).width;
  const wDot = hasDot ? ctx.measureText(dotTxt).width : 0;
  const sx = W * 0.5 - (wMain + wDot) * 0.5;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#141718';
  ctx.fillText(mainTxt, sx, H * 0.515);
  if (hasDot) {
    ctx.fillStyle = '#D9493A';
    ctx.fillText(dotTxt, sx + wMain, H * 0.515);
  }
  return cv;
}

// 5. Deterministic Physical Video-Clip Plate Renderer (consumes prep_media.py numbered JPEG sequences!)
// Zero <video> seek glitches across parallel headless Chrome workers: frame index is a pure function of `t`.
export async function createVideoPlateRenderer(entry, opts = {}) {
  const style = opts.style || 'monitor'; // 'monitor' (anodized dark glass bezel) | 'archival' (card mount)
  const vw = entry.width || 1280;
  const vh = entry.height || 720;
  const padX = style === 'archival' ? 54 : 26;
  const padY = style === 'archival' ? 54 : 26;
  const extraBot = style === 'archival' ? 62 : 26;
  const W = vw + padX * 2;
  const H = vh + padY + extraBot;

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  // Pre-render physical bezel / mount once
  const base = document.createElement('canvas');
  base.width = W; base.height = H;
  const bctx = base.getContext('2d');
  if (style === 'archival') {
    bctx.fillStyle = '#CFD3CE';
    bctx.fillRect(0, 0, W, H);
    addPaperGrain(bctx, W, H, 777, 0.044);
  } else {
    const rim = bctx.createLinearGradient(0, 0, W, H);
    rim.addColorStop(0.0, '#4E585E');
    rim.addColorStop(0.4, '#1C2226');
    rim.addColorStop(1.0, '#30393E');
    bctx.fillStyle = rim;
    bctx.beginPath(); bctx.roundRect(0, 0, W, H, 22); bctx.fill();
    bctx.fillStyle = '#080C0E';
    bctx.beginPath(); bctx.roundRect(8, 8, W - 16, H - 16, 16); bctx.fill();
    bctx.strokeStyle = 'rgba(220, 236, 240, 0.22)';
    bctx.lineWidth = 2;
    bctx.beginPath(); bctx.roundRect(3, 3, W - 6, H - 6, 20); bctx.stroke();
  }

  // Preload all extracted JPEG frames into memory (fast & 100% deterministic for clips up to ~900 frames)
  const total = Math.max(1, entry.frames || 1);
  const frameImgs = new Array(total);
  const batch = 24;
  for (let i = 0; i < total; i += batch) {
    const jobs = [];
    for (let j = i; j < Math.min(total, i + batch); j++) {
      const url = `${entry.dir}/f_${String(j + 1).padStart(4, '0')}.jpg`;
      jobs.push(loadImage(url).then(im => { frameImgs[j] = im; }));
    }
    await Promise.all(jobs);
  }

  let lastIdx = -1;
  function draw(t, tStart, loop = false) {
    const rel = Math.max(0, t - tStart);
    let idx = Math.floor(rel * (entry.fps || 30));
    idx = loop ? (idx % total) : clamp(idx, 0, total - 1);
    if (idx === lastIdx) return false;
    lastIdx = idx;

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, padY, vw, vh, style === 'monitor' ? 8 : 2);
    ctx.clip();
    ctx.filter = opts.videoFilter || 'contrast(1.06) saturate(0.86)';
    ctx.drawImage(frameImgs[idx], padX, padY, vw, vh);
    ctx.filter = 'none';

    // Subtle overhead studio glass catchlight over monitor plate
    if (style === 'monitor') {
      const refl = ctx.createLinearGradient(padX, padY, padX + vw * 0.7, padY + vh * 0.55);
      refl.addColorStop(0.0, 'rgba(225, 238, 242, 0.11)');
      refl.addColorStop(0.35, 'rgba(200, 220, 226, 0.03)');
      refl.addColorStop(0.65, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = refl;
      ctx.fillRect(padX, padY, vw, vh);
    }
    ctx.restore();

    // Subtle vermilion corner registration tick when clip is actively playing
    if (opts.activeDot && t >= tStart && idx < total - 1) {
      ctx.fillStyle = '#E05242';
      ctx.beginPath(); ctx.arc(padX + 20, padY + 20, 6, 0, Math.PI * 2); ctx.fill();
    }
    return true;
  }

  draw(0, 0, false);
  return { canvas: cv, aspect: W / H, draw };
}

// 6. Sleek Dark-Titanium Glass Smartphone Bookend (English message text + vermilion period)
export function createPhoneRenderer(messageText = 'Home safe.') {
  const W = 900, H = 1550;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  const base = document.createElement('canvas');
  base.width = W; base.height = H;
  const bctx = base.getContext('2d');

  const frameGrad = bctx.createLinearGradient(0, 0, W, H);
  frameGrad.addColorStop(0.00, '#6B747C');
  frameGrad.addColorStop(0.28, '#363C42');
  frameGrad.addColorStop(0.72, '#171B1E');
  frameGrad.addColorStop(1.00, '#40484F');
  bctx.fillStyle = frameGrad;
  bctx.beginPath(); bctx.roundRect(0, 0, W, H, 108); bctx.fill();

  bctx.fillStyle = '#070A0C';
  bctx.beginPath(); bctx.roundRect(14, 14, W - 28, H - 28, 96); bctx.fill();

  const scrGrad = bctx.createRadialGradient(W * 0.44, H * 0.42, 40, W * 0.5, H * 0.5, H * 0.65);
  scrGrad.addColorStop(0, '#10161A');
  scrGrad.addColorStop(1, '#06080A');
  bctx.fillStyle = scrGrad;
  bctx.beginPath(); bctx.roundRect(30, 30, W - 60, H - 60, 82); bctx.fill();

  bctx.save();
  bctx.beginPath(); bctx.roundRect(30, 30, W - 60, H - 60, 82); bctx.clip();
  const refl = bctx.createLinearGradient(30, 30, W * 0.92, H * 0.54);
  refl.addColorStop(0.00, 'rgba(225, 236, 242, 0.14)');
  refl.addColorStop(0.25, 'rgba(190, 210, 218, 0.05)');
  refl.addColorStop(0.55, 'rgba(0, 0, 0, 0.0)');
  bctx.fillStyle = refl;
  bctx.fillRect(30, 30, W - 60, H - 60);
  bctx.restore();

  bctx.strokeStyle = 'rgba(220, 234, 242, 0.24)';
  bctx.lineWidth = 3;
  bctx.beginPath(); bctx.roundRect(4, 4, W - 8, H - 8, 105); bctx.stroke();

  const hasDot = messageText.endsWith('.');
  const mainTxt = hasDot ? messageText.slice(0, -1) : messageText;
  let lastKey = '';

  function draw(t, tReveal) {
    const raw = clamp((t - tReveal) / 0.34, 0, 1);
    const u = raw * raw * (3 - 2 * raw);
    const pulse = t >= tReveal ? Math.exp(-(t - tReveal) * 2.2) : 0;
    const key = `${u.toFixed(4)}|${pulse.toFixed(3)}`;
    if (key === lastKey) return false;
    lastKey = key;

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);

    if (u > 0.002) {
      ctx.save();
      const bx = 74, bw = W - 148, bh = 228;
      const cy = H * 0.46 + (1 - u) * 26;
      const by = cy - bh * 0.5;
      const sc = 0.94 + 0.06 * u;

      ctx.translate(W * 0.5, cy); ctx.scale(sc, sc); ctx.translate(-W * 0.5, -cy);
      ctx.globalAlpha = u;
      ctx.shadowColor = `rgba(${Math.round(180 + 50 * pulse)}, ${Math.round(215 - 60 * pulse)}, ${Math.round(218 - 80 * pulse)}, ${(0.24 + 0.24 * pulse) * u})`;
      ctx.shadowBlur = 58 + pulse * 30;

      const pillGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      pillGrad.addColorStop(0, '#232B2F');
      pillGrad.addColorStop(1, '#181E21');
      ctx.fillStyle = pillGrad;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, [52, 52, 52, 16]); ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(224, 236, 238, ${0.18 + 0.16 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      let fs = 116;
      ctx.font = `500 ${fs}px "Inter", system-ui, sans-serif`;
      while (ctx.measureText(messageText).width > bw - 90 && fs > 48) {
        fs -= 6;
        ctx.font = `500 ${fs}px "Inter", system-ui, sans-serif`;
      }
      ctx.textBaseline = 'middle';
      const wMain = ctx.measureText(mainTxt).width;
      const wDot = hasDot ? ctx.measureText('.').width : 0;
      const sx = W * 0.5 - (wMain + wDot) * 0.5;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F2F5F7';
      ctx.fillText(mainTxt, sx, cy + 4);
      if (hasDot) {
        ctx.fillStyle = '#E05242';
        ctx.fillText('.', sx + wMain, cy + 4);
      }
      ctx.restore();
    }
    return true;
  }

  return { canvas: cv, draw };
}
