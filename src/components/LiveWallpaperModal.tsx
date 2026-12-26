import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Pause,
  Play,
  Repeat,
  Smartphone,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  LiveWallpaper,
  LiveWallpaperFormatKey,
} from '../types/liveWallpaper';

interface LiveWallpaperModalProps {
  item: LiveWallpaper;
  reducedMotion: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDownloaded: (filename: string) => void;
  onDownloadError: (message: string) => void;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function downloadAsset(
  url: string,
  filename: string,
  expectedPrefix: 'video/' | 'image/'
): Promise<string> {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`File unavailable (HTTP ${response.status}).`);
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.startsWith(expectedPrefix)) {
    throw new Error(`Unexpected response type for ${filename}.`);
  }
  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error(`Downloaded file was empty.`);
  }
  const objUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
  }
  return filename;
}

export function LiveWallpaperModal({
  item,
  reducedMotion,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onDownloaded,
  onDownloadError,
}: LiveWallpaperModalProps) {
  const [formatKey, setFormatKey] = useState<LiveWallpaperFormatKey>(
    item.variants[0]?.formatKey ?? 'desktop-16-9'
  );
  const [isPlaying, setIsPlaying] = useState(!reducedMotion);
  const [isDownloading, setIsDownloading] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const variant = useMemo(
    () => item.variants.find((v) => v.formatKey === formatKey) ?? item.variants[0],
    [item, formatKey]
  );

  useEffect(() => {
    setFormatKey(item.variants[0]?.formatKey ?? 'desktop-16-9');
    setIsPlaying(!reducedMotion);
    setJustDownloaded(false);
    setDownloadError(null);
  }, [item, reducedMotion]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      vid.play().catch(() => setIsPlaying(false));
    } else {
      vid.pause();
    }
  }, [isPlaying, variant]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowLeft' && hasPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault();
        onNext();
      } else if (
        event.key === ' ' &&
        (event.target as HTMLElement)?.tagName !== 'BUTTON'
      ) {
        event.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  const handleDownloadVideo = async () => {
    if (!variant || isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    const filename = `${slugify(item.title)}-${variant.filenameRatio}-${variant.width}x${variant.height}.mp4`;
    try {
      await downloadAsset(variant.filePath, filename, 'video/');
      setJustDownloaded(true);
      onDownloaded(filename);
      window.setTimeout(() => setJustDownloaded(false), 2400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to download MP4.';
      setDownloadError(msg);
      onDownloadError(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadPoster = async () => {
    if (!variant || isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    const filename = `${slugify(item.title)}-${variant.filenameRatio}-poster.jpg`;
    try {
      await downloadAsset(variant.posterPath, filename, 'image/');
      onDownloaded(filename);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to download poster.';
      setDownloadError(msg);
      onDownloadError(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-modal-title"
      >
        <div className="modal-topbar">
          <div className="modal-topbar-meta">
            <span className="modal-topbar-title">{item.title}</span>
            <span className="modal-topbar-ratio">
              {variant?.aspectRatio ?? '16:9'} MP4
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close live wallpaper preview"
          >
            <X size={17} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-stage">
          {hasPrev && (
            <button
              type="button"
              className="modal-nav-btn prev"
              onClick={onPrev}
              aria-label="Previous live wallpaper"
            >
              <ChevronLeft size={18} strokeWidth={1.85} aria-hidden="true" />
            </button>
          )}

          <div className="modal-image-frame">
            {variant && (
              <video
                ref={videoRef}
                key={variant.filePath}
                src={variant.filePath}
                poster={variant.posterPath}
                muted
                loop
                playsInline
                autoPlay={!reducedMotion}
                className="modal-image"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={`${item.alt} — looping ${variant.aspectRatio} video`}
              />
            )}
          </div>

          {hasNext && (
            <button
              type="button"
              className="modal-nav-btn next"
              onClick={onNext}
              aria-label="Next live wallpaper"
            >
              <ChevronRight size={18} strokeWidth={1.85} aria-hidden="true" />
            </button>
          )}

          <div className="live-stage-controls">
            <button
              type="button"
              className="live-ctrl-btn"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <span className="live-ctrl-meta">
              <VolumeX size={12} aria-hidden="true" />
              <span>Muted</span>
            </span>
            <span className="live-ctrl-meta">
              <Repeat size={12} aria-hidden="true" />
              <span>{item.durationSec.toFixed(0)}s loop</span>
            </span>
          </div>
        </div>

        <div className="modal-details">
          <div>
            <div className="modal-badges">
              <span className="meta-tag">{item.category}</span>
              <span className="meta-tag">Live MP4</span>
              <span className="meta-tag">Procedural</span>
            </div>

            <h2 id="live-modal-title" className="modal-title">
              {item.title}
            </h2>
            <p className="modal-creator">
              {item.creator} · {item.fps} fps · {item.durationSec.toFixed(1)}s seamless loop
            </p>
            <p className="modal-description">{item.description}</p>
          </div>

          <div>
            <div className="panel-label">
              <span>Device Format</span>
              <span>{item.variants.length} MP4 files</span>
            </div>

            <div className="format-grid" role="radiogroup" aria-label="Select video format">
              {item.variants.map((v) => {
                const active = v.formatKey === variant?.formatKey;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`format-chip ${active ? 'is-selected' : ''}`}
                    onClick={() => {
                      setFormatKey(v.formatKey);
                      setDownloadError(null);
                      setJustDownloaded(false);
                    }}
                  >
                    <span className="format-chip-top">
                      {v.formatKey === 'phone-9-16' ? (
                        <Smartphone size={13} strokeWidth={1.8} aria-hidden="true" />
                      ) : (
                        <Monitor size={13} strokeWidth={1.8} aria-hidden="true" />
                      )}
                      <span className="format-chip-name">{v.label}</span>
                    </span>
                    <span className="format-chip-bottom">
                      <span className="format-chip-ratio">{v.aspectRatio}</span>
                      <span className="format-chip-ratio">{v.fileSizeLabel}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {variant && (
            <div className="specs-grid">
              <div className="spec-box">
                <span className="spec-label">Actual Video</span>
                <span className="spec-value">
                  {variant.width}×{variant.height} {variant.fileFormat}
                </span>
              </div>
              <div className="spec-box">
                <span className="spec-label">Codec / Rate</span>
                <span className="spec-value">
                  {variant.codec} · {variant.fps} fps
                </span>
              </div>
            </div>
          )}

          {variant && (
            <div className="notice-box" style={{ fontSize: '0.785rem' }}>
              <span>
                <strong>Compatibility:</strong> {variant.platformHint}
              </span>
            </div>
          )}

          {downloadError && (
            <div className="modal-error-banner" role="alert">
              <AlertCircle size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{downloadError}</span>
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={handleDownloadPoster}
              disabled={!variant || isDownloading}
            >
              <ImageIcon size={15} strokeWidth={1.85} aria-hidden="true" />
              <span>Poster JPG</span>
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={handleDownloadVideo}
              disabled={!variant || isDownloading}
            >
              {isDownloading ? (
                <>
                  <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                  <span>Downloading...</span>
                </>
              ) : justDownloaded ? (
                <>
                  <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>Downloaded</span>
                </>
              ) : (
                <>
                  <Download size={15} strokeWidth={2} aria-hidden="true" />
                  <span>
                    Download MP4 ({variant?.fileSizeLabel ?? ''})
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="modal-rights-note">{item.usageRights}</div>
        </div>
      </div>
    </div>
  );
}
