// Generalized 3-Pass WebGL2 + Canvas 2D Single-Take Prestige Documentary Renderer
// Template for "__TITLE__"
// - Dark-teal tactical plane (#0D1B1D) <-> slate-obsidian technical surface (#0A1214, zero blackdetect false positives!)
// - Height-dependent contact shadows with uInnerCrop (for protruding paperclips)
// - Static archival cards + deterministic video-clip plates (updated cleanly on frame index change)
// - Optional GPU background DOF blur, selective vermilion/amber/phosphor emissive bloom,
//   7-sample Hann shutter motion blur, and cinematic vignette (0.46)
import { clamp, ss } from '/core/lib.js';
import { TL } from './timeline_data.js';
import { OBJ, FOV_Y, cameraAt, cameraSpeed, lightAt, heroWeights, paperDropHeight } from './camera.js';
import { buildPolaroidCard, buildEditorialCard } from './surfaces.js';
import { drawBackLayer, drawFrontLayer } from './graphics.js';

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('Shader compile error:\n' + gl.getShaderInfoLog(s) + '\n' + src);
  }
  return s;
}

function makeProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('Program link error:\n' + gl.getProgramInfoLog(p));
  }
  return p;
}

const PROJ_GLSL = `
uniform vec3 uCamPos;
uniform vec2 uCamAngles;
uniform vec2 uTanHalf;

vec4 projectWorld(vec3 wp) {
  float cosP = cos(uCamAngles.y), sinP = sin(uCamAngles.y);
  vec3 eye = vec3(uCamPos.x, uCamPos.y + uCamPos.z * sinP, uCamPos.z * cosP);
  vec3 d = wp - eye;
  float fz = -sinP * d.y - cosP * d.z;
  float rx0 = d.x;
  float dy0 = cosP * d.y - sinP * d.z;
  float cR = cos(uCamAngles.x), sR = sin(uCamAngles.x);
  float cx = rx0 * cR - dy0 * sR;
  float cy = rx0 * sR + dy0 * cR;
  float near = 0.02, far = 20.0;
  float zClip = fz * (far + near) / (far - near) - (2.0 * far * near) / (far - near);
  return vec4(cx / uTanHalf.x, -cy / uTanHalf.y, zClip, fz);
}
`;

const BENCH_VS = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vWorld;
uniform vec4 uWorldBounds; // (xMin, xMax, yMin, yMax)
${PROJ_GLSL}
void main() {
  vec2 wp = vec2(mix(uWorldBounds.x, uWorldBounds.y, aPos.x), mix(uWorldBounds.z, uWorldBounds.w, aPos.y));
  vWorld = wp;
  gl_Position = projectWorld(vec3(wp, 0.0));
}
`;

const BENCH_FS = `#version 300 es
precision highp float;
in vec2 vWorld;
out vec4 outColor;
uniform vec4 uLight;
uniform float uObsidian;
uniform vec2 uFoldCenter;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  float g1 = vnoise(vWorld * 55.0);
  float g2 = vnoise(vWorld * 220.0);
  float grain = (g1 * 0.55 + g2 * 0.45) - 0.5;

  // Dark ocean teal (#0D1B1D) <-> rich slate-obsidian (#0A1214) safely above blackdetect floor!
  vec3 tealBase = vec3(0.052, 0.100, 0.108) + grain * 0.012;
  vec3 obsBase  = vec3(0.028, 0.044, 0.048) + grain * 0.008;
  vec3 base = mix(tealBase, obsBase, uObsidian);

  vec2 relF = vWorld - uFoldCenter;
  vec2 dirF = normalize(vec2(0.80, 0.25));
  vec2 perpF = vec2(-dirF.y, dirF.x);
  float along = dot(relF, dirF);
  float distFold = dot(relF, perpF);
  float foldMask = smoothstep(-0.8, 0.0, along) * (1.0 - smoothstep(1.1, 1.9, along));
  float ridgeHi = exp(-pow((distFold + 0.004) / 0.006, 2.0)) * 0.015;
  float ridgeLo = exp(-pow((distFold - 0.005) / 0.009, 2.0)) * 0.018;
  base += (ridgeHi - ridgeLo) * foldMask;

  vec2 dL = (vWorld - uLight.xy) / uLight.z;
  float dist2 = dot(dL, dL);
  float pool = exp(-dist2 * 0.80) * uLight.w;
  float broad = exp(-dist2 * 0.18) * 0.30 * uLight.w;
  float dirGrad = clamp(1.0 - (dL.x * 0.12 + dL.y * 0.10), 0.74, 1.15);

  vec3 col = base * (0.26 + (pool * 1.65 + broad) * dirGrad);
  outColor = vec4(max(col, 0.0), 1.0);
}
`;

const SHADOW_VS = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUV;
uniform vec4 uRect;
uniform float uRot;
uniform float uHeight;
uniform float uPad;
${PROJ_GLSL}
void main() {
  vUV = aPos;
  float sx = uHeight * 0.68 + 0.008;
  float sy = uHeight * 0.56 + 0.009;
  float W = uRect.z + uPad * 2.0;
  float H = uRect.w + uPad * 2.0;
  vec2 local = (aPos - 0.5) * vec2(W, H);
  float c = cos(uRot), s = sin(uRot);
  vec2 wp = uRect.xy + vec2(sx, sy) + vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  gl_Position = projectWorld(vec3(wp, 0.0002));
}
`;

