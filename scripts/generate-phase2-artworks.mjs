import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = '/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio';
const PUBLIC_WP = path.join(ROOT, 'public/wallpapers');
const THUMBS_DIR = path.join(PUBLIC_WP, 'thumbs');
const VARIANTS_DIR = path.join(PUBLIC_WP, 'variants');
const TMP_DIR = path.join(ROOT, '.tmp-phase2-ppm');

fs.mkdirSync(THUMBS_DIR, { recursive: true });
fs.mkdirSync(VARIANTS_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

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

const SRGB_LUT = new Uint8Array(4096);
for (let i = 0; i < 4096; i++) {
  SRGB_LUT[i] = Math.round(toSrgb(aces((i / 4095) * 4.0)) * 255);
}

function writeJpg(outPath, width, height, shadePixel, quality = 84) {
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
  execFileSync(
    'sips',
    ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), ppmPath, '--out', outPath],
    { stdio: 'ignore' }
  );
  fs.unlinkSync(ppmPath);
}

function resizeJpg(srcPath, outPath, width, height, quality = 84) {
  execFileSync(
    'sips',
    ['-z', String(height), String(width), '-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), srcPath, '--out', outPath],
    { stdio: 'ignore' }
  );
}

function makeThumb(srcPath, thumbPath, maxDim = 640) {
  execFileSync(
    'sips',
    ['-Z', String(maxDim), '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', srcPath, '--out', thumbPath],
    { stdio: 'ignore' }
  );
}

// ---------------------------------------------------------------------------
// 7 brand-new original procedural artworks covering all new V2 categories!
// ---------------------------------------------------------------------------

const PHASE2_SHADERS = {
  // 1. 3D Art — Ray-marched matte obsidian torus with studio silver rim lighting
  '3d-obsidian-torus': {
    sourceSpec: { w: 1024, h: 1024 },
    shade: (u, v, _x, _y, width, height) => {
      const aspect = width / height;
      const px = (u - 0.5) * aspect;
      const py = -(v - 0.5);

      // Subtle dark studio backdrop vignette
      const bgGlow = Math.exp(-Math.hypot(px * 1.6, py * 1.9) * 2.1);
      let r = 0.004 + bgGlow * 0.018;
      let g = 0.004 + bgGlow * 0.019;
      let b = 0.005 + bgGlow * 0.022;

      // Tilted torus SDF in 3D space
      const ro = [0, 0, 2.85];
      const lenD = Math.hypot(px, py, -1.65);
      const rd = [px / lenD, py / lenD, -1.65 / lenD];

      const tiltX = 0.58;
      const tiltY = -0.36;
      const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
      const cy = Math.cos(tiltY), sy = Math.sin(tiltY);

      const map = (x, y, z) => {
        // Rotate Y then X
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        const qx = Math.hypot(x1, z2) - 0.52;
        return Math.hypot(qx, y2) - 0.19;
      };

      let t = 0.6;
      let hit = false;
      for (let i = 0; i < 42; i++) {
        const d = map(ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t);
        if (d < 0.0012) {
          hit = true;
          break;
        }
        t += d;
        if (t > 6.0) break;
      }

      if (hit) {
        const hx = ro[0] + rd[0] * t;
        const hy = ro[1] + rd[1] * t;
        const hz = ro[2] + rd[2] * t;
        const e = 0.0018;
        const nx0 = map(hx + e, hy, hz) - map(hx - e, hy, hz);
        const ny0 = map(hx, hy + e, hz) - map(hx, hy - e, hz);
        const nz0 = map(hx, hy, hz + e) - map(hx, hy, hz - e);
        const nl = Math.hypot(nx0, ny0, nz0) || 1;
        const nx = nx0 / nl, ny = ny0 / nl, nz = nz0 / nl;

        const vx = -rd[0], vy = -rd[1], vz = -rd[2];
        const ndotv = clamp(nx * vx + ny * vy + nz * vz);
        const fresnel = Math.pow(1 - ndotv, 3.6);

        // Two clean monochrome studio softboxes
        const l1 = [0.68, 0.62, 0.39];
        const l2 = [-0.72, -0.35, 0.59];
        const diff1 = clamp(nx * l1[0] + ny * l1[1] + nz * l1[2]);
        const diff2 = clamp(nx * l2[0] + ny * l2[1] + nz * l2[2]);

        // Specular highlight (half-vector)
        const h1x = l1[0] + vx, h1y = l1[1] + vy, h1z = l1[2] + vz;
        const h1l = Math.hypot(h1x, h1y, h1z) || 1;
        const spec1 = Math.pow(clamp((nx * h1x + ny * h1y + nz * h1z) / h1l), 48);

        const h2x = l2[0] + vx, h2y = l2[1] + vy, h2z = l2[2] + vz;
        const h2l = Math.hypot(h2x, h2y, h2z) || 1;
        const spec2 = Math.pow(clamp((nx * h2x + ny * h2y + nz * h2z) / h2l), 28);

        const micro = (fbm(hx * 26, hy * 26 + hz * 18, 2) - 0.5) * 0.008;
        const lum =
          0.012 +
          diff1 * 0.095 +
          diff2 * 0.032 +
          spec1 * 0.85 +
          spec2 * 0.28 +
          fresnel * 0.34 +
          micro;

        r = lum * 0.98;
        g = lum * 1.0;
        b = lum * 1.04;
      }

      return [r, g, b];
    },
  },

  // 2. Landscapes — Midnight alpine silhouettes above misty glacial lake
  'landscape-midnight-peaks': {
    sourceSpec: { w: 1440, h: 810 },
    shade: (u, v, _x, _y, width, height) => {
      const aspect = width / height;
      const horizon = aspect < 0.9 ? 0.66 : 0.64;
      const isWater = v > horizon;
      const sv = isWater ? horizon - (v - horizon) * 1.05 : v;
      const px = (u - 0.5) * Math.min(2.0, Math.max(0.85, aspect * 0.72));

      // Moonlit indigo-slate sky
      const skyT = clamp(sv / horizon);
      let r = mix(0.012, 0.085, Math.pow(skyT, 1.5));
      let g = mix(0.018, 0.115, Math.pow(skyT, 1.45));
      let b = mix(0.030, 0.165, Math.pow(skyT, 1.35));

      // Subtle moon glow above central valley
      const moonX = 0.08;
      const moonY = horizon * 0.42;
      const moonD = Math.hypot(px - moonX, sv - moonY);
      const moonHalo = Math.exp(-moonD * 4.2);
      const moonDisc = 1 - smoothstep(0.022, 0.026, moonD);
      r += moonHalo * 0.16 + moonDisc * 1.25;
      g += moonHalo * 0.19 + moonDisc * 1.28;
      b += moonHalo * 0.24 + moonDisc * 1.32;

      // Three layered sharp mountain ranges with ridge noise
      const ridge = (x, seed, amp, base) => {
        const n1 = 1 - Math.abs(fbm(x * 2.2 + seed, seed * 0.37, 4) * 2 - 1);
        const n2 = fbm(x * 5.2 + seed + 3, seed, 3);
        return base - (n1 * 0.78 + n2 * 0.22) * amp;
      };

      const layers = [
        { y: ridge(px, 1.3, 0.24, horizon - 0.09), col: [0.055, 0.072, 0.102] },
        { y: ridge(px + 0.4, 4.7, 0.21, horizon - 0.03), col: [0.028, 0.038, 0.058] },
        { y: ridge(px - 0.3, 8.9, 0.16, horizon + 0.015), col: [0.011, 0.016, 0.024] },
      ];

      for (let i = 0; i < layers.length; i++) {
        const L = layers[i];
        const mask = smoothstep(L.y - 0.0025, L.y + 0.0025, sv);
        if (mask > 0) {
          const mist = smoothstep(L.y, horizon, sv) * (0.36 - i * 0.08);
          r = mix(r, L.col[0] + mist * 0.11, mask);
          g = mix(g, L.col[1] + mist * 0.135, mask);
          b = mix(b, L.col[2] + mist * 0.175, mask);
        }
      }

      // Soft horizon lake fog
      const fog = Math.exp(-Math.pow((sv - horizon) * 18.0, 2));
      r += fog * 0.075;
      g += fog * 0.095;
      b += fog * 0.125;

      if (isWater) {
        const ripple = (fbm(u * 20, (v - horizon) * 130, 3) - 0.5) * 0.12;
        const depth = clamp((v - horizon) / (1 - horizon));
        const atten = mix(0.76, 0.22, Math.pow(depth, 0.72));
        r = r * atten * (1 + ripple);
        g = g * atten * (1 + ripple);
        b = b * atten * (1 + ripple * 1.1);
        const moonTrail = Math.exp(-Math.pow((px - moonX) / (0.018 + depth * 0.05), 2)) * Math.exp(-depth * 3.2);
        r += moonTrail * 0.22;
        g += moonTrail * 0.25;
        b += moonTrail * 0.30;
      }

      return [r, g, b];
    },
  },

  // 3. Cyberpunk — Cinematic Blade Runner-inspired rain-wet obsidian monolith corridor & cyan/rose atmospheric light beams
  'cyber-rain-grid': {
    sourceSpec: { w: 1440, h: 810 },
    shade: (u, v, _x, _y, width, height) => {
      const aspect = width / height;
      const horizon = aspect < 0.9 ? 0.62 : 0.59;
      const isFloor = v > horizon;
      const sv = isFloor ? horizon - (v - horizon) * 1.06 : v;
      const px = (u - 0.5) * aspect;

      // Deep midnight obsidian atmospheric haze
      const mist = fbm(px * 3.8 + 1.2, sv * 4.5 + 0.7, 4);
      let r = 0.005 + mist * 0.008;
      let g = 0.008 + mist * 0.012;
      let b = 0.016 + mist * 0.022;

      // Restrained cool cyan vanishing-point volumetric haze
      const vpDist = Math.hypot(px * 0.95, (sv - horizon) * 2.2);
      const cyanBloom = Math.exp(-vpDist * 2.6) * (0.7 + 0.45 * mist);
      r += cyanBloom * 0.03;
      g += cyanBloom * 0.34;
      b += cyanBloom * 0.46;

      // Subtle distant crimson-magenta counter-accent on far right
      const magentaBloom = Math.exp(-Math.hypot(px - 0.42 * aspect * 0.5, (sv - horizon) * 2.6) * 3.6);
      r += magentaBloom * 0.22;
      g += magentaBloom * 0.025;
      b += magentaBloom * 0.14;

      // Perspective repeating dark architectural rib portals receding toward vanishing point
      const perspU = Math.abs(px);
      const relH = Math.max(0.01, horizon - sv);
      const pillarDepth = (aspect * 0.5) / Math.max(0.04, perspU);
      const inWing = perspU > 0.11 * (aspect > 1.2 ? 1.0 : 0.7) && sv > horizon - perspU * 1.45;
      if (inWing) {
        const rib = smoothstep(0.04, 0.25, Math.abs(Math.sin(pillarDepth * 1.65)));
        r = mix(0.004, r * 0.35 + 0.008, rib * 0.55);
        g = mix(0.005, g * 0.35 + 0.010, rib * 0.55);
        b = mix(0.008, b * 0.38 + 0.016, rib * 0.55);

        // Razor-thin recessed vertical cyan light strip on corridor edge
        const stripEdge = Math.exp(-Math.pow((perspU - 0.11 * (aspect > 1.2 ? 1.0 : 0.7)) / 0.0045, 2));
        const stripFade = smoothstep(0.0, 0.18, relH);
        r += stripEdge * stripFade * 0.18;
        g += stripEdge * stripFade * 1.15;
        b += stripEdge * stripFade * 1.35;
      }

      // Vertical distant light beacon at center horizon
      const beacon = Math.exp(-Math.pow(px / 0.0055, 2)) * smoothstep(horizon + 0.01, horizon - 0.02, sv) * smoothstep(0.18, 0.36, sv);
      r += beacon * 0.55;
      g += beacon * 1.65;
      b += beacon * 1.85;

      // Wet obsidian ground reflection with fine rain streaks
      if (isFloor) {
        const dy = clamp((v - horizon) / (1 - horizon));
        const streakNoise = fbm(px * 42.0, dy * 130.0, 3) - 0.5;
        const atten = mix(0.86, 0.22, Math.pow(dy, 0.68));
        r = r * atten * (1 + streakNoise * 0.22);
        g = g * atten * (1 + streakNoise * 0.22);
        b = b * atten * (1 + streakNoise * 0.26);

        const reflectionLine = Math.exp(-Math.pow(px / (0.009 + dy * 0.045), 2)) * Math.exp(-dy * 2.5);
        r += reflectionLine * 0.16;
        g += reflectionLine * 0.62;
        b += reflectionLine * 0.74;
      }

      // Delicate fine diagonal rain atmosphere
      const rainPos = (u * 85 + v * 12) % 1;
      const rainBand = Math.exp(-Math.pow((rainPos - 0.5) / 0.045, 2));
      const rainMask = smoothstep(0.62, 0.85, fbm(u * 40 + v * 8, v * 16, 2)) * 0.028;
      r += rainBand * rainMask * 0.65;
      g += rainBand * rainMask * 0.9;
      b += rainBand * rainMask * 1.1;

      const vig = 1.0 - smoothstep(0.45, 1.18, Math.hypot((u - 0.5) * 1.1, (v - 0.5) * 1.3)) * 0.42;
      return [r * vig, g * vig, b * vig];
    },
  },

  // 4. Dark — Pure OLED architectural carbon pleats receding into #000000
  'dark-carbon-folds': {
    sourceSpec: { w: 960, h: 1280 },
    shade: (u, v, _x, _y, width, height) => {
      const aspect = width / height;
      const px = (u - 0.5) * aspect;
      const py = v - 0.5;
      // Diagonal sculptural accordion pleats
      const diag = px * 0.82 + py * 0.57;
      const wave = Math.sin(diag * 19.0 + Math.sin(py * 2.5) * 0.45);
      const sharp = Math.sign(wave) * Math.pow(Math.abs(wave), 0.72);
      const ridge = Math.exp(-Math.pow(Math.cos(diag * 19.0 + Math.sin(py * 2.5) * 0.45), 2) * 32.0);
      const spot = Math.exp(-Math.hypot((u - 0.44) * 1.4, (v - 0.46) * 1.3) * 2.0);

      const lum = (0.008 + clamp(sharp * 0.5 + 0.5) * 0.042 + ridge * 0.085) * (0.25 + 0.95 * spot);
      return [lum * 0.98, lum * 0.99, lum * 1.02];
    },
  },

  // 5. Gradient — Silky zero-banding monochrome slate radial veil
  'gradient-ash-eclipse': {
    sourceSpec: { w: 1440, h: 810 },
    shade: (u, v, _x, _y, width, height) => {
      const aspect = width / height;
      const px = (u - 0.5) * aspect;
      const py = v - 0.5;
      const d1 = Math.hypot(px + aspect * 0.14, py + 0.12);
      const d2 = Math.hypot(px - aspect * 0.22, py - 0.24);
      const g1 = Math.exp(-d1 * 1.55);
      const g2 = Math.exp(-d2 * 1.9);
      const base = 0.006 + g1 * 0.19 + g2 * 0.065;
      return [base * 0.95, base * 0.99, base * 1.08];
    },
  },

  // 6. Texture — Anodized dark brushed titanium micro-grain catching soft vertical beam
  'texture-brushed-titanium': {
    sourceSpec: { w: 1024, h: 1024 },
    shade: (u, v) => {
      const brush1 = fbm(u * 2.5, v * 280.0, 3) - 0.5;
      const brush2 = (hash2(Math.floor(u * 4), Math.floor(v * 700)) - 0.5) * 0.35;
      const micro = brush1 * 0.042 + brush2 * 0.025;
      // Soft diagonal vertical gallery sheen
      const sheen = Math.exp(-Math.pow((u - 0.48 + (v - 0.5) * 0.22) * 3.1, 2));
      const base = 0.026 + sheen * 0.135 + micro * (0.6 + sheen * 0.8);
      return [base * 0.97, base * 0.99, base * 1.03];
    },
  },

  // 7. Anime-inspired original art — Anti-aliased twilight sky, soft glowing round stars, crescent moon & smooth wires
  'anime-moonlit-wires': {
    sourceSpec: { w: 960, h: 1280 },
    shade: (u, v, x, y, width, height) => {
      const aspect = width / height;
      const px = (u - 0.5) * aspect;

      // Rich twilight zenith obsidian -> deep indigo -> soft lavender-silver horizon
      let r = mix(0.008, 0.18, Math.pow(v, 2.35));
      let g = mix(0.012, 0.22, Math.pow(v, 2.05));
      let b = mix(0.032, 0.36, Math.pow(v, 1.75));

      const dusk = Math.exp(-Math.pow((v - 0.92) * 4.8, 2));
      r += dusk * 0.24;
      g += dusk * 0.12;
      b += dusk * 0.20;

      // Smooth circular anti-aliased stars (zero square pixels!)
      const gridScale = 44;
      const gx = u * gridScale * aspect;
      const gy = v * gridScale;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);
      const seed = hash2(cx * 1.37, cy * 2.19);
      if (seed > 0.86 && v < 0.68) {
        const sx = cx + 0.18 + hash2(cx + 5, cy) * 0.64;
        const sy = cy + 0.18 + hash2(cx, cy + 9) * 0.64;
        const sd = Math.hypot(gx - sx, gy - sy);
        const rad = 0.032 + (seed - 0.86) * 0.16;
        const star = Math.exp(-Math.pow(sd / rad, 2.2)) * smoothstep(0.68, 0.12, v);
        r += star * 0.95;
        g += star * 0.98;
        b += star * 1.15;
      }

      // Luminous crescent moon with soft atmospheric bloom
      const mx = aspect * 0.20;
      const my = 0.24;
      const md = Math.hypot(px - mx, v - my);
      const mc = Math.hypot(px - (mx - 0.022), v - (my - 0.012));
      const moonHalo = Math.exp(-md * 6.0) * 0.24;
      const moonSoft = Math.exp(-md * 16.0) * 0.32;
      const crescent = (1 - smoothstep(0.044, 0.047, md)) * smoothstep(0.036, 0.040, mc);
      r += moonHalo * 0.65 + moonSoft * 0.9 + crescent * 2.2;
      g += moonHalo * 0.78 + moonSoft * 0.95 + crescent * 2.15;
      b += moonHalo * 1.0 + moonSoft * 1.1 + crescent * 2.0;

      // Soft multi-layered painterly cloud bank
      const cNoise = fbm(u * 3.8 * aspect + 1.5, v * 5.2 + 0.6, 4);
      const cloudTop = 0.66 - cNoise * 0.20 - Math.sin(u * Math.PI) * 0.055;
      const cloudMask = smoothstep(cloudTop - 0.012, cloudTop + 0.045, v) * smoothstep(0.98, 0.72, v);
      if (cloudMask > 0) {
        const rim = Math.exp(-Math.abs(v - cloudTop) * 28) * 0.42;
        r = mix(r, 0.10 + rim * 0.75, cloudMask * 0.85);
        g = mix(g, 0.13 + rim * 0.80, cloudMask * 0.85);
        b = mix(b, 0.22 + rim * 0.96, cloudMask * 0.85);
      }

      // Smooth anti-aliased utility pole & catenary wires
      const aa = 1.4 / Math.min(width, height);
      const poleX = aspect < 0.9 ? 0.22 : 0.16;
      const poleHalf = 0.0065;
      const inPole = (1 - smoothstep(poleHalf - aa, poleHalf + aa, Math.abs(u - poleX))) * smoothstep(0.35, 0.355, v);
      const inBar1 = (1 - smoothstep(0.0042 - aa, 0.0042 + aa, Math.abs(v - 0.415))) * (1 - smoothstep((aspect < 0.9 ? 0.10 : 0.06) - aa, (aspect < 0.9 ? 0.10 : 0.06) + aa, Math.abs(u - poleX)));
      const inBar2 = (1 - smoothstep(0.0036 - aa, 0.0036 + aa, Math.abs(v - 0.468))) * (1 - smoothstep((aspect < 0.9 ? 0.075 : 0.045) - aa, (aspect < 0.9 ? 0.075 : 0.045) + aa, Math.abs(u - poleX)));

      const wireMask = (yStart, yEnd, sag, halfT) => {
        const wy = mix(yStart, yEnd, u) + Math.sin(u * Math.PI) * sag;
        return 1 - smoothstep(halfT - aa * 0.5, halfT + aa * 0.8, Math.abs(v - wy));
      };

      const sil = Math.max(
        inPole,
        inBar1,
        inBar2,
        wireMask(0.415, 0.555, 0.08, 0.0011),
        wireMask(0.468, 0.615, 0.09, 0.0010),
        wireMask(0.413, 0.505, 0.052, 0.0009),
        wireMask(0.505, 0.435, 0.068, 0.0009)
      );

      if (sil > 0) {
        r = mix(r, 0.006, sil);
        g = mix(g, 0.007, sil);
        b = mix(b, 0.013, sil);
      }

      void x;
      void y;
      return [r, g, b];
    },
  },
};

