import {
  DEVICE_FORMAT_MAP,
  type FilterCategory,
  type Wallpaper,
} from '../types/wallpaper';

export function filterWallpapers(
  wallpapers: Wallpaper[],
  category: FilterCategory,
  searchQuery: string
): Wallpaper[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return wallpapers.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) return false;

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
      ...item.tags,
      ...supportedFormatTerms,
    ]
      .join(' ')
      .toLowerCase();

    return normalizedQuery
      .split(/\s+/)
      .every((term) => haystack.includes(term));
  });
}
