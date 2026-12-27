import { useState } from 'react';
import { Check, Download, Heart, ImageOff, Loader2 } from 'lucide-react';
import type { Wallpaper, WallpaperVariant } from '../types/wallpaper';
import { downloadWallpaperVariant } from '../utils/download';

interface WallpaperCardProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  onSelect: (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  onQuickDownloaded?: (
    wallpaper: Wallpaper,
    variant: WallpaperVariant,
    filename: string
  ) => void;
  onQuickDownloadError?: (message: string) => void;
  animationIndex: number;
  eager?: boolean;
}

function getDefaultDownloadVariant(wallpaper: Wallpaper): WallpaperVariant | null {
  const preferredOrder = [
    'desktop-16-9',
    'phone-9-16',
    'tablet-portrait-3-4',
    'tablet-landscape-4-3',
    'phone-9-195',
    'ultrawide-21-9',
  ] as const;

  for (const key of preferredOrder) {
    const list = wallpaper.variantsByFormat[key];
    if (list && list.length > 0) return list[0];
  }

  const firstKey = wallpaper.availableFormats[0];
  if (!firstKey) return null;
  return wallpaper.variantsByFormat[firstKey]?.[0] ?? null;
}

export function WallpaperCard({
  wallpaper,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onQuickDownloaded,
  onQuickDownloadError,
  animationIndex,
  eager = false,
}: WallpaperCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const isReviewPending = wallpaper.publicationStatus === 'review-pending';
  const defaultVariant = getDefaultDownloadVariant(wallpaper);

  const handleQuickDownload = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!defaultVariant || downloading) return;
    setDownloading(true);
    try {
      const filename = await downloadWallpaperVariant(wallpaper, defaultVariant);
      setDownloaded(true);
      onQuickDownloaded?.(wallpaper, defaultVariant, filename);
      window.setTimeout(() => setDownloaded(false), 2000);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to download this wallpaper file.';
      onQuickDownloadError?.(message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article
      className="wallpaper-card"
      style={{ animationDelay: `${Math.min(animationIndex * 16, 160)}ms` }}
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

        {isReviewPending && (
          <span
            className="card-review-badge"
            title="Third-party character fan art awaiting publication rights review"
          >
            Review
          </span>
        )}

        <div className="wallpaper-card-overlay" aria-hidden="true">
          <h3 className="wallpaper-card-title">{wallpaper.title}</h3>
          <div className="wallpaper-card-meta">
            <span>
              {wallpaper.characterName
                ? `${wallpaper.characterName} · ${wallpaper.category}`
                : wallpaper.category}
            </span>
            <span className="wallpaper-card-ratio">{wallpaper.aspectRatio}</span>
          </div>
        </div>
      </button>

      <div className="card-quick-actions">
        {defaultVariant && (
          <button
            type="button"
            className={`card-action-btn ${downloaded ? 'is-done' : ''}`}
            onClick={handleQuickDownload}
            disabled={downloading}
            aria-label={`Download ${wallpaper.title} (${defaultVariant.width}×${defaultVariant.height})`}
            title={`Download ${defaultVariant.width}×${defaultVariant.height} ${defaultVariant.fileFormat}`}
          >
            {downloading ? (
              <Loader2 size={14} className="spin-icon" aria-hidden="true" />
            ) : downloaded ? (
              <Check size={14} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Download size={14} strokeWidth={1.85} aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          className={`card-action-btn ${isFavorite ? 'is-active' : ''}`}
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
          title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
        >
          <Heart
            size={14}
            strokeWidth={1.85}
            fill={isFavorite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}
