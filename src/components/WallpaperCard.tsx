import { useState } from 'react';
import { Heart, ImageOff } from 'lucide-react';
import type { Wallpaper } from '../types/wallpaper';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  onSelect: (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  animationIndex: number;
  eager?: boolean;
}

export function WallpaperCard({
  wallpaper,
  isFavorite,
  onSelect,
  onToggleFavorite,
  animationIndex,
  eager = false,
}: WallpaperCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const has4K = wallpaper.variantsByFormat['desktop-16-9']?.some(
    (v) => v.width >= 3840
  );
  const badgeLabel =
    wallpaper.sourceType === 'ai-generated'
      ? 'AI'
      : has4K
        ? '4K'
        : null;

  return (
    <article
      className="wallpaper-card"
      style={{ animationDelay: `${Math.min(animationIndex * 18, 180)}ms` }}
    >
      <button
        type="button"
        className="wallpaper-card-trigger"
        onClick={(event) => onSelect(wallpaper, event.currentTarget)}
        aria-label={`Preview ${wallpaper.title}, ${wallpaper.category}, ${wallpaper.aspectRatio}`}
      >
        <div
          className="wallpaper-card-media"
          style={{
            aspectRatio: `${wallpaper.aspectValue}`,
            backgroundColor: wallpaper.dominantColor,
          }}
        >
          {failed ? (
            <div
              className="wallpaper-card-fallback"
              role="img"
              aria-label={wallpaper.alt}
            >
              <ImageOff size={18} strokeWidth={1.6} aria-hidden="true" />
              <span className="fallback-title">{wallpaper.title}</span>
              <span className="fallback-meta">Preview unavailable</span>
            </div>
          ) : (
            <img
              src={wallpaper.thumbnailPath}
              alt={wallpaper.alt}
              width={wallpaper.thumbnailWidth}
              height={wallpaper.thumbnailHeight}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={eager ? 'high' : 'auto'}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={`wallpaper-card-image ${loaded ? 'is-loaded' : ''}`}
            />
          )}
        </div>

        {badgeLabel && (
          <span className="card-source-badge" aria-hidden="true">
            {badgeLabel}
          </span>
        )}

        <div className="wallpaper-card-overlay" aria-hidden="true">
          <h3 className="wallpaper-card-title">{wallpaper.title}</h3>
          <div className="wallpaper-card-meta">
            <span>{wallpaper.category}</span>
            <span className="wallpaper-card-ratio">{wallpaper.aspectRatio}</span>
          </div>
        </div>
      </button>

      <button
        type="button"
        className={`card-fav-button ${isFavorite ? 'is-active' : ''}`}
        onClick={(event) => {
          event.stopPropagation();
          onToggleFavorite(wallpaper);
        }}
        aria-label={
          isFavorite
            ? `Remove ${wallpaper.title} from favorites`
            : `Save ${wallpaper.title} to favorites`
        }
        aria-pressed={isFavorite}
      >
        <Heart
          size={14}
          strokeWidth={1.85}
          fill={isFavorite ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}
