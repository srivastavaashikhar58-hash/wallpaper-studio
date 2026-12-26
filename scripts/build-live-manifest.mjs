import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/Users/shikharsrivastava/Desktop/decodelabs/wallpaper-studio';
const OUT_DIR = path.join(ROOT, 'public/live-wallpapers');
const VIDEO_DIR = path.join(OUT_DIR, 'videos');
const OUT_JSON = path.join(ROOT, 'src/data/liveManifest.json');

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

const manifest = {};
const files = fs.readdirSync(VIDEO_DIR).filter((f) => f.endsWith('.mp4')).sort();

for (const file of files) {
  const m = file.match(/^(.+)-(desktop-16-9|phone-9-16)-(\d+)x(\d+)\.mp4$/);
  if (!m) continue;
  const [, id, formatKey, wStr, hStr] = m;
  const width = Number(wStr);
  const height = Number(hStr);
  const bytes = fs.statSync(path.join(VIDEO_DIR, file)).size;

  if (!manifest[id]) {
    manifest[id] = {
      posterPath: `/live-wallpapers/posters/${id}.jpg`,
      variants: [],
    };
  }

  manifest[id].variants.push({
    id: `${id}-${formatKey}-${width}x${height}`,
    formatKey,
    label: formatKey === 'desktop-16-9' ? 'Desktop HD' : 'Phone HD',
    aspectRatio: formatKey === 'desktop-16-9' ? '16:9' : '9:16',
    filenameRatio: formatKey === 'desktop-16-9' ? '16x9' : '9x16',
    filePath: `/live-wallpapers/videos/${file}`,
    posterPath:
      formatKey === 'desktop-16-9'
        ? `/live-wallpapers/posters/${id}.jpg`
        : `/live-wallpapers/posters/${id}-portrait.jpg`,
    width,
    height,
    fileFormat: 'MP4',
    codec: 'H.264',
    durationSec: 6.0,
    fps: 24,
    fileSizeBytes: bytes,
    fileSizeLabel: formatBytes(bytes),
    platformHint:
      formatKey === 'desktop-16-9'
        ? 'Plays natively in browsers. As a desktop live wallpaper, requires Lively Wallpaper / Wallpaper Engine (Windows) or a companion app (macOS).'
        : 'Sets natively on select Android launchers or via live-wallpaper apps. On iOS, convert the MP4 to a Live Photo first.',
  });
}

// Keep Desktop first for consistent selector ordering
for (const entry of Object.values(manifest)) {
  entry.variants.sort((a, b) => (a.formatKey === 'desktop-16-9' ? -1 : b.formatKey === 'desktop-16-9' ? 1 : 0));
}

fs.writeFileSync(OUT_JSON, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Wrote verified live manifest for ${Object.keys(manifest).length} live wallpapers (${files.length} MP4 files) -> ${OUT_JSON}`);
