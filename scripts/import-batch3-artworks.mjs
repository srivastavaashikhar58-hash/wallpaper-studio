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
  // 5 Portrait 9:16 masters (756x1344) -> 9:19.5, 9:16 (native!), 3:4
  {
    id: 'anime-moonlit-samurai',
    focal: [0.48, 0.44],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'original-neon-guardian',
    focal: [0.5, 0.42],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'cinematic-storm-monolith',
    focal: [0.5, 0.42],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'original-panther-sentinel',
    focal: [0.45, 0.42],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  {
    id: 'anime-flame-swordsman',
    focal: [0.5, 0.46],
    formats: [
      { key: 'phone-9-195', ratio: 9 / 19.5 },
      { key: 'phone-9-16', ratio: 9 / 16 },
      { key: 'tablet-portrait-3-4', ratio: 3 / 4 },
    ],
  },
  // 6 Landscape 16:9 masters (1344x756) -> 4:3, 16:9 (native!)
  {
    id: 'anime-crimson-ruins',
    focal: [0.48, 0.48],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'anime-purple-sorcerer',
    focal: [0.48, 0.46],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'cinematic-dimensional-rift',
    focal: [0.5, 0.48],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'crossover-violet-armor',
    focal: [0.5, 0.46],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'cinematic-scarlet-cosmos',
    focal: [0.5, 0.48],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
  {
    id: 'cinematic-silver-voyager',
    focal: [0.54, 0.52],
    formats: [
      { key: 'tablet-landscape-4-3', ratio: 4 / 3 },
      { key: 'desktop-16-9', ratio: 16 / 9 },
    ],
  },
];

for (const item of ITEMS) {
  const srcPath = path.join(PUBLIC_WP, `${item.id}.jpg`);
  execFileSync(
    'sips',
    ['-Z', '640', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', srcPath, '--out', path.join(THUMBS_DIR, `${item.id}.jpg`)],
    { stdio: 'ignore' }
  );

  const dir = path.join(VARIANTS_DIR, item.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  for (const fmt of item.formats) {
    const tmp = path.join(dir, `${fmt.key}.tmp.jpg`);
    const actual = cropToRatio(srcPath, tmp, fmt.ratio, item.focal[0], item.focal[1]);
    const finalName = `${fmt.key}-${actual.w}x${actual.h}.jpg`;
    fs.renameSync(tmp, path.join(dir, finalName));
    console.log(`  [${item.id}] -> ${finalName}`);
  }
}

console.log('Done importing 11 cinematic anime/crossover/original artworks.');
