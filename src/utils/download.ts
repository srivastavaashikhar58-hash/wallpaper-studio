import {
  DEVICE_FORMAT_MAP,
  type Wallpaper,
  type WallpaperVariant,
} from '../types/wallpaper';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildDownloadFilename(
  wallpaper: Wallpaper,
  variant: WallpaperVariant
): string {
  const formatMeta = DEVICE_FORMAT_MAP[variant.formatKey];
  const ext = variant.fileFormat.toLowerCase();
  return `${slugify(wallpaper.title)}-${formatMeta.filenameRatio}-${variant.width}x${variant.height}.${ext}`;
}

/**
 * Downloads the exact verified image asset for the selected artwork, device format,
 * and resolution variant. Never upscales, swaps files, or silently fakes success.
 */
export async function downloadWallpaperVariant(
  wallpaper: Wallpaper,
  variant: WallpaperVariant
): Promise<string> {
  if (!variant.filePath) {
    throw new Error('This variant does not have an available file path.');
  }

  let response: Response;
  try {
    response = await fetch(variant.filePath, { cache: 'no-cache' });
  } catch {
    throw new Error(
      `Network error while downloading "${wallpaper.title}". Please check your connection and try again.`
    );
  }

  if (!response.ok) {
    throw new Error(
      `File unavailable (HTTP ${response.status}) for ${variant.width}×${variant.height}.`
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.startsWith('image/')) {
    throw new Error(
      `Expected an image file for "${wallpaper.title}" but received an invalid response.`
    );
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error(
      `Downloaded file for "${wallpaper.title}" was empty. Please try again.`
    );
  }

  const filename = buildDownloadFilename(wallpaper, variant);
  const objectUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  return filename;
}
