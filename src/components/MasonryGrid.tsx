import { useEffect, useMemo, useState } from 'react';
import type { Wallpaper, WallpaperVariant } from '../types/wallpaper';
import { WallpaperCard } from './WallpaperCard';

interface MasonryGridProps {
  wallpapers: Wallpaper[];
  isFavorite: (id: string) => boolean;
  onSelect: (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  onQuickDownloaded?: (
    wallpaper: Wallpaper,
    variant: WallpaperVariant,
    filename: string
  ) => void;
  onQuickDownloadError?: (message: string) => void;
  ariaLabel?: string;
}

function getColumnCount(width: number): number {
  if (width >= 2200) return 7;
  if (width >= 1920) return 6;
  if (width >= 1440) return 5;
  if (width >= 1024) return 4;
  if (width >= 640) return 3;
  if (width >= 360) return 2;
  return 1;
}

interface IndexedWallpaper {
  wallpaper: Wallpaper;
  index: number;
}

export function MasonryGrid({
  wallpapers,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onQuickDownloaded,
  onQuickDownloadError,
  ariaLabel = 'Wallpaper gallery',
}: MasonryGridProps) {
  const [columns, setColumns] = useState<number>(() => {
    if (typeof window === 'undefined') return 4;
    return getColumnCount(window.innerWidth);
  });

  useEffect(() => {
    const updateColumns = () => {
      setColumns(getColumnCount(window.innerWidth));
    };

    updateColumns();
    window.addEventListener('resize', updateColumns, { passive: true });
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  // Shortest-column distribution keeps column bottoms balanced and order predictable
  const distributedColumns = useMemo<IndexedWallpaper[][]>(() => {
    const buckets: IndexedWallpaper[][] = Array.from(
      { length: columns },
      () => []
    );
    const heights = new Array<number>(columns).fill(0);

    wallpapers.forEach((wallpaper, index) => {
      let shortestIndex = 0;
      for (let i = 1; i < heights.length; i += 1) {
        if (heights[i] < heights[shortestIndex]) {
          shortestIndex = i;
        }
      }

      buckets[shortestIndex].push({ wallpaper, index });
      const safeAspect = wallpaper.aspectValue > 0 ? wallpaper.aspectValue : 1;
      heights[shortestIndex] += 1 / safeAspect + 0.08;
    });

    return buckets;
  }, [wallpapers, columns]);

  return (
    <section
      className="masonry-grid"
      aria-label={ariaLabel}
      style={{ ['--masonry-columns' as string]: columns }}
    >
      {distributedColumns.map((columnItems, columnIdx) => (
        <div key={columnIdx} className="masonry-column">
          {columnItems.map(({ wallpaper, index }) => (
            <WallpaperCard
              key={wallpaper.id}
              wallpaper={wallpaper}
              isFavorite={isFavorite(wallpaper.id)}
              onSelect={onSelect}
              onToggleFavorite={onToggleFavorite}
              onQuickDownloaded={onQuickDownloaded}
              onQuickDownloadError={onQuickDownloadError}
              animationIndex={index}
              eager={index < columns * 2}
            />
          ))}
        </div>
      ))}
    </section>
  );
}
