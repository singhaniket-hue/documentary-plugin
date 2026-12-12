// Continuous C1-differentiable single-take perspective camera & atmosphere choreography
// Template for "__TITLE__" (narration: __LANG__, visuals: English only)
import { clamp, ss, lerp } from '/core/lib.js';
import { TL } from './timeline_data.js';

export const ASPECT = (TL.width || 3840) / (TL.height || 1646); // Default 21:9 (2.3329...)
export const FOV_Y = 34 * Math.PI / 180;

// Physical world layout across one unbroken horizontal/curved bench & map plane
// Convention: +x right, +y DOWN (-y UP), +z height above bench toward camera. Opening view width = 1.0.
export const OBJ = {
  // Regional dark-teal Natural Earth coastline decal(s)
  mapMain:   { x: 0.16, y:  0.02, w: 1.70, h: 1.08, rot:  0.000 },
  // Grounded physical archival cards, video monitor plates, editorial sheets, and stages
  heroPhoto: { x: -0.15, y:  0.00, w: 0.44, h: 0.36, rot: -0.042 },
  stageMid:  { x:  1.10, y:  0.06, w: 0.78, h: 0.38, rot:  0.000 },
  heroCard:  { x:  2.15, y: -0.06, w: 0.56, h: 0.37, rot: -0.020 },
  foldCenter:{ x:  2.60, y:  0.00, w: 1.20, h: 0.52, rot:  0.000 },
};

export function objUVToWorld(obj, u, v) {
  const lx = (u - 0.5) * obj.w;
  const ly = (v - 0.5) * obj.h;
  const c = Math.cos(obj.rot), s = Math.sin(obj.rot);
  return {
    x: obj.x + lx * c - ly * s,
    y: obj.y + lx * s + ly * c,
  };
}

// Project geographic (lon, lat) inside a MAP_REGIONS entry onto world coordinates on a map quad
export function lonLatToWorld(mapObj, region, lon, lat) {
  const [lon0, lon1, lat0, lat1] = region.bounds;
  const u = (lon - lon0) / (lon1 - lon0);
  const v = (lat1 - lat) / (lat1 - lat0);
  return objUVToWorld(mapObj, u, v);
}

function evalHermite(knots, t) {
  const n = knots.length;
  if (t <= knots[0].t) return knots[0].v + knots[0].d * (t - knots[0].t);
  if (t >= knots[n - 1].t) return knots[n - 1].v + knots[n - 1].d * (t - knots[n - 1].t);
  let i = 0;
  while (i < n - 2 && t > knots[i + 1].t) i++;
  const k0 = knots[i], k1 = knots[i + 1];
  const h = k1.t - k0.t, u = (t - k0.t) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * k0.v + (u3 - 2 * u2 + u) * h * k0.d +
         (-2 * u3 + 3 * u2) * k1.v + (u3 - u2) * h * k1.d;
}

export function viewWidthToZ(wView) {
  const hView = wView / ASPECT;
  return (hView * 0.5) / Math.tan(FOV_Y * 0.5);
}

// Smooth C1 single-take waypoints — customize for your beat table!
// Rule: every hold keeps gentle positive drift velocity (never dead-stops); |roll| < 0.7 deg.
const DUR = Math.max(12.0, TL.dur || 18.0);
const WAYPOINTS = [
  { t: 0.00,       x:  0.04, y:  0.00, w: 1.24, roll: -0.32, vx: 0.012, vy:  0.001, vw: -0.020, vr:  0.03 },
  { t: DUR * 0.30, x:  0.14, y:  0.02, w: 1.08, roll: -0.10, vx: 0.030, vy:  0.006, vw:  0.045, vr:  0.04 },
  { t: DUR * 0.42, x:  0.62, y:  0.04, w: 1.22, roll:  0.10, vx: 0.340, vy:  0.020, vw: -0.040, vr:  0.03 },
  { t: DUR * 0.55, x:  1.08, y:  0.06, w: 0.94, roll:  0.12, vx: 0.010, vy:  0.000, vw: -0.010, vr: -0.02 },
  { t: DUR * 0.72, x:  1.14, y:  0.05, w: 0.92, roll:  0.02, vx: 0.035, vy: -0.010, vw:  0.060, vr: -0.04 },
  { t: DUR * 0.85, x:  2.12, y: -0.06, w: 0.88, roll: -0.20, vx: 0.012, vy: -0.002, vw: -0.008, vr:  0.02 },
  { t: DUR,        x:  2.20, y: -0.07, w: 0.94, roll: -0.08, vx: 0.020, vy: -0.004, vw:  0.018, vr:  0.02 },
];

const KX = WAYPOINTS.map(k => ({ t: k.t, v: k.x, d: k.vx }));
const KY = WAYPOINTS.map(k => ({ t: k.t, v: k.y, d: k.vy }));
const KW = WAYPOINTS.map(k => ({ t: k.t, v: k.w, d: k.vw }));
const KR = WAYPOINTS.map(k => ({ t: k.t, v: k.roll * Math.PI / 180, d: k.vr * Math.PI / 180 }));

// Subtle deterministic optical-bench handheld breath (zero Math.random)
function handheld(t, wView) {
  const amp = 0.0014 * wView;
  const dx = amp * (Math.sin(t * 0.91 + 0.4) * 0.62 + Math.sin(t * 1.87 + 1.9) * 0.38);
  const dy = amp * (Math.cos(t * 0.79 + 1.1) * 0.62 + Math.sin(t * 1.63 + 3.4) * 0.38);
  const dr = (0.055 * Math.PI / 180) * Math.sin(t * 0.68 + 2.1);
  return { dx, dy, dr };
}

