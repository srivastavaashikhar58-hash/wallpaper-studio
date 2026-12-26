export type LiveWallpaperFormatKey = 'desktop-16-9' | 'phone-9-16';

export interface LiveVideoVariant {
  id: string;
  formatKey: LiveWallpaperFormatKey;
  label: string;
  aspectRatio: '16:9' | '9:16';
  filenameRatio: '16x9' | '9x16';
  filePath: string;
  posterPath: string;
  width: number;
  height: number;
  fileFormat: 'MP4';
  codec: 'H.264';
  durationSec: number;
  fps: number;
  fileSizeBytes: number;
  fileSizeLabel: string;
  platformHint: string;
}

export interface LiveWallpaper {
  id: string;
  title: string;
  creator: string;
  category: string;
  tags: string[];
  description: string;
  posterPath: string;
  alt: string;
  aspectValue: number;
  dominantColor: string;
  palette: string[];
  dateAdded: string;
  durationSec: number;
  fps: number;
  usageRights: string;
  variants: LiveVideoVariant[];
}
