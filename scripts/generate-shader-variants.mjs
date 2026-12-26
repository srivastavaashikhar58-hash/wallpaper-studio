import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = '/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio';
const PUBLIC_WP = path.join(ROOT, 'public/wallpapers');
const THUMBS_DIR = path.join(PUBLIC_WP, 'thumbs');
const VARIANTS_DIR = path.join(PUBLIC_WP, 'variants');
const TMP_DIR = path.join(ROOT, '.tmp-render-ppm');

fs.mkdirSync(THUMBS_DIR, { recursive: true });
fs.mkdirSync(VARIANTS_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// Deterministic fast noise helpers (pre-computed lookup free, clean JS math)
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return mix(mix(a, b, u), mix(c, d, u), v);
}

function fbm(x, y, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function aces(x) {
  const a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e));
}

function toSrgb(x) {
  const v = clamp(x);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

// Fast sRGB LUT for speed at 4K
const SRGB_LUT = new Uint8Array(4096);
for (let i = 0; i < 4096; i++) {
  SRGB_LUT[i] = Math.round(toSrgb(aces(i / 4095 * 4.0)) * 255);
}

function writeJpg(outPath, width, height, shadePixel, quality = 90) {
  const header = Buffer.from(`P6\n${width} ${height}\n255\n`, 'ascii');
  const rgb = Buffer.allocUnsafe(width * height * 3);
  const invW = 1 / Math.max(1, width - 1);
  const invH = 1 / Math.max(1, height - 1);
  let idx = 0;

  for (let y = 0; y < height; y++) {
    const v = y * invH;
    for (let x = 0; x < width; x++) {
      const u = x * invW;
      const [r0, g0, b0] = shadePixel(u, v, x, y, width, height);
      const grain = (hash2(x * 0.71 + 13.7, y * 0.73 + 5.1) - 0.5) * 0.004;
      const ri = Math.min(4095, Math.max(0, Math.round((r0 + grain) * 1023.75)));
      const gi = Math.min(4095, Math.max(0, Math.round((g0 + grain) * 1023.75)));
      const bi = Math.min(4095, Math.max(0, Math.round((b0 + grain) * 1023.75)));
      rgb[idx++] = SRGB_LUT[ri];
      rgb[idx++] = SRGB_LUT[gi];
      rgb[idx++] = SRGB_LUT[bi];
    }
  }

  const ppmPath = path.join(TMP_DIR, `${path.basename(outPath, '.jpg')}-${width}x${height}.ppm`);
  fs.writeFileSync(ppmPath, Buffer.concat([header, rgb]));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), ppmPath, '--out', outPath], {
    stdio: 'ignore',
  });
  fs.unlinkSync(ppmPath);
}

