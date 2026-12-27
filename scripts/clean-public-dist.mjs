import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const WALLPAPERS_TS = path.join(ROOT, 'src/data/wallpapers.ts');
const INCLUDE_REVIEW = process.env.VITE_INCLUDE_REVIEW_ARTWORK === 'true';

if (!fs.existsSync(DIST)) {
  console.error(`dist/ not found at ${DIST}`);
  process.exit(1);
}

// Parse review-pending artwork IDs directly from src/data/wallpapers.ts
const tsSrc = fs.readFileSync(WALLPAPERS_TS, 'utf8');
const metaStart = tsSrc.indexOf('const ARTWORK_METADATA');
const metaEnd = tsSrc.indexOf('const ALL_WALLPAPERS');
const metaSrc = tsSrc.slice(
  metaStart >= 0 ? metaStart : 0,
  metaEnd >= 0 ? metaEnd : tsSrc.length
);

const reviewPendingIds = [];
const blockRe = /id:\s*'([^']+)',[\s\S]*?(?=\n  \{|\n\];)/g;
let match;
while ((match = blockRe.exec(metaSrc))) {
  const id = match[1];
  if (/publicationStatus:\s*'review-pending'/.test(match[0])) {
    reviewPendingIds.push(id);
  }
}

let removedReviewPaths = 0;
let removedDuplicates = 0;

// 1. Always strip macOS/iCloud conflict duplicates (e.g. "file 2.jpg") from dist/
function stripDuplicates(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (/ \d+(\.[^./]+)?$/.test(entry.name)) {
      fs.rmSync(full, { recursive: true, force: true });
      removedDuplicates++;
      continue;
    }
    if (entry.isDirectory()) {
      stripDuplicates(full);
    }
  }
}
stripDuplicates(DIST);

// 2. Always ensure _unpublished_review is never present in dist/
const unpublishedDist = path.join(DIST, '_unpublished_review');
if (fs.existsSync(unpublishedDist)) {
  fs.rmSync(unpublishedDist, { recursive: true, force: true });
}

// 3. Exclude review-pending artwork assets from public builds
if (!INCLUDE_REVIEW) {
  for (const id of reviewPendingIds) {
    const targets = [
      path.join(DIST, 'wallpapers', `${id}.jpg`),
      path.join(DIST, 'wallpapers', 'thumbs', `${id}.jpg`),
      path.join(DIST, 'wallpapers', 'variants', id),
    ];
    for (const target of targets) {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true });
        removedReviewPaths++;
      }
    }
  }

  // Verify zero leakage in dist/
  for (const id of reviewPendingIds) {
    const checkTargets = [
      path.join(DIST, 'wallpapers', `${id}.jpg`),
      path.join(DIST, 'wallpapers', 'thumbs', `${id}.jpg`),
      path.join(DIST, 'wallpapers', 'variants', id),
    ];
    for (const target of checkTargets) {
      if (fs.existsSync(target)) {
        console.error(`ERROR: review-pending asset leaked into dist/: ${target}`);
        process.exit(1);
      }
    }
  }
}

// 4. Verify zero conflict duplicates remain anywhere in dist/
function checkNoDuplicates(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (/ \d+(\.[^./]+)?$/.test(entry.name)) {
      console.error(`ERROR: duplicate file leaked into dist/: ${path.join(dir, entry.name)}`);
      process.exit(1);
    }
    if (entry.isDirectory()) {
      checkNoDuplicates(path.join(dir, entry.name));
    }
  }
}
checkNoDuplicates(DIST);

// 5. Report clean dist/ metrics
function walkStats(dir) {
  let bytes = 0;
  let files = 0;
  if (!fs.existsSync(dir)) return { bytes, files };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = walkStats(full);
      bytes += sub.bytes;
      files += sub.files;
    } else if (entry.isFile()) {
      bytes += fs.statSync(full).size;
      files++;
    }
  }
  return { bytes, files };
}

const fmtMB = (b) => `${(b / (1024 * 1024)).toFixed(2)} MB`;
const total = walkStats(DIST);
const thumbs = walkStats(path.join(DIST, 'wallpapers', 'thumbs'));
const variants = walkStats(path.join(DIST, 'wallpapers', 'variants'));
const live = walkStats(path.join(DIST, 'live-wallpapers'));

console.log(
  JSON.stringify(
    {
      includeReviewArtwork: INCLUDE_REVIEW,
      reviewPendingIdsExcluded: INCLUDE_REVIEW ? [] : reviewPendingIds,
      removedReviewPaths,
      removedDuplicates,
      distTotal: `${fmtMB(total.bytes)} (${total.files} files)`,
      distThumbs: `${fmtMB(thumbs.bytes)} (${thumbs.files} files)`,
      distVariants: `${fmtMB(variants.bytes)} (${variants.files} files)`,
      distLive: `${fmtMB(live.bytes)} (${live.files} files)`,
    },
    null,
    2
  )
);
