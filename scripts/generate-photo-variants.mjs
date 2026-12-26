import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = '/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio';
const PUBLIC_WP = path.join(ROOT, 'public/wallpapers');
const THUMBS_DIR = path.join(PUBLIC_WP, 'thumbs');
const VARIANTS_DIR = path.join(PUBLIC_WP, 'variants');

fs.mkdirSync(THUMBS_DIR, { recursive: true });
fs.mkdirSync(VARIANTS_DIR, { recursive: true });

function getDims(filePath) {
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', filePath], {
    encoding: 'utf8',
  });
  const w = Number(out.match(/pixelWidth:\s*(\d+)/)?.[1] ?? 0);
  const h = Number(out.match(/pixelHeight:\s*(\d+)/)?.[1] ?? 0);
  return { w, h };
}

/**
 * Generates a focal-point-preserved crop strictly WITHOUT upscaling.
 * Guarantees exact requested ratio and realistic output pixel dimensions.
 */
function cropToRatio(srcPath, outPath, targetRatio, focalX, focalY, maxW = null, quality = 92) {
  const { w: srcW, h: srcH } = getDims(srcPath);
  const srcRatio = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;

  if (srcRatio > targetRatio) {
    // Source is wider than target -> crop left/right
    cropH = srcH;
    cropW = Math.floor(srcH * targetRatio);
  } else if (srcRatio < targetRatio) {
    // Source is taller than target -> crop top/bottom
    cropW = srcW;
    cropH = Math.floor(srcW / targetRatio);
  }

  // Keep even pixel dimensions for clean JPEG encoding
  cropW = Math.max(2, cropW - (cropW % 2));
  cropH = Math.max(2, cropH - (cropH % 2));

  const centerX = focalX * srcW;
  const centerY = focalY * srcH;
  const offsetX = Math.max(0, Math.min(srcW - cropW, Math.round(centerX - cropW / 2)));
  const offsetY = Math.max(0, Math.min(srcH - cropH, Math.round(centerY - cropH / 2)));

  execFileSync(
    'sips',
    [
      '--cropOffset',
      String(offsetY),
      String(offsetX),
      '--cropToHeightWidth',
      String(cropH),
      String(cropW),
      '-s',
      'format',
      'jpeg',
      '-s',
      'formatOptions',
      String(quality),
      srcPath,
      '--out',
      outPath,
    ],
    { stdio: 'ignore' }
  );

  // Optional crisp downscale (never upscale)
  let finalW = cropW;
  let finalH = cropH;
  if (maxW && cropW > maxW) {
    const targetH = Math.round(maxW / targetRatio);
    const evenH = targetH - (targetH % 2);
    execFileSync('sips', ['-z', String(evenH), String(maxW), outPath], { stdio: 'ignore' });
    finalW = maxW;
    finalH = evenH;
  }

  return { w: finalW, h: finalH };
}

function makeThumb(srcPath, thumbPath, maxDim = 640) {
  execFileSync(
    'sips',
    ['-Z', String(maxDim), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', srcPath, '--out', thumbPath],
    { stdio: 'ignore' }
  );
}

// Art-directed focal points & allowed genuine crop formats (no upscaling, no destructive >1.78x cropping!)
const PHOTO_SPECS = [
  // Portrait 2:3 (832x1248) -> Phone 9:19.5, Phone 9:16, Tablet Portrait 3:4
  {
    id: 'arch-brutalist-skylight',
    focal: [0.46, 0.52],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'nature-emerald-canopy',
    focal: [0.5, 0.5],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  // Portrait 3:4 (864x1152) -> Phone 9:19.5 (checked framing), Phone 9:16, Tablet Portrait 3:4 (native!)
  {
    id: 'nature-misty-fjord',
    focal: [0.5, 0.48],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'arch-glass-monolith',
    focal: [0.5, 0.5],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'abstract-silk-waves',
    focal: [0.54, 0.5],
    formats: [
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'space-crimson-nebula',
    focal: [0.49, 0.48],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  // Square 1:1 (1024x1024) -> Tablet Portrait 3:4, Tablet Landscape 4:3, and Phone 9:16 where focal subject survives cleanly
  {
    id: 'space-lunar-crater',
    focal: [0.46, 0.46],
    formats: [
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
    ],
  },
  {
    id: 'abstract-liquid-glass',
    focal: [0.5, 0.52],
    formats: [
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
    ],
  },
  {
    id: 'minimal-frosted-arc',
    focal: [0.54, 0.5],
    formats: [
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
    ],
  },
  // Landscape 16:9 (1344x756) -> Desktop 16:9 (native 1344x756, honestly labeled!) + Tablet Landscape 4:3 (1008x756)
  {
    id: 'nature-obsidian-dunes',
    focal: [0.5, 0.48],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'space-eclipse-horizon',
    focal: [0.5, 0.5],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'abstract-mineral-strata',
    focal: [0.5, 0.5],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
];

for (const spec of PHOTO_SPECS) {
  const srcPath = path.join(PUBLIC_WP, `${spec.id}.jpg`);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source file: ${srcPath}`);
  }

  // Generate lightweight masonry thumbnail
  makeThumb(srcPath, path.join(THUMBS_DIR, `${spec.id}.jpg`), 640);

  const targetDir = path.join(VARIANTS_DIR, spec.id);
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  const { w: srcW, h: srcH } = getDims(srcPath);
  for (const fmt of spec.formats) {
    // Write to temp then rename with exact actual WxH
    const tmpOut = path.join(targetDir, `${fmt.key}.tmp.jpg`);
    const { w, h } = cropToRatio(srcPath, tmpOut, fmt.ratio, spec.focal[0], spec.focal[1]);
    // Verify actual written dims using sips
    const actual = getDims(tmpOut);
    const finalName = `${fmt.key}-${actual.w}x${actual.h}.jpg`;
    const finalPath = path.join(targetDir, finalName);
    fs.renameSync(tmpOut, finalPath);
    console.log(`  [${spec.id}] (${srcW}x${srcH}) -> ${finalName} (calc ${w}x${h})`);
  }
}

console.log('Done generating focal-point photo variants & thumbnails.');
