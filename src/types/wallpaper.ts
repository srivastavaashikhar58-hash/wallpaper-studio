export type WallpaperCategory =
  | 'Nature'
  | 'Space'
  | 'Architecture'
  | 'Abstract'
  | 'Minimal'
  | 'Digital Art';

export type FilterCategory = 'All' | WallpaperCategory;

export type AppRoute = 'discover' | 'favorites';

export type DeviceFormatKey =
  | 'phone-9-195'
  | 'phone-9-16'
  | 'tablet-portrait-3-4'
  | 'tablet-landscape-4-3'
  | 'desktop-16-9'
  | 'ultrawide-21-9';

export interface DeviceFormatDefinition {
  key: DeviceFormatKey;
  label: string;
  shortLabel: string;
  aspectRatio: string;
  filenameRatio: string;
  aspectValue: number;
  deviceGroup: 'phone' | 'tablet' | 'desktop' | 'ultrawide';
  description: string;
}

export const DEVICE_FORMATS: DeviceFormatDefinition[] = [
  {
    key: 'phone-9-195',
    label: 'Phone Tall',
    shortLabel: 'Phone',
    aspectRatio: '9:19.5',
    filenameRatio: '9x19.5',
    aspectValue: 9 / 19.5,
    deviceGroup: 'phone',
    description: 'Modern tall OLED phones',
  },
  {
    key: 'phone-9-16',
    label: 'Phone',
    shortLabel: 'Phone',
    aspectRatio: '9:16',
    filenameRatio: '9x16',
    aspectValue: 9 / 16,
    deviceGroup: 'phone',
    description: 'Standard portrait mobile',
  },
  {
    key: 'tablet-portrait-3-4',
    label: 'Tablet Portrait',
    shortLabel: 'Tablet',
    aspectRatio: '3:4',
    filenameRatio: '3x4',
    aspectValue: 3 / 4,
    deviceGroup: 'tablet',
    description: 'Vertical tablets & iPad',
  },
  {
    key: 'tablet-landscape-4-3',
    label: 'Tablet Landscape',
    shortLabel: 'Tablet',
    aspectRatio: '4:3',
    filenameRatio: '4x3',
    aspectValue: 4 / 3,
    deviceGroup: 'tablet',
    description: 'Horizontal tablets & iPad',
  },
  {
    key: 'desktop-16-9',
    label: 'Desktop',
    shortLabel: 'Desktop',
    aspectRatio: '16:9',
    filenameRatio: '16x9',
    aspectValue: 16 / 9,
    deviceGroup: 'desktop',
    description: 'Laptops, monitors & 4K TVs',
  },
  {
    key: 'ultrawide-21-9',
    label: 'Ultrawide',
    shortLabel: 'Ultrawide',
    aspectRatio: '21:9',
    filenameRatio: '21x9',
    aspectValue: 21 / 9,
    deviceGroup: 'ultrawide',
    description: 'Curved & dual-pane displays',
  },
];

export const DEVICE_FORMAT_MAP: Record<DeviceFormatKey, DeviceFormatDefinition> =
  DEVICE_FORMATS.reduce(
    (acc, def) => {
      acc[def.key] = def;
      return acc;
    },
    {} as Record<DeviceFormatKey, DeviceFormatDefinition>
  );

export interface WallpaperVariant {
  id: string;
  formatKey: DeviceFormatKey;
  label: string;
  filePath: string;
  width: number;
  height: number;
  fileFormat: 'JPG' | 'PNG' | 'WEBP';
  fileSizeBytes: number;
  fileSizeLabel: string;
}

export interface Wallpaper {
  id: string;
  title: string;
  creator: string;
  category: WallpaperCategory;
  tags: string[];
  description: string;
  thumbnailPath: string;
  thumbnailWidth: number;
  thumbnailHeight: number;
  sourceWidth: number;
  sourceHeight: number;
  previewFallbackPath: string;
  alt: string;
  aspectRatio: string;
  aspectValue: number;
  dominantColor: string;
  palette: string[];
  orientation: 'portrait' | 'landscape' | 'square' | 'ultrawide';
  featured?: boolean;
  /** Real image variants organized by supported device format. */
  variantsByFormat: Partial<Record<DeviceFormatKey, WallpaperVariant[]>>;
  /** Ordered list of device formats that have real verified image assets. */
  availableFormats: DeviceFormatKey[];
  /** Human-readable explanation for unavailable device formats. */
  missingFormatReason: Partial<Record<DeviceFormatKey, string>>;
}
