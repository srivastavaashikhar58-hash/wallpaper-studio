import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ARTIFACT_DIR =
  '/Users/shikharsrivastava/.gemini/antigravity/brain/f0d20410-a7fe-4ab8-83a6-f6c31b6c9cf4';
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
  return {
    w: Number(out.match(/pixelWidth:\s*(\d+)/)?.[1] ?? 0),
    h: Number(out.match(/pixelHeight:\s*(\d+)/)?.[1] ?? 0),
  };
}

function cropToRatio(srcPath, outPath, targetRatio, focalX, focalY, quality = 90) {
  const { w: srcW, h: srcH } = getDims(srcPath);
  const srcRatio = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;
  if (srcRatio > targetRatio) {
    cropH = srcH;
    cropW = Math.floor(srcH * targetRatio);
  } else if (srcRatio < targetRatio) {
    cropW = srcW;
    cropH = Math.floor(srcW / targetRatio);
  }

  cropW = Math.max(2, cropW - (cropW % 2));
  cropH = Math.max(2, cropH - (cropH % 2));

  const offsetX = Math.max(0, Math.min(srcW - cropW, Math.round(focalX * srcW - cropW / 2)));
  const offsetY = Math.max(0, Math.min(srcH - cropH, Math.round(focalY * srcH - cropH / 2)));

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
  return getDims(outPath);
}

const ITEMS = [
  // Landscape 16:9 masters (1344x756) -> 4:3, 16:9 (native, zero upscaling)
  {
    id: 'original-astral-ronin',
    src: 'original_astral_ronin_1798349979457.jpg',
    focal: [0.42, 0.5],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'anime-itachi-crimson-moon',
    src: 'anime_itachi_moon_v2_1798350002579.jpg',
    focal: [0.66, 0.46],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  // Portrait 9:16 masters (756x1344) -> 9:19.5, 9:16 (native), 3:4 (zero upscaling)
  {
    id: 'marvel-moon-knight',
    src: 'marvel_moon_knight_1798349981248.jpg',
    focal: [0.46, 0.36],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'anime-gojo-snow-torii',
    src: 'anime_snow_blindfold_1798349983924.jpg',
    focal: [0.48, 0.4],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'anime-sukuna-blood-shrine',
    src: 'anime_sukuna_shrine_1798350093437.jpg',
    focal: [0.48, 0.4],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
];

for (const item of ITEMS) {
  const artifactPath = path.join(ARTIFACT_DIR, item.src);
  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Missing source artifact: ${artifactPath}`);
  }
  const destMaster = path.join(PUBLIC_WP, `${item.id}.jpg`);
  fs.copyFileSync(artifactPath, destMaster);
  const masterDims = getDims(destMaster);
  console.log(`[${item.id}] master ${masterDims.w}x${masterDims.h}`);

  execFileSync(
    'sips',
    [
      '-Z',
      '640',
      '-s',
      'format',
      'jpeg',
      '-s',
      'formatOptions',
      '80',
      destMaster,
      '--out',
      path.join(THUMBS_DIR, `${item.id}.jpg`),
    ],
    { stdio: 'ignore' }
  );

  const dir = path.join(VARIANTS_DIR, item.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  for (const fmt of item.formats) {
    const tmp = path.join(dir, `${fmt.key}.tmp.jpg`);
    const actual = cropToRatio(destMaster, tmp, fmt.ratio, item.focal[0], item.focal[1]);
    const finalName = `${fmt.key}-${actual.w}x${actual.h}.jpg`;
    fs.renameSync(tmp, path.join(dir, finalName));
    console.log(`  -> ${finalName}`);
  }
}

console.log(`Done importing ${ITEMS.length} new collection artworks.`);