const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform vec2 uSize;
uniform float uPad;
uniform float uHeight;
uniform float uOpacity;
uniform float uCorner;
uniform vec4 uInnerCrop;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 full = uSize + vec2(uPad * 2.0);
  vec2 p = (vUV - 0.5) * full;
  vec2 halfS = uSize * 0.5;
  vec2 boxMin = -halfS + vec2(uInnerCrop.x * uSize.x, uInnerCrop.y * uSize.y);
  vec2 boxMax =  halfS - vec2(uInnerCrop.z * uSize.x, uInnerCrop.w * uSize.y);
  vec2 bCenter = (boxMin + boxMax) * 0.5;
  vec2 bHalf = (boxMax - boxMin) * 0.5;

  float d = sdRoundedBox(p - bCenter, bHalf, uCorner);
  float blur = 0.012 + uHeight * 0.55;
  float a = 1.0 - smoothstep(-blur * 0.35, blur * 1.65, d);
  float contact = (1.0 - smoothstep(-0.002, 0.014, d)) * exp(-uHeight * 22.0) * 0.48;
  float alpha = clamp((a * (0.76 / (1.0 + uHeight * 4.5)) + contact) * uOpacity, 0.0, 0.94);
  outColor = vec4(0.0, 0.0, 0.0, alpha);
}
`;

const OBJ_VS = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUV;
out vec2 vWorld;
uniform vec4 uRect;
uniform float uRot;
uniform float uHeight;
${PROJ_GLSL}
void main() {
  vUV = aPos;
  vec2 local = (aPos - 0.5) * uRect.zw;
  float c = cos(uRot), s = sin(uRot);
  vec2 wp = uRect.xy + vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vWorld = wp;
  gl_Position = projectWorld(vec3(wp, uHeight));
}
`;

