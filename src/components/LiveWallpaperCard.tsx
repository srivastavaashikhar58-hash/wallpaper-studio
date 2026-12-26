import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { LiveWallpaper } from '../types/liveWallpaper';

interface LiveWallpaperCardProps {
  item: LiveWallpaper;
  reducedMotion: boolean;
  onSelect: (item: LiveWallpaper, triggerEl: HTMLElement | null) => void;
}

export function LiveWallpaperCard({
  item,
  reducedMotion,
  onSelect,
}: LiveWallpaperCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoActivated, setVideoActivated] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const previewVariant =
    item.variants.find((v) => v.formatKey === 'desktop-16-9') ??
    item.variants[0];

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !videoActivated) return;

    if (isPlaying) {
      const playPromise = vid.play();
      if (playPromise) {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      vid.pause();
    }
  }, [isPlaying, videoActivated]);

  const handleMouseEnter = () => {
    if (reducedMotion || !previewVariant) return;
    setVideoActivated(true);
    setIsPlaying(true);
  };

  const handleMouseLeave = () => {
    setIsPlaying(false);
  };

  const handleTogglePlay = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!previewVariant) return;
    if (!videoActivated) {
      setVideoActivated(true);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  return (
    <article
      className="live-card"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className="live-card-trigger"
        onClick={(e) => onSelect(item, e.currentTarget)}
        aria-label={`Open live wallpaper preview for ${item.title}`}
      >
        <div
          className="live-card-media"
          style={{
            aspectRatio: `${item.aspectValue}`,
            backgroundColor: item.dominantColor,
          }}
        >
          {videoActivated && previewVariant ? (
            <video
              ref={videoRef}
              src={previewVariant.filePath}
              poster={item.posterPath}
              muted
              loop
              playsInline
              preload="metadata"
              className="live-card-video"
              aria-hidden="true"
            />
          ) : posterFailed ? (
            <div className="wallpaper-card-fallback">
              <span className="fallback-title">{item.title}</span>
              <span className="fallback-meta">Poster unavailable</span>
            </div>
          ) : (
            <img
              src={item.posterPath}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              onError={() => setPosterFailed(true)}
              className="live-card-poster"
            />
          )}

          <div className="live-card-top-badges" aria-hidden="true">
            <span className="card-source-badge live-badge">
              <span className={`live-dot ${isPlaying ? 'is-playing' : ''}`} />
              LIVE · {item.durationSec.toFixed(0)}s
            </span>
          </div>
        </div>

        <div className="live-card-footer">
          <div className="live-card-info">
            <h3 className="live-card-title">{item.title}</h3>
            <span className="live-card-meta">
              {item.category} · {item.variants.length} MP4{' '}
              {item.variants.length === 1 ? 'format' : 'formats'}
            </span>
          </div>
          <span className="live-card-dims">
            {previewVariant ? `${previewVariant.width}×${previewVariant.height}` : 'HD'}
          </span>
        </div>
      </button>

      <button
        type="button"
        className={`live-play-btn ${isPlaying ? 'is-playing' : ''}`}
        onClick={handleTogglePlay}
        aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
        aria-pressed={isPlaying}
        title={isPlaying ? 'Pause preview' : 'Play muted preview'}
      >
        {isPlaying ? (
          <Pause size={13} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
        ) : (
          <Play size={13} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
        )}
      </button>
    </article>
  );
}
