import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = '/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio';
const PUBLIC_WP = path.join(ROOT, 'public/wallpapers');
const VARIANTS_DIR = path.join(PUBLIC_WP, 'variants');
const OUT_JSON = path.join(ROOT, 'src/data/generatedManifest.json');

const FORMAT_ORDER = [
  'phone-9-195',
  'phone-9-16',
  'tablet-portrait-3-4',
  'tablet-landscape-4-3',
  'desktop-16-9',
  'ultrawide-21-9',
];

function getDims(filePath) {
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', filePath], {
    encoding: 'utf8',
  });
  const width = Number(out.match(/pixelWidth:\s*(\d+)/)?.[1] ?? 0);
  const height = Number(out.match(/pixelHeight:\s*(\d+)/)?.[1] ?? 0);
  return { width, height };
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

function resolutionLabel(formatKey, width, height) {
  if (formatKey === 'desktop-16-9') {
    if (width >= 3840) return '4K UHD';
    if (width >= 2560) return '2K QHD';
    if (width >= 1920) return 'Full HD';
    return 'HD Source';
  }
  if (formatKey === 'ultrawide-21-9') {
    if (width >= 3440) return 'UWQHD';
    if (width >= 2560) return 'WFHD';
    return 'Ultrawide Source';
  }
  if (formatKey === 'tablet-landscape-4-3') {
    if (width >= 2048) return 'Retina Landscape';
    return 'Tablet Crop';
  }
  if (formatKey === 'tablet-portrait-3-4') {
    if (width >= 1536) return 'Retina Portrait';
    return 'Tablet Portrait';
  }
  if (formatKey === 'phone-9-195') {
    if (width >= 1170) return 'Super Retina OLED';
    if (height >= 1200) return 'Mobile Tall';
    return 'Mobile Crop';
  }
  if (formatKey === 'phone-9-16') {
    if (width >= 1080) return 'Full HD Mobile';
    return 'Mobile Portrait';
  }
  return `${width}×${height}`;
}

const manifest = {};
const ids = fs
  .readdirSync(VARIANTS_DIR)
  .filter((name) => fs.statSync(path.join(VARIANTS_DIR, name)).isDirectory())
  .sort();

for (const id of ids) {
  const dir = path.join(VARIANTS_DIR, id);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg'));
  const formats = {};

  for (const file of files) {
    const match = file.match(/^(phone-9-195|phone-9-16|tablet-portrait-3-4|tablet-landscape-4-3|desktop-16-9|ultrawide-21-9)-(\d+)x(\d+)\.jpg$/);
    if (!match) continue;
    const formatKey = match[1];
    const fullPath = path.join(dir, file);
    const { width, height } = getDims(fullPath);
    const bytes = fs.statSync(fullPath).size;

    if (!formats[formatKey]) formats[formatKey] = [];
    formats[formatKey].push({
      id: `${formatKey}-${width}x${height}`,
      formatKey,
      label: resolutionLabel(formatKey, width, height),
      filePath: `/wallpapers/variants/${id}/${file}`,
      width,
      height,
      fileFormat: 'JPG',
      fileSizeBytes: bytes,
      fileSizeLabel: formatBytes(bytes),
    });
  }

  // Sort resolutions largest -> smallest for each format
  const orderedFormats = {};
  for (const key of FORMAT_ORDER) {
    if (formats[key]?.length) {
      orderedFormats[key] = formats[key].sort((a, b) => b.width - a.width);
    }
  }

  const thumbPath = path.join(PUBLIC_WP, 'thumbs', `${id}.jpg`);
  const sourcePath = path.join(PUBLIC_WP, `${id}.jpg`);
  const sourceDims = getDims(sourcePath);
  const thumbDims = getDims(thumbPath);

  manifest[id] = {
    sourceWidth: sourceDims.width,
    sourceHeight: sourceDims.height,
    thumbnailPath: `/wallpapers/thumbs/${id}.jpg`,
    thumbnailWidth: thumbDims.width,
    thumbnailHeight: thumbDims.height,
    formats: orderedFormats,
  };
}

fs.writeFileSync(OUT_JSON, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote verified manifest for ${ids.length} artworks -> ${OUT_JSON}`);