function resizeJpg(srcPath, outPath, width, height, quality = 88) {
  execFileSync(
    'sips',
    ['-z', String(height), String(width), '-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), srcPath, '--out', outPath],
    { stdio: 'ignore' }
  );
}

function makeThumb(srcPath, thumbPath, maxDim = 640) {
  execFileSync(
    'sips',
    ['-Z', String(maxDim), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', srcPath, '--out', thumbPath],
    { stdio: 'ignore' }
  );
}

// --- Aspect-aware procedural shaders (compose cleanly at portrait, tablet, 16:9, and 21:9!) ---

const SHADERS = {
  'minimal-horizon-fog': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    const isPortrait = aspect < 0.9;
    const horizon = isPortrait ? 0.54 : 0.535;
    const dist = Math.abs(v - horizon);
    const mistWave = fbm(u * 3.8 * Math.max(0.75, aspect * 0.55) + 1.2, v * 5.0 + 0.4, 4);
    const fineMist = fbm(u * 8.0 * Math.max(0.75, aspect * 0.55), v * 11.0 + 3.1, 3);

    let r, g, b;
    if (v < horizon) {
      const t = Math.pow(v / horizon, 1.35);
      r = mix(0.032, 0.19, t);
      g = mix(0.042, 0.225, t);
      b = mix(0.058, 0.275, t);
      const dawnGlow = Math.exp(-Math.pow((u - 0.38) * 2.1, 2)) * Math.exp(-dist * 12.0);
      r += dawnGlow * 0.16;
      g += dawnGlow * 0.11;
      b += dawnGlow * 0.08;
    } else {
      const t = Math.pow((v - horizon) / (1 - horizon), 0.72);
      const ripple = (fbm(u * 12.0 * Math.max(0.8, aspect * 0.6), (v - horizon) * 60.0 + mistWave * 0.8, 3) - 0.5) * 0.025;
      r = mix(0.14, 0.016, t) + ripple;
      g = mix(0.165, 0.022, t) + ripple;
      b = mix(0.205, 0.032, t) + ripple * 1.1;
      const reflectGlow = Math.exp(-Math.pow((u - 0.38) * 2.3, 2)) * Math.exp(-dist * 16.0);
      r += reflectGlow * 0.12;
      g += reflectGlow * 0.085;
      b += reflectGlow * 0.06;
    }

    const fogBand = Math.exp(-Math.pow(dist * (8.5 - mistWave * 3.0), 2));
    r = mix(r, 0.24 + fineMist * 0.04, fogBand * 0.48);
    g = mix(g, 0.265 + fineMist * 0.04, fogBand * 0.48);
    b = mix(b, 0.305 + fineMist * 0.045, fogBand * 0.48);

    const vig = 1.0 - smoothstep(0.45, 1.08, Math.hypot((u - 0.5) * 1.25, (v - 0.5) * 1.5)) * 0.42;
    return [r * vig, g * vig, b * vig];
  },

  'minimal-paper-arches': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    const scale = aspect > 1.2 ? Math.min(1.45, aspect * 0.85) : 1.0;
    const px = ((u - 0.5) * aspect) / scale;
    const py = (v - (aspect > 1.2 ? 0.68 : 0.62)) / (aspect > 1.2 ? 1.15 : 1.0);

    const fiber = (fbm(u * 65, v * 65, 2) - 0.5) * 0.012 + (fbm(u * 18, v * 18, 3) - 0.5) * 0.012;
    let r = 0.018, g = 0.019, b = 0.022;
    const lightDx = 0.022;
    const lightDy = 0.032;

    const layers = [
      { cx: 0.0, cy: 0.04, rad: 0.14, base: [0.16, 0.15, 0.14] },
      { cx: 0.0, cy: 0.04, rad: 0.215, base: [0.115, 0.112, 0.108] },
      { cx: 0.0, cy: 0.04, rad: 0.295, base: [0.078, 0.079, 0.082] },
      { cx: 0.0, cy: 0.04, rad: 0.385, base: [0.052, 0.054, 0.058] },
      { cx: 0.0, cy: 0.04, rad: 0.49, base: [0.032, 0.034, 0.039] },
    ];

    const archDist = (x, y, cx, cy, rad) => {
      const dx = x - cx;
      const dy = y - cy;
      if (dy <= 0) return Math.hypot(dx, dy) - rad;
      return Math.abs(dx) - rad;
    };

    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      const d = archDist(px, py, L.cx, L.cy, L.rad);
      const dShadow = archDist(px - lightDx * (1 + i * 0.08), py - lightDy * (1 + i * 0.08), L.cx, L.cy, L.rad);
      const shadowMask = 1.0 - smoothstep(-0.042, 0.008, dShadow);
      const darken = mix(1.0, 0.36, shadowMask * smoothstep(-0.08, 0.04, d));
      r *= darken; g *= darken; b *= darken;

      const sheetMask = smoothstep(-0.0022, 0.0022, d);
      if (sheetMask > 0) {
        const wash = clamp(0.68 - u * 0.48 - v * 0.32, 0, 1);
        const rim = Math.exp(-Math.abs(d) * 190) * clamp(-((px - L.cx) * 0.7 + (py - L.cy) * 0.7) * 5.0 + 0.55, 0, 1);
        const sr = L.base[0] * (0.85 + wash * 0.72) + rim * 0.14 + fiber;
        const sg = L.base[1] * (0.85 + wash * 0.65) + rim * 0.12 + fiber;
        const sb = L.base[2] * (0.85 + wash * 0.58) + rim * 0.095 + fiber;
        r = mix(r, sr, sheetMask);
        g = mix(g, sg, sheetMask);
        b = mix(b, sb, sheetMask);
      }
    }

    const innerD = archDist(px, py, 0, 0.04, 0.14);
    if (innerD < 0) {
      const glow = clamp(1.0 - (u * 0.6 + v * 0.5), 0.15, 1.0);
      r += 0.11 * glow; g += 0.088 * glow; b += 0.068 * glow;
    }

    return [r, g, b];
  },

  'arch-horizon-colonnade': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    const isNarrow = aspect < 1.0;
    const horizon = isNarrow ? 0.56 : 0.60;
    const isWater = v > horizon;
    const sv = isWater ? horizon - (v - horizon) * 1.04 : v;

    const skyT = clamp(sv / horizon);
    let r = mix(0.006, 0.085, Math.pow(skyT, 1.8));
    let g = mix(0.009, 0.072, Math.pow(skyT, 1.6));
    let b = mix(0.016, 0.098, Math.pow(skyT, 1.35));

    const duskCenter = isNarrow ? 0.55 : 0.62;
    const dusk = Math.exp(-Math.pow((u - duskCenter) * 2.1, 2)) * Math.exp(-Math.pow((sv - horizon) * 5.2, 2));
    r += dusk * 0.34;
    g += dusk * 0.16;
    b += dusk * 0.075;

    const concreteTex = (x, y) => (fbm(x * 26, y * 18, 3) - 0.5) * 0.008;

    if (sv > horizon - 0.018 && sv <= horizon) {
      r = 0.012; g = 0.013; b = 0.017;
    }

    // Scale horizontal wing proportionally for narrow vs ultrawide canvases
    const wallEnd = isNarrow ? 0.64 : aspect > 2.0 ? 0.38 : 0.44;
    const winL = isNarrow ? 0.24 : aspect > 2.0 ? 0.16 : 0.19;
    const winR = isNarrow ? 0.48 : aspect > 2.0 ? 0.29 : 0.35;
    const roofEnd = isNarrow ? 0.90 : aspect > 2.0 ? 0.66 : 0.72;
    const pillarL = roofEnd - 0.036;
    const pillarR = roofEnd - 0.01;

    const inMainWall = u < wallEnd && sv < horizon && sv > 0.19;
    const inWindowOpening = u >= winL && u <= winR && sv >= 0.29 && sv <= horizon - 0.04;
    const inOverhang = u >= 0.0 && u <= roofEnd && sv >= 0.155 && sv <= 0.205;
    const inPillar = u >= pillarL && u <= pillarR && sv >= 0.205 && sv <= horizon;

    if (inMainWall && !inWindowOpening) {
      const tex = concreteTex(u, sv);
      const shade = mix(0.014, 0.028, smoothstep(0.0, wallEnd, u));
      const edgeGlow = smoothstep(wallEnd - 0.025, wallEnd, u) * dusk * 0.18;
      r = shade + edgeGlow + tex;
      g = shade * 1.02 + edgeGlow * 0.55 + tex;
      b = shade * 1.15 + edgeGlow * 0.32 + tex;
    }

    if (inWindowOpening) {
      const winT = clamp((sv - 0.29) / (horizon - 0.33));
      const winCenter = (winL + winR) * 0.5;
      const glow = Math.exp(-Math.pow((u - winCenter) * 8.5, 2)) * Math.pow(1 - winT * 0.55, 1.4);
      r = 0.03 + glow * 0.42;
      g = 0.02 + glow * 0.21;
      b = 0.016 + glow * 0.075;
      if (sv < 0.31 || u < winL + 0.015) {
        r *= 0.38; g *= 0.38; b *= 0.38;
      }
    }

    if (inOverhang) {
      const tex = concreteTex(u, sv);
      const underside = smoothstep(0.188, 0.205, sv);
      r = mix(0.014, 0.036, underside) + underside * dusk * 0.12 + tex;
      g = mix(0.015, 0.034, underside) + underside * dusk * 0.065 + tex;
      b = mix(0.020, 0.042, underside) + underside * dusk * 0.03 + tex;
    }

    if (inPillar) {
      const side = (u - pillarL) / (pillarR - pillarL);
      const rim = smoothstep(0.75, 1.0, side) * 0.065;
      r = 0.01 + rim * 1.1;
      g = 0.011 + rim * 0.65;
      b = 0.015 + rim * 0.4;
    }

    if (isWater) {
      const ripple = (fbm(u * 20.0, (v - horizon) * 120.0, 3) - 0.5) * 0.085;
      const depth = clamp((v - horizon) / (1 - horizon));
      const atten = mix(0.84, 0.24, Math.pow(depth, 0.72));
      r = r * atten * (1 + ripple);
      g = g * atten * (1 + ripple);
      b = b * atten * (1 + ripple * 1.1);
      const seam = Math.exp(-Math.abs(v - horizon) * 280);
      r += seam * 0.022;
      g += seam * 0.022;
      b += seam * 0.026;
    }

    const vig = 1.0 - smoothstep(0.42, 1.08, Math.hypot((u - 0.5) * 1.05, (v - 0.5) * 1.25)) * 0.36;
    return [r * vig, g * vig, b * vig];
  },

  'digital-amber-monolith': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    const groundY = aspect > 1.2 ? 0.72 : 0.725;
    const isGround = v > groundY;
    const mirrorV = isGround ? groundY - (v - groundY) * 1.18 : v;

    // Keep physical aspect proportions consistent across portrait, desktop, and ultrawide
    const px = (u - 0.5) * aspect;
    const mistN = fbm(px * 4.5 + 4.1, mirrorV * 4.2 + 0.8, 4);
    let r = mix(0.012, 0.048, Math.pow(clamp(mirrorV / groundY), 1.4));
    let g = mix(0.015, 0.056, Math.pow(clamp(mirrorV / groundY), 1.4));
    let b = mix(0.022, 0.072, Math.pow(clamp(mirrorV / groundY), 1.4));

    const farRidge = 0.56 - 0.08 * fbm(px * 3.8 + 0.5, 1.4, 3) - 0.045 * Math.cos(clamp(Math.abs(px) * 1.2, 0, Math.PI * 0.5));
    const midRidge = 0.64 - 0.07 * fbm(px * 6.0 + 3.7, 2.9, 3) - 0.03 * Math.min(1.4, Math.abs(px));

    if (mirrorV > farRidge) {
      r = 0.018; g = 0.022; b = 0.03;
    }

    const slitDist = Math.hypot(px * 1.25, (mirrorV - 0.49) * 1.05);
    const amberScatter = Math.exp(-slitDist * 3.6) * (0.65 + 0.45 * mistN);
    const coreScatter = Math.exp(-Math.pow(px * 14.0, 2)) * smoothstep(0.18, 0.34, mirrorV) * smoothstep(0.76, 0.64, mirrorV);
    r += amberScatter * 0.34 + coreScatter * 0.52;
    g += amberScatter * 0.14 + coreScatter * 0.22;
    b += amberScatter * 0.035 + coreScatter * 0.06;

    if (mirrorV > midRidge) {
      const ridgeFog = smoothstep(midRidge, groundY, mirrorV) * 0.55;
      r = mix(0.01, 0.045 + amberScatter * 0.16, ridgeFog);
      g = mix(0.012, 0.038 + amberScatter * 0.07, ridgeFog);
      b = mix(0.016, 0.046 + amberScatter * 0.02, ridgeFog);
    }

    const monoHalfW = 0.072;
    const monoTop = 0.175;
    const inMono = Math.abs(px) < monoHalfW && mirrorV >= monoTop && mirrorV <= groundY;
    if (inMono) {
      const side = px / monoHalfW;
      const micro = (fbm(px * 45, mirrorV * 60, 2) - 0.5) * 0.008;
      const rim = smoothstep(0.84, 1.0, Math.abs(side));
      r = 0.009 + rim * 0.055 + micro;
      g = 0.011 + rim * 0.048 + micro;
      b = 0.015 + rim * 0.058 + micro;

      const slitX = Math.abs(px);
      const inSlitV = smoothstep(0.245, 0.27, mirrorV) * smoothstep(0.71, 0.68, mirrorV);
      const slitCore = Math.exp(-Math.pow(slitX / 0.0028, 2)) * inSlitV;
      const slitHalo = Math.exp(-Math.pow(slitX / 0.021, 2)) * inSlitV;
      r += slitCore * 2.8 + slitHalo * 0.38;
      g += slitCore * 1.45 + slitHalo * 0.14;
      b += slitCore * 0.45 + slitHalo * 0.03;
    }

    const valleyFog = Math.exp(-Math.pow((mirrorV - groundY + 0.02) * 14.0, 2)) * (0.45 + 0.55 * mistN);
    const fogAllow = inMono ? 0.2 : 0.72;
    r = mix(r, 0.065 + amberScatter * 0.28, valleyFog * fogAllow);
    g = mix(g, 0.06 + amberScatter * 0.12, valleyFog * fogAllow);
    b = mix(b, 0.072 + amberScatter * 0.04, valleyFog * fogAllow);

    if (isGround) {
      const tex = (fbm(px * 32.0, (v - groundY) * 85.0, 3) - 0.5) * 0.16;
      const depth = clamp((v - groundY) / (1 - groundY));
      const fade = mix(0.84, 0.22, Math.pow(depth, 0.8));
      r = r * fade * (0.9 + tex);
      g = g * fade * (0.9 + tex);
      b = b * fade * (0.92 + tex);

      const streak = Math.exp(-Math.pow(px / (0.008 + depth * 0.022), 2)) * Math.exp(-depth * 3.1);
      const shimmer = 0.7 + 0.5 * fbm(px * 45, v * 120, 2);
      r += streak * shimmer * 0.85;
      g += streak * shimmer * 0.36;
      b += streak * shimmer * 0.08;
    }

    const vig = 1.0 - smoothstep(0.45, 1.15, Math.hypot((u - 0.5) * 1.05, (v - 0.48) * 1.25)) * 0.46;
    return [r * vig, g * vig, b * vig];
  },

  'digital-synth-topography': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    let r = 0.0055;
    let g = 0.0068;
    let b = 0.0105;

    const evalElev = (uu, vv) => {
      const px = uu * 2.15 * aspect;
      const py = vv * 2.15;
      const wx = fbm(px + 1.1, py + 2.3, 3) * 0.75;
      const wy = fbm(px + 5.4, py + 0.7, 3) * 0.75;
      return fbm(px + wx, py + wy, 3);
    };

    const eps = 0.0014;
    const h = evalElev(u, v);
    const hx = (evalElev(u + eps, v) - h) / eps;
    const hy = (evalElev(u, v + eps) - h) / eps;
    const gradPerPx = Math.hypot(hx / width, hy / height);

    const shade = clamp(0.5 + (hx * 0.35 - hy * 0.55));
    r += shade * 0.008;
    g += shade * 0.010;
    b += shade * 0.015;

    const levels = 28.0;
    const f = h * levels;
    const distMinorPx = Math.abs(f - Math.round(f)) / Math.max(gradPerPx * levels, 1e-4);
    const minor = 1.0 - smoothstep(0.5, 1.55, distMinorPx);

    const fMajor = f / 5.0;
    const distMajorPx = Math.abs(fMajor - Math.round(fMajor)) / Math.max(gradPerPx * (levels / 5.0), 1e-4);
    const major = 1.0 - smoothstep(0.75, 2.0, distMajorPx);

    const spot = Math.exp(-Math.pow((u - 0.52) * 1.45, 2) - Math.pow((v - 0.48) * 1.7, 2));
    const softLight = 0.24 + 0.76 * spot;

    r += (minor * 0.09 + major * 0.28) * softLight;
    g += (minor * 0.095 + major * 0.27) * softLight;
    b += (minor * 0.115 + major * 0.255) * softLight;

    return [r, g, b];
  },

  'digital-lunar-halo': (u, v, _x, _y, width, height) => {
    const aspect = width / height;
    const px = (u - 0.5) * aspect;
    const py = v - 0.485;
    const dist = Math.hypot(px, py);
    const angle = Math.atan2(py, px);
    const rad = aspect > 1.5 ? 0.225 : aspect < 0.7 ? 0.175 : 0.215;

    const dust = fbm(u * 5.0 + 2.2, v * 5.5 + 1.1, 3);
    let r = 0.008 + dust * 0.009;
    let g = 0.009 + dust * 0.011;
    let b = 0.014 + dust * 0.015;

    const warmSide = Math.pow(Math.max(0, Math.cos(angle + 0.75)), 2.0);
    const coolSide = Math.pow(Math.max(0, Math.cos(angle - 2.38)), 2.2);

    const outer = Math.max(0, dist - rad);
    const corona = Math.exp(-outer * 7.5) * smoothstep(rad - 0.01, rad + 0.003, dist);
    const wideGlow = Math.exp(-outer * 2.7) * smoothstep(rad - 0.02, rad + 0.04, dist);
    const rays = 0.86 + 0.24 * fbm(Math.cos(angle) * 2.8 + 3.0, Math.sin(angle) * 2.8 + dist * 6.0, 3);

    r += (corona * rays * (0.48 + warmSide * 0.95 + coolSide * 0.22)) + wideGlow * (0.04 + warmSide * 0.09);
    g += (corona * rays * (0.44 + warmSide * 0.55 + coolSide * 0.42)) + wideGlow * (0.038 + warmSide * 0.055 + coolSide * 0.045);
    b += (corona * rays * (0.42 + warmSide * 0.25 + coolSide * 0.78)) + wideGlow * (0.05 + coolSide * 0.085);

    const edge = Math.exp(-Math.pow((dist - rad) / 0.0032, 2));
    r += edge * (0.45 + warmSide * 1.1 + coolSide * 0.45);
    g += edge * (0.45 + warmSide * 0.72 + coolSide * 0.62);
    b += edge * (0.48 + warmSide * 0.35 + coolSide * 0.95);

    if (dist < rad) {
      const nz = Math.sqrt(Math.max(0, 1 - (dist / rad) ** 2));
      const surfaceTex = (fbm(px * 16, py * 16, 3) - 0.5) * 0.01;
      const fresnel = Math.pow(1 - nz, 4.2);
      const rimLight = fresnel * (0.14 + warmSide * 0.36 + coolSide * 0.22);
      r = 0.006 + surfaceTex + rimLight * (0.9 + warmSide * 0.4);
      g = 0.007 + surfaceTex + rimLight * (0.85 + coolSide * 0.2);
      b = 0.010 + surfaceTex + rimLight * (0.9 + coolSide * 0.5);
    }

    return [r, g, b];
  },
};