const FORMAT_SPECS = [
  { key: 'phone-9-195', master: { w: 1170, h: 2532, quality: 84 }, derived: [] },
  { key: 'phone-9-16', master: { w: 1080, h: 1920, quality: 84 }, derived: [] },
  { key: 'tablet-portrait-3-4', master: { w: 1536, h: 2048, quality: 84 }, derived: [] },
  { key: 'tablet-landscape-4-3', master: { w: 2048, h: 1536, quality: 84 }, derived: [] },
  {
    key: 'desktop-16-9',
    master: { w: 3840, h: 2160, quality: 82 },
    derived: [
      { w: 2560, h: 1440, quality: 84 },
      { w: 1920, h: 1080, quality: 86 },
    ],
  },
  {
    key: 'ultrawide-21-9',
    master: { w: 3440, h: 1440, quality: 82 },
    derived: [{ w: 2560, h: 1080, quality: 84 }],
  },
];

const onlyIds = new Set(process.argv.slice(2));
for (const [id, entry] of Object.entries(PHASE2_SHADERS)) {
  if (onlyIds.size > 0 && !onlyIds.has(id)) continue;
  const targetDir = path.join(VARIANTS_DIR, id);
  fs.mkdirSync(targetDir, { recursive: true });

  // Source preview file + lightweight masonry thumbnail
  const sourceJpg = path.join(PUBLIC_WP, `${id}.jpg`);
  writeJpg(sourceJpg, entry.sourceSpec.w, entry.sourceSpec.h, entry.shade, 88);
  makeThumb(sourceJpg, path.join(THUMBS_DIR, `${id}.jpg`), 640);
  console.log(`[${id}] source ${entry.sourceSpec.w}x${entry.sourceSpec.h} + thumb`);

  for (const spec of FORMAT_SPECS) {
    const masterPath = path.join(targetDir, `${spec.key}-${spec.master.w}x${spec.master.h}.jpg`);
    writeJpg(masterPath, spec.master.w, spec.master.h, entry.shade, spec.master.quality);
    console.log(`  [${id}] rendered ${spec.key} ${spec.master.w}x${spec.master.h}`);

    for (const d of spec.derived) {
      const derivedPath = path.join(targetDir, `${spec.key}-${d.w}x${d.h}.jpg`);
      resizeJpg(masterPath, derivedPath, d.w, d.h, d.quality);
      console.log(`  [${id}] derived  ${spec.key} ${d.w}x${d.h}`);
    }
  }
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
console.log('Done rendering all 7 Phase 2 original procedural artworks.');
