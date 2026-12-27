export type WallpaperCategory =
  | 'Nature'
  | 'Space'
  | 'Architecture'
  | 'Abstract'
  | 'Minimal'
  | 'Digital Art'
  | '3D Art'
  | 'Landscapes'
  | 'Cyberpunk'
  | 'Dark'
  | 'Gradient'
  | 'Texture'
  | 'Anime'
  | 'Marvel'
  | 'Crossover'
  | 'Cinematic'
  | 'Original Characters'
  | 'Live Wallpapers';

export type FilterCategory = 'All' | WallpaperCategory;

export type CollectionKey =
  | 'All'
  | 'Anime'
  | 'Marvel'
  | 'Crossovers'
  | 'Original Cinematic'
  | 'AI Generated'
  | WallpaperCategory;

export type AppRoute =
  | 'discover'
  | 'live'
  | 'create'
  | 'favorites'
  | 'account';

export type MediaType = 'static' | 'live';

export type ArtworkSourceType = 'procedural' | 'ai-generated' | 'photography';

export type RightsCategory = 'original' | 'third-party-fan-art';

export type PublicationStatus = 'published' | 'review-pending';

export type ArtworkTypeFilter =
  | 'all'
  | 'original'
  | 'procedural'
  | 'ai-generated'
  | 'review-pending';

export type RightsFilter = 'all' | 'original' | 'review-pending';

export type SortOption = 'featured' | 'newest';

export type ResolutionFilter = 'all' | '4k' | '2k' | 'hd';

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
    shortLabel: '9:19.5',
    aspectRatio: '9:19.5',
    filenameRatio: '9x19.5',
    aspectValue: 9 / 19.5,
    deviceGroup: 'phone',
    description: 'Modern tall OLED phones',
  },
  {
    key: 'phone-9-16',
    label: 'Phone',
    shortLabel: '9:16',
    aspectRatio: '9:16',
    filenameRatio: '9x16',
    aspectValue: 9 / 16,
    deviceGroup: 'phone',
    description: 'Standard portrait mobile',
  },
  {
    key: 'tablet-portrait-3-4',
    label: 'Tablet Portrait',
    shortLabel: '3:4',
    aspectRatio: '3:4',
    filenameRatio: '3x4',
    aspectValue: 3 / 4,
    deviceGroup: 'tablet',
    description: 'Vertical tablets & iPad',
  },
  {
    key: 'tablet-landscape-4-3',
    label: 'Tablet Landscape',
    shortLabel: '4:3',
    aspectRatio: '4:3',
    filenameRatio: '4x3',
    aspectValue: 4 / 3,
    deviceGroup: 'tablet',
    description: 'Horizontal tablets & iPad',
  },
  {
    key: 'desktop-16-9',
    label: 'Desktop',
    shortLabel: '16:9',
    aspectRatio: '16:9',
    filenameRatio: '16x9',
    aspectValue: 16 / 9,
    deviceGroup: 'desktop',
    description: 'Laptops, monitors & 4K TVs',
  },
  {
    key: 'ultrawide-21-9',
    label: 'Ultrawide',
    shortLabel: '21:9',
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
  fileFormat: 'JPG' | 'PNG' | 'WEBP' | 'MP4' | 'MOV';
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
  /** Date added in ISO format (YYYY-MM-DD) for newest sorting. */
  dateAdded: string;
  /** Media classification for V2 static vs live sections. */
  mediaType: MediaType;
  /** Provenance label shown transparently on previews & AI gallery. */
  sourceType: ArtworkSourceType;
  /** Plain-language usage rights notice. */
  usageRights: string;
  /** Featured character name when depicting a specific character. */
  characterName?: string;
  /** Source / franchise attribution for transparency and rights review. */
  sourceAttribution?: string;
  /** Distinguishes original assets from third-party character fan art. */
  rightsCategory?: RightsCategory;
  /** Publication review state for artworks pending IP approval. */
  publicationStatus?: PublicationStatus;
  /** Optional generation metadata for AI-created artworks when known. */
  generationMeta?: {
    model?: string;
    note?: string;
  };
  /** Real image variants organized by supported device format. */
  variantsByFormat: Partial<Record<DeviceFormatKey, WallpaperVariant[]>>;
  /** Ordered list of device formats that have real verified image assets. */
  availableFormats: DeviceFormatKey[];
  /** Human-readable explanation for unavailable device formats. */
  missingFormatReason: Partial<Record<DeviceFormatKey, string>>;
}