// Native render targets per device format (highest resolution rendered directly, smaller sizes cleanly downsampled from same ratio!)
const FORMAT_SPECS = [
  {
    key: 'phone-9-195',
    master: { w: 1170, h: 2532, quality: 88 },
    derived: [],
  },
  {
    key: 'phone-9-16',
    master: { w: 1080, h: 1920, quality: 88 },
    derived: [],
  },
  {
    key: 'tablet-portrait-3-4',
    master: { w: 1536, h: 2048, quality: 88 },
    derived: [],
  },
  {
    key: 'tablet-landscape-4-3',
    master: { w: 2048, h: 1536, quality: 88 },
    derived: [],
  },
  {
    key: 'desktop-16-9',
    // Genuine 4K UHD master, cleanly downsampled to QHD and Full HD
    master: { w: 3840, h: 2160, quality: 86 },
    derived: [
      { w: 2560, h: 1440, quality: 88 },
      { w: 1920, h: 1080, quality: 90 },
    ],
  },
  {
    key: 'ultrawide-21-9',
    // Genuine 3440x1440 UWQHD master, cleanly downsampled to WFHD
    master: { w: 3440, h: 1440, quality: 86 },
    derived: [
      { w: 2560, h: 1080, quality: 88 },
    ],
  },
];

for (const [id, shader] of Object.entries(SHADERS)) {
  const targetDir = path.join(VARIANTS_DIR, id);
  fs.mkdirSync(targetDir, { recursive: true });

  for (const spec of FORMAT_SPECS) {
    const masterPath = path.join(targetDir, `${spec.key}-${spec.master.w}x${spec.master.h}.jpg`);
    writeJpg(masterPath, spec.master.w, spec.master.h, shader, spec.master.quality);
    console.log(`  [${id}] rendered ${spec.key} ${spec.master.w}x${spec.master.h}`);

    for (const d of spec.derived) {
      const derivedPath = path.join(targetDir, `${spec.key}-${d.w}x${d.h}.jpg`);
      resizeJpg(masterPath, derivedPath, d.w, d.h, d.quality);
      console.log(`  [${id}] derived  ${spec.key} ${d.w}x${d.h}`);
    }
  }

  // Generate crisp lightweight gallery thumbnail directly from the existing source preview file
  const sourceJpg = path.join(PUBLIC_WP, `${id}.jpg`);
  const thumbPath = path.join(THUMBS_DIR, `${id}.jpg`);
  if (fs.existsSync(sourceJpg)) {
    makeThumb(sourceJpg, thumbPath, 640);
  }
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
console.log('Done generating all native procedural shader variants & thumbnails.');
