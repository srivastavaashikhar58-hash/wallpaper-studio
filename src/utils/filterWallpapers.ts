import {
  DEVICE_FORMAT_MAP,
  type ArtworkTypeFilter,
  type CollectionKey,
  type DeviceFormatKey,
  type ResolutionFilter,
  type SortOption,
  type Wallpaper,
} from '../types/wallpaper';

export interface FilterOptions {
  collection: CollectionKey;
  searchQuery: string;
  deviceFilter: 'all' | DeviceFormatKey;
  resolutionFilter: ResolutionFilter;
  characterFilter: string;
  artworkTypeFilter: ArtworkTypeFilter;
  sortBy: SortOption;
}

export function matchesCollection(
  item: Wallpaper,
  collection: CollectionKey
): boolean {
  if (collection === 'All') return true;
  if (collection === 'Crossovers') return item.category === 'Crossover';
  if (collection === 'Original Cinematic') {
    return (
      item.category === 'Cinematic' || item.category === 'Original Characters'
    );
  }
  if (collection === 'AI Generated') {
    return item.sourceType === 'ai-generated';
  }
  return item.category === collection;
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

function matchesArtworkType(
  item: Wallpaper,
  filter: ArtworkTypeFilter
): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'original':
      return (item.rightsCategory ?? 'original') === 'original';
    case 'procedural':
      return item.sourceType === 'procedural';
    case 'ai-generated':
      return item.sourceType === 'ai-generated';
    case 'review-pending':
      return item.publicationStatus === 'review-pending';
  }
}

export function filterAndSortWallpapers(
  wallpapers: Wallpaper[],
  options: FilterOptions
): Wallpaper[] {
  const {
    collection,
    searchQuery,
    deviceFilter,
    resolutionFilter,
    characterFilter,
    artworkTypeFilter,
    sortBy,
  } = options;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = wallpapers.filter((item) => {
    if (!matchesCollection(item, collection)) return false;

    if (
      characterFilter !== 'all' &&
      (item.characterName ?? '') !== characterFilter
    ) {
      return false;
    }

    if (!matchesArtworkType(item, artworkTypeFilter)) return false;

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
          (v) =>
            `${v.label} ${v.width}x${v.height} ${v.width} ${v.height} ${v.fileFormat}`
        ),
      ];
    });

    const haystack = [
      item.title,
      item.creator,
      item.characterName ?? '',
      item.sourceAttribution ?? '',
      item.rightsCategory ?? 'original',
      item.publicationStatus ?? 'published',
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

  return [...filtered].sort(
    (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
  );
}