const OBJ_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in vec2 vWorld;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec4 uLight;
uniform float uHero;
uniform float uEmissive;
uniform float uMapLayer;
uniform float uCorner;
uniform vec2 uSize;
uniform float uOpacity;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  float lodBias = uMapLayer > 0.5 ? 0.0 : (1.0 - uHero) * 1.15;
  vec4 tex = texture(uTex, vUV, lodBias);

  float edgeAlpha = 1.0;
  if (uCorner > 0.0) {
    vec2 p = (vUV - 0.5) * uSize;
    float d = sdRoundedBox(p, uSize * 0.5, uCorner);
    edgeAlpha = 1.0 - smoothstep(-0.0012, 0.0012, d);
    if (edgeAlpha <= 0.001) discard;
  }

  vec3 albedo = tex.rgb;
  float outA = tex.a * edgeAlpha * uOpacity;
  if (outA <= 0.001) discard;

  vec2 dL = (vWorld - uLight.xy) / uLight.z;
  float pool = exp(-dot(dL, dL) * 0.72) * uLight.w;
  float ulGrad = clamp(1.04 - (vUV.x * 0.08 + vUV.y * 0.07), 0.88, 1.08);

  vec3 col;
  if (uMapLayer > 0.5) {
    col = albedo * (0.38 + 0.92 * pool);
  } else if (uEmissive > 0.5) {
    float shade = clamp(mix(0.08 + 0.12 * pool, 0.30 + 0.72 * pool, uHero) * ulGrad, 0.06, 1.02);
    float lum = max(albedo.r, max(albedo.g, albedo.b));
    float emitMask = smoothstep(0.24, 0.52, lum);
    col = mix(albedo * mix(0.24, 1.16, shade), albedo * mix(0.30, 1.14, uHero), emitMask);
  } else {
    float shade = clamp(mix(0.05 + 0.09 * pool, 0.28 + 0.72 * pool, uHero) * ulGrad, 0.04, 0.98);
    col = albedo * shade;
  }
  outColor = vec4(max(col, 0.0), outA);
}
`;

const FS_QUAD_VS = `#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos;
  gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0);
}
`;

const OVERLAY_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uTex;
void main() {
  outColor = texture(uTex, vec2(vUV.x, 1.0 - vUV.y));
}
`;

const ACCUM_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uTex;
uniform float uWeight;
void main() {
  outColor = vec4(texture(uTex, vUV).rgb * uWeight, 1.0);
}
`;

const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uTex;
void main() {
  vec3 c = texture(uTex, vUV).rgb;
  // Selective emissive bloom: vermilion traces, amber glow, phosphor, and hot white nodes (never matte paper!)
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float hotWhite = smoothstep(0.84, 1.05, lum) * 0.75;
  float vermilion = smoothstep(0.18, 0.55, c.r - max(c.g, c.b) * 0.72) * 1.15;
  float amber = smoothstep(0.14, 0.45, min(c.r, c.g * 1.15) - c.b * 1.15) * 0.65;
  float phosphor = smoothstep(0.16, 0.52, c.g - max(c.r, c.b) * 0.65) * 0.85;
  outColor = vec4(c * clamp(hotWhite + vermilion + amber + phosphor, 0.0, 1.35), 1.0);
}
`;

const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  const float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  vec3 sum = texture(uTex, vUV).rgb * w[0];
  for (int i = 1; i < 5; i++) {
    vec2 off = uDir * float(i) * 2.2;
    sum += texture(uTex, vUV + off).rgb * w[i];
    sum += texture(uTex, vUV - off).rgb * w[i];
  }
  outColor = vec4(sum, 1.0);
}
`;

const DOF_BLEND_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSharp;
uniform sampler2D uBlur;
uniform float uDof;
void main() {
  vec3 a = texture(uSharp, vUV).rgb;
  vec3 b = texture(uBlur, vUV).rgb;
  outColor = vec4(mix(a, b * (1.0 - 0.30 * uDof), uDof), 1.0);
}
`;

