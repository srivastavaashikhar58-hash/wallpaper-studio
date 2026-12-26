import {
  DEVICE_FORMAT_MAP,
  type DeviceFormatKey,
  type FilterCategory,
  type ResolutionFilter,
  type SortOption,
  type Wallpaper,
} from '../types/wallpaper';

export interface FilterOptions {
  category: FilterCategory;
  searchQuery: string;
  deviceFilter: 'all' | DeviceFormatKey;
  resolutionFilter: ResolutionFilter;
  sortBy: SortOption;
}

function matchesResolution(
  wallpaper: Wallpaper,
  resolutionFilter: ResolutionFilter,
  deviceFilter: 'all' | DeviceFormatKey
): boolean {
  if (resolutionFilter === 'all') return true;

  const targetFormats =
    deviceFilter === 'all' ? wallpaper.availableFormats : [deviceFilter];
  const variants = targetFormats.flatMap(
    (key) => wallpaper.variantsByFormat[key] ?? []
  );

  if (variants.length === 0) return false;

  if (resolutionFilter === '4k') {
    return variants.some((v) => Math.max(v.width, v.height) >= 3440);
  }
  if (resolutionFilter === '2k') {
    return variants.some((v) => Math.max(v.width, v.height) >= 2048);
  }
  if (resolutionFilter === 'hd') {
    return variants.some((v) => Math.max(v.width, v.height) >= 1080);
  }
  return true;
}

export function filterAndSortWallpapers(
  wallpapers: Wallpaper[],
  options: FilterOptions
): Wallpaper[] {
  const { category, searchQuery, deviceFilter, resolutionFilter, sortBy } =
    options;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = wallpapers.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;

    if (deviceFilter !== 'all' && !item.availableFormats.includes(deviceFilter)) {
      return false;
    }

    if (!matchesResolution(item, resolutionFilter, deviceFilter)) {
      return false;
    }

    if (!normalizedQuery) return true;

    const supportedFormatTerms = item.availableFormats.flatMap((key) => {
      const def = DEVICE_FORMAT_MAP[key];
      const variants = item.variantsByFormat[key] ?? [];
      return [
        def.label,
        def.shortLabel,
        def.aspectRatio,
        def.deviceGroup,
        def.description,
        ...variants.map(
          (v) => `${v.label} ${v.width}x${v.height} ${v.width} ${v.height} ${v.fileFormat}`
        ),
      ];
    });

    const haystack = [
      item.title,
      item.creator,
      item.category,
      item.description,
      item.aspectRatio,
      item.orientation,
      item.sourceType,
      ...item.tags,
      ...supportedFormatTerms,
    ]
      .join(' ')
      .toLowerCase();

    return normalizedQuery
      .split(/\s+/)
      .every((term) => haystack.includes(term));
  });

  if (sortBy === 'newest') {
    return [...filtered].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  }

  // Featured keeps curated editorial interleaving order, lifting featured works slightly
  return [...filtered].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
}