export function cameraAt(t) {
  const wView = Math.max(0.16, evalHermite(KW, t));
  const hh = handheld(t, wView);
  const x = evalHermite(KX, t) + hh.dx;
  const y = evalHermite(KY, t) + hh.dy;
  const roll = clamp(evalHermite(KR, t) + hh.dr, -0.014, 0.014);
  const z = viewWidthToZ(wView);
  const pitch = 0.068; // ~3.9 deg physical tabletop depth
  return { x, y, z, wView, roll, pitch };
}

export function cameraSpeed(t) {
  const dt = 1 / 60;
  const a = cameraAt(t - dt), b = cameraAt(t + dt);
  const w = Math.max(0.2, 0.5 * (a.wView + b.wView));
  return Math.hypot((b.x - a.x) / (2 * dt * w), (b.y - a.y) / (2 * dt * w), ((b.wView - a.wView) / (2 * dt * w)) * 0.75);
}

// Smooth lighting pool + aesthetic mood transitions
// obs: 0 = dark-teal tactical map (#0D1B1D), 1 = slate-obsidian technical stage (#0A1214)
// amb: 0..1 warm amber temporal transition accent; dof: 0..1 GPU optical background blur
const LIGHT_KEYS = [
  { t: 0.00,       x:  0.05, y:  0.00, r: 0.70, k: 0.92, obs: 0.00, amb: 0.00, dof: 0.00 },
  { t: DUR * 0.35, x:  0.12, y:  0.02, r: 0.68, k: 0.92, obs: 0.00, amb: 0.00, dof: 0.00 },
  { t: DUR * 0.52, x:  1.10, y:  0.06, r: 0.64, k: 0.84, obs: 0.92, amb: 0.00, dof: 0.15 },
  { t: DUR * 0.72, x:  1.14, y:  0.05, r: 0.64, k: 0.82, obs: 0.92, amb: 0.00, dof: 0.10 },
  { t: DUR * 0.85, x:  2.15, y: -0.06, r: 0.58, k: 0.90, obs: 0.12, amb: 0.00, dof: 0.00 },
  { t: DUR,        x:  2.20, y: -0.07, r: 0.56, k: 0.74, obs: 0.25, amb: 0.00, dof: 0.00 },
];

export function lightAt(t) {
  const n = LIGHT_KEYS.length;
  if (t <= LIGHT_KEYS[0].t) return LIGHT_KEYS[0];
  if (t >= LIGHT_KEYS[n - 1].t) return LIGHT_KEYS[n - 1];
  let i = 0;
  while (i < n - 2 && t > LIGHT_KEYS[i + 1].t) i++;
  const a = LIGHT_KEYS[i], b = LIGHT_KEYS[i + 1];
  const u = ss((t - a.t) / Math.max(0.001, b.t - a.t));
  return {
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    r: lerp(a.r, b.r, u),
    k: lerp(a.k, b.k, u),
    obs: lerp(a.obs, b.obs, u),
    amb: lerp(a.amb, b.amb, u),
    dof: lerp(a.dof, b.dof, u),
  };
}

export function heroWeights(t) {
  const band = (a, b, f = 1.15) => Math.min(ss((t - a) / f), 1 - ss((t - b) / f));
  return {
    heroPhoto: 1 - ss((t - DUR * 0.34) / 1.4),
    stageMid:  band(DUR * 0.38, DUR * 0.74, 1.2),
    heroCard:  ss((t - DUR * 0.72) / 1.4),
  };
}

// Shared exact perspective projection matching renderer.js projectWorld() GLSL bit-for-bit
export function worldToScreen(wx, wy, wz, cam, W, H) {
  const cosP = Math.cos(cam.pitch), sinP = Math.sin(cam.pitch);
  const eyeX = cam.x;
  const eyeY = cam.y + cam.z * sinP;
  const eyeZ = cam.z * cosP;
  const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
  const fz = -sinP * dy - cosP * dz;
  const rx0 = dx, dy0 = cosP * dy - sinP * dz;
  const cR = Math.cos(cam.roll), sR = Math.sin(cam.roll);
  const cx = rx0 * cR - dy0 * sR;
  const cy = rx0 * sR + dy0 * cR;
  const tanHalfY = Math.tan(FOV_Y * 0.5);
  const tanHalfX = tanHalfY * (W / H);
  return {
    x: (cx / (fz * tanHalfX) * 0.5 + 0.5) * W,
    y: (cy / (fz * tanHalfY) * 0.5 + 0.5) * H,
    depth: fz,
    scale: H / (2 * fz * tanHalfY), // screen px per 1.0 world unit at depth fz
  };
}

export function paperDropHeight(t, landTime, dropDur = 0.55, startH = 0.085) {
  const tStart = landTime - dropDur;
  if (t <= tStart) return startH;
  if (t >= landTime) {
    const dt = t - landTime;
    if (dt > 0.35) return 0;
    return Math.abs(Math.sin(dt * 18)) * Math.exp(-dt * 14) * 0.0018;
  }
  const u = (t - tStart) / dropDur;
  return startH * (1 - (1 - Math.pow(1 - u, 2.35)));
}