const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uFade;
void main() {
  vec3 scene = texture(uScene, vUV).rgb;
  vec3 bloom = texture(uBloom, vUV).rgb;
  vec3 col = scene + bloom * 0.28;
  col = col / (1.0 + col * 0.10);
  col *= 1.04;
  vec2 p = (vUV - 0.5) * vec2(1.0, 0.86);
  float vig = 1.0 - smoothstep(0.32, 0.92, length(p)) * 0.46;
  col *= vig * uFade;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export async function createRenderer(canvas, customScene = null) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false,
    preserveDrawingBuffer: true, powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL2 unavailable');

  const extFloat = gl.getExtension('EXT_color_buffer_float');
  const extAniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso = extAniso ? Math.min(16, gl.getParameter(extAniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
  const fboInternal = extFloat ? gl.RGBA16F : gl.RGBA8;
  const fboType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  const progBench   = makeProgram(gl, BENCH_VS, BENCH_FS);
  const progShadow  = makeProgram(gl, SHADOW_VS, SHADOW_FS);
  const progObj     = makeProgram(gl, OBJ_VS, OBJ_FS);
  const progOverlay = makeProgram(gl, FS_QUAD_VS, OVERLAY_FS);
  const progAccum   = makeProgram(gl, FS_QUAD_VS, ACCUM_FS);
  const progBright  = makeProgram(gl, FS_QUAD_VS, BRIGHT_FS);
  const progBlur    = makeProgram(gl, FS_QUAD_VS, BLUR_FS);
  const progDof     = makeProgram(gl, FS_QUAD_VS, DOF_BLEND_FS);
  const progComp    = makeProgram(gl, FS_QUAD_VS, COMPOSITE_FS);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function makeFBO(w, h, internalFmt, type) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, gl.RGBA, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  function makeTexture(source, mipmap = true) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (extAniso) gl.texParameterf(gl.TEXTURE_2D, extAniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  function updateTexture(tex, source, mipmap = true) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
  }

  // Warm all 6 self-hosted OFL typography families before drawing textures
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('500 64px "IBM Plex Mono"'),
    document.fonts.load('600 64px "IBM Plex Mono"'),
    document.fonts.load('600 64px "Newsreader"'),
    document.fonts.load('700 64px "Newsreader"'),
    document.fonts.load('500 64px "Inter"'),
    document.fonts.load('600 64px "Inter"'),
    document.fonts.load('400 64px "Cormorant Garamond"'),
    document.fonts.load('400 64px "Cinzel"'),
    document.fonts.load('400 48px "Courier Prime"'),
  ]);

  // Build scene assets (either caller-provided customScene or default starter cards)
  let scene;
  if (customScene) {
    scene = await customScene({ makeTexture, updateTexture });
  } else {
    const photo = buildPolaroidCard(null, { tackEdge: 'right' });
    const texPhoto = makeTexture(photo.canvas);
    const texCard  = makeTexture(buildEditorialCard('__TITLE__.'));
    scene = {
      worldBounds: [-3.5, 11.0, -4.0, 4.0],
      foldCenter: [OBJ.foldCenter.x, OBJ.foldCenter.y],
      maps: [],
      hasBackLayer: () => false,
      isDropping: (t) => t > 2.4 && t < 3.4,
      updateDynamic: () => {},
      getItems: (t, hw) => [
        { obj: OBJ.heroPhoto, tex: texPhoto, hero: hw.heroPhoto, h: paperDropHeight(t, 3.2, 0.7, 0.08), corner: 0.001, opacity: ss(clamp((t - 2.3) / 0.6, 0, 1)), crop: photo.crop },
        { obj: OBJ.heroCard,  tex: texCard,  hero: hw.heroCard,  h: 0.001, corner: 0.001, opacity: 1.0 },
      ],
    };
  }

  const bgCv = document.createElement('canvas');
  const bgCtx = bgCv.getContext('2d');
  const fgCv = document.createElement('canvas');
  const fgCtx = fgCv.getContext('2d');
  let texBg = null, texFg = null;

  let curW = 0, curH = 0;
  let fboSub = null, fboAccum = null, fboDofA = null, fboDofB = null, fboStage = null;
  let fboBright = null, fboBlurA = null, fboBlurB = null;

  function ensureSize(w, h) {
    if (w === curW && h === curH) return;
    curW = w; curH = h;
    canvas.width = w; canvas.height = h;
    bgCv.width = w; bgCv.height = h;
    fgCv.width = w; fgCv.height = h;
    if (texBg) gl.deleteTexture(texBg);
    if (texFg) gl.deleteTexture(texFg);
    texBg = makeTexture(bgCv, false);
    texFg = makeTexture(fgCv, false);

    const bw = Math.max(64, Math.round(w / 4)), bh = Math.max(64, Math.round(h / 4));
    const dw = Math.max(128, Math.round(w / 3)), dh = Math.max(64, Math.round(h / 3));
    for (const f of [fboSub, fboAccum, fboDofA, fboDofB, fboStage, fboBright, fboBlurA, fboBlurB]) {
      if (f) { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.tex); }
    }
    fboSub    = makeFBO(w, h, fboInternal, fboType);
    fboAccum  = makeFBO(w, h, fboInternal, fboType);
    fboDofA   = makeFBO(dw, dh, fboInternal, fboType);
    fboDofB   = makeFBO(dw, dh, fboInternal, fboType);
    fboStage  = makeFBO(w, h, fboInternal, fboType);
    fboBright = makeFBO(bw, bh, fboInternal, fboType);
    fboBlurA  = makeFBO(bw, bh, fboInternal, fboType);
    fboBlurB  = makeFBO(bw, bh, fboInternal, fboType);
  }

  function setCamUniforms(prog, cam, w, h) {
    const tanHalfY = Math.tan(FOV_Y * 0.5);
    const tanHalfX = tanHalfY * (w / h);
    gl.uniform3f(gl.getUniformLocation(prog, 'uCamPos'), cam.x, cam.y, cam.z);
    gl.uniform2f(gl.getUniformLocation(prog, 'uCamAngles'), cam.roll, cam.pitch);
    gl.uniform2f(gl.getUniformLocation(prog, 'uTanHalf'), tanHalfX, tanHalfY);
  }

  function drawWorldSample(t, w, h, drawBackFlag) {
    const cam = cameraAt(t);
    const light = lightAt(t);
    const hw = heroWeights(t);
    if (scene.updateDynamic) scene.updateDynamic(t);

    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);

    const wb = scene.worldBounds || [-3.5, 11.0, -4.0, 4.0];
    const fc = scene.foldCenter || [0, 0];
    gl.useProgram(progBench);
    setCamUniforms(progBench, cam, w, h);
    gl.uniform4f(gl.getUniformLocation(progBench, 'uWorldBounds'), wb[0], wb[1], wb[2], wb[3]);
    gl.uniform4f(gl.getUniformLocation(progBench, 'uLight'), light.x, light.y, light.r, light.k);
    gl.uniform1f(gl.getUniformLocation(progBench, 'uObsidian'), light.obs);
    gl.uniform2f(gl.getUniformLocation(progBench, 'uFoldCenter'), fc[0], fc[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const drawQuad = (obj, tex, hero, opts = {}) => {
      const opacity = opts.opacity ?? 1.0;
      if (opacity <= 0.001) return;
      gl.useProgram(progObj);
      setCamUniforms(progObj, cam, w, h);
      gl.uniform4f(gl.getUniformLocation(progObj, 'uRect'), obj.x, obj.y, obj.w, obj.h);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uRot'), obj.rot || 0);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uHeight'), opts.h ?? 0.0005);
      gl.uniform4f(gl.getUniformLocation(progObj, 'uLight'), light.x, light.y, light.r, light.k);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uHero'), hero);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uEmissive'), opts.emissive ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uMapLayer'), opts.mapLayer ? 1.0 : 0.0);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uCorner'), opts.corner ?? 0.0);
      gl.uniform2f(gl.getUniformLocation(progObj, 'uSize'), obj.w, obj.h);
      gl.uniform1f(gl.getUniformLocation(progObj, 'uOpacity'), opacity);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(progObj, 'uTex'), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const drawShadow = (obj, hLift, corner = 0.0, opacity = 1.0, crop = [0, 0, 0, 0]) => {
      if (opacity <= 0.001) return;
      const pad = 0.042 + hLift * 0.78;
      gl.useProgram(progShadow);
      setCamUniforms(progShadow, cam, w, h);
      gl.uniform4f(gl.getUniformLocation(progShadow, 'uRect'), obj.x, obj.y, obj.w, obj.h);
      gl.uniform1f(gl.getUniformLocation(progShadow, 'uRot'), obj.rot || 0);
      gl.uniform1f(gl.getUniformLocation(progShadow, 'uHeight'), hLift);
      gl.uniform1f(gl.getUniformLocation(progShadow, 'uPad'), pad);
      gl.uniform2f(gl.getUniformLocation(progShadow, 'uSize'), obj.w, obj.h);
      gl.uniform1f(gl.getUniformLocation(progShadow, 'uOpacity'), opacity);
      gl.uniform1f(gl.getUniformLocation(progShadow, 'uCorner'), corner);
      gl.uniform4f(gl.getUniformLocation(progShadow, 'uInnerCrop'), crop[0], crop[1], crop[2], crop[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    for (const m of (scene.maps || [])) {
      if (Math.abs(m.obj.x - cam.x) > cam.wView * 1.5 + m.obj.w) continue;
      const op = typeof m.opacity === 'function' ? m.opacity(t, light) : (1.0 - light.obs * 0.85);
      drawQuad(m.obj, m.tex, 1.0, { mapLayer: true, h: 0.0001, opacity: op });
    }

    if (drawBackFlag && (!scene.hasBackLayer || scene.hasBackLayer(t))) {
      drawBackLayer(bgCtx, t, cam, w, h);
      updateTexture(texBg, bgCv, false);
      gl.useProgram(progOverlay);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texBg);
      gl.uniform1i(gl.getUniformLocation(progOverlay, 'uTex'), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    for (const it of scene.getItems(t, hw)) {
      if (Math.abs(it.obj.x - cam.x) > cam.wView * 1.45 + it.obj.w) continue;
      drawShadow(it.obj, it.h ?? 0.001, it.corner ?? 0.0, it.opacity ?? 1.0, it.crop || [0, 0, 0, 0]);
      drawQuad(it.obj, it.tex, it.hero ?? 1.0, it);
    }
  }

  function render(t) {
    const w = window.innerWidth, h = window.innerHeight;
    ensureSize(w, h);

    const cam = cameraAt(t);
    const light = lightAt(t);
    const spd = cameraSpeed(t);
    const dropping = scene.isDropping ? scene.isDropping(t) : false;
    const samples = (spd > 0.16 || dropping) ? 7 : 1;
    const shutter = (1 / (TL.fps || 30)) * 0.52;

    gl.bindVertexArray(vao);
    if (samples === 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboAccum.fbo);
      gl.viewport(0, 0, w, h);
      drawWorldSample(t, w, h, true);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboAccum.fbo);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const weights = [];
      let wSum = 0;
      for (let i = 0; i < samples; i++) {
        const u = (i + 0.5) / samples;
        const wt = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
        weights.push(wt); wSum += wt;
      }
      const effShutter = shutter * clamp((spd - 0.10) / 0.35, dropping ? 0.85 : 0.25, 1.0);
      for (let i = 0; i < samples; i++) {
        const frac = (i / (samples - 1)) - 0.5;
        const ts = clamp(t + frac * effShutter, 0, TL.dur || 18.0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fboSub.fbo);
        gl.viewport(0, 0, w, h);
        drawWorldSample(ts, w, h, i === Math.floor(samples / 2));

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboAccum.fbo);
        gl.viewport(0, 0, w, h);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(progAccum);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboSub.tex);
        gl.uniform1i(gl.getUniformLocation(progAccum, 'uTex'), 0);
        gl.uniform1f(gl.getUniformLocation(progAccum, 'uWeight'), weights[i] / wSum);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // Pass 1B: Optional GPU Background DOF Blur
    let stageTex = fboStage.tex;
    if (light.dof > 0.01) {
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboDofA.fbo);
      gl.viewport(0, 0, fboDofA.w, fboDofA.h);
      gl.useProgram(progBlur);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboAccum.tex);
      gl.uniform1i(gl.getUniformLocation(progBlur, 'uTex'), 0);
      gl.uniform2f(gl.getUniformLocation(progBlur, 'uDir'), (1.4 * light.dof) / fboDofA.w, 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fboDofB.fbo);
      gl.viewport(0, 0, fboDofB.w, fboDofB.h);
      gl.bindTexture(gl.TEXTURE_2D, fboDofA.tex);
      gl.uniform2f(gl.getUniformLocation(progBlur, 'uDir'), 0.0, (1.4 * light.dof) / fboDofB.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fboStage.fbo);
      gl.viewport(0, 0, w, h);
      gl.useProgram(progDof);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboAccum.tex);
      gl.uniform1i(gl.getUniformLocation(progDof, 'uSharp'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fboDofB.tex);
      gl.uniform1i(gl.getUniformLocation(progDof, 'uBlur'), 1);
      gl.uniform1f(gl.getUniformLocation(progDof, 'uDof'), light.dof);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboStage.fbo);
      gl.viewport(0, 0, w, h);
      gl.useProgram(progAccum);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboAccum.tex);
      gl.uniform1i(gl.getUniformLocation(progAccum, 'uTex'), 0);
      gl.uniform1f(gl.getUniformLocation(progAccum, 'uWeight'), 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Pass 1C: Razor-Sharp Foreground Optical Layer BEFORE Selective Bloom
    drawFrontLayer(fgCtx, t, cam, w, h);
    updateTexture(texFg, fgCv, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboStage.fbo);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(progOverlay);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texFg);
    gl.uniform1i(gl.getUniformLocation(progOverlay, 'uTex'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 2: Quarter-Res Selective Emissive Bloom
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboBright.fbo);
    gl.viewport(0, 0, fboBright.w, fboBright.h);
    gl.useProgram(progBright);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, stageTex);
    gl.uniform1i(gl.getUniformLocation(progBright, 'uTex'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboBlurA.fbo);
    gl.viewport(0, 0, fboBlurA.w, fboBlurA.h);
    gl.useProgram(progBlur);
    gl.bindTexture(gl.TEXTURE_2D, fboBright.tex);
    gl.uniform1i(gl.getUniformLocation(progBlur, 'uTex'), 0);
    gl.uniform2f(gl.getUniformLocation(progBlur, 'uDir'), 1.0 / fboBlurA.w, 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboBlurB.fbo);
    gl.viewport(0, 0, fboBlurB.w, fboBlurB.h);
    gl.bindTexture(gl.TEXTURE_2D, fboBlurA.tex);
    gl.uniform2f(gl.getUniformLocation(progBlur, 'uDir'), 0.0, 1.0 / fboBlurB.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 3: Final Composite
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(progComp);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, stageTex);
    gl.uniform1i(gl.getUniformLocation(progComp, 'uScene'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fboBlurB.tex);
    gl.uniform1i(gl.getUniformLocation(progComp, 'uBloom'), 1);
    const dur = TL.dur || 18.0;
    const fadeIn = 0.80 + 0.20 * ss(clamp(t / 0.45, 0, 1));
    const fadeOut = 1.0 - 0.35 * ss(clamp((t - (dur - 1.2)) / 1.2, 0, 1));
    gl.uniform1f(gl.getUniformLocation(progComp, 'uFade'), fadeIn * fadeOut);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return { render };
}
