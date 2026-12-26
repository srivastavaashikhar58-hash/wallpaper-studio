import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  ImageOff,
  Loader2,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {
  DEVICE_FORMATS,
  DEVICE_FORMAT_MAP,
  type DeviceFormatKey,
  type Wallpaper,
  type WallpaperVariant,
} from '../types/wallpaper';
import { downloadWallpaperVariant } from '../utils/download';

interface WallpaperModalProps {
  wallpaper: Wallpaper;
  isFavorite: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  onDownloaded: (wallpaper: Wallpaper, variant: WallpaperVariant, filename: string) => void;
  onDownloadError: (message: string) => void;
}

function FormatIcon({ group }: { group: 'phone' | 'tablet' | 'desktop' | 'ultrawide' }) {
  if (group === 'phone') return <Smartphone size={14} strokeWidth={1.8} aria-hidden="true" />;
  if (group === 'tablet') {
    return <Tablet size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  return <Monitor size={14} strokeWidth={1.8} aria-hidden="true" />;
}

export function WallpaperModal({
  wallpaper,
  isFavorite,
  hasPrev,
  hasNext,
  onClose,
  onPrev,
  onNext,
  onToggleFavorite,
  onDownloaded,
  onDownloadError,
}: WallpaperModalProps) {
  const defaultFormat = useMemo<DeviceFormatKey | null>(() => {
    if (wallpaper.availableFormats.includes('desktop-16-9')) {
      return 'desktop-16-9';
    }
    if (wallpaper.availableFormats.includes('tablet-portrait-3-4')) {
      return 'tablet-portrait-3-4';
    }
    return wallpaper.availableFormats[0] ?? null;
  }, [wallpaper]);

  const [selectedFormat, setSelectedFormat] = useState<DeviceFormatKey | null>(
    defaultFormat
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [imageLoading, setImageLoading] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Sync format & variant cleanly whenever user switches artwork
  useEffect(() => {
    const nextFormat = defaultFormat;
    setSelectedFormat(nextFormat);
    const nextVariants = nextFormat
      ? wallpaper.variantsByFormat[nextFormat] ?? []
      : [];
    setSelectedVariantId(nextVariants[0]?.id ?? '');
    setJustDownloaded(false);
    setDownloadError(null);
    setImageFailed(false);
    setImageLoading(true);
  }, [wallpaper, defaultFormat]);

  const variantsForFormat = useMemo<WallpaperVariant[]>(() => {
    if (!selectedFormat) return [];
    return wallpaper.variantsByFormat[selectedFormat] ?? [];
  }, [wallpaper, selectedFormat]);

  const selectedVariant = useMemo<WallpaperVariant | null>(() => {
    if (variantsForFormat.length === 0) return null;
    return (
      variantsForFormat.find((v) => v.id === selectedVariantId) ??
      variantsForFormat[0]
    );
  }, [variantsForFormat, selectedVariantId]);

  const activeFormatMeta = selectedFormat
    ? DEVICE_FORMAT_MAP[selectedFormat]
    : null;

  const previewSrc = selectedVariant?.filePath ?? wallpaper.previewFallbackPath;

  // Reset image load state when preview source changes
  useEffect(() => {
    setImageFailed(false);
    setImageLoading(true);
    setDownloadError(null);
    setJustDownloaded(false);
  }, [previewSrc]);

  // Focus close button on mount & lock page scrolling
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Keyboard navigation: Esc to close, Left/Right arrows, Tab trap
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'ArrowLeft' && hasPrev) {
        event.preventDefault();
        onPrev();
        return;
      }

      if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault();
        onNext();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  const handleSelectFormat = (formatKey: DeviceFormatKey) => {
    if (!wallpaper.availableFormats.includes(formatKey)) return;
    setSelectedFormat(formatKey);
    const list = wallpaper.variantsByFormat[formatKey] ?? [];
    setSelectedVariantId(list[0]?.id ?? '');
    setJustDownloaded(false);
    setDownloadError(null);
  };

  const handleDownload = async () => {
    if (!selectedVariant || isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const filename = await downloadWallpaperVariant(wallpaper, selectedVariant);
      setJustDownloaded(true);
      onDownloaded(wallpaper, selectedVariant, filename);
      window.setTimeout(() => setJustDownloaded(false), 2400);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to download this wallpaper file.';
      setDownloadError(message);
      onDownloadError(message);
    } finally {
      setIsDownloading(false);
    }
  };

  const unavailableCount =
    DEVICE_FORMATS.length - wallpaper.availableFormats.length;

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-wallpaper-title"
        aria-describedby="modal-wallpaper-desc"
      >
        <div className="modal-topbar">
          <div className="modal-topbar-meta">
            <span className="modal-topbar-title">{wallpaper.title}</span>
            <span className="modal-topbar-ratio">
              {activeFormatMeta?.aspectRatio ?? wallpaper.aspectRatio}
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close preview"
          >
            <X size={18} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        {/* Left / Top Preview Stage */}
        <div className="modal-stage">
          {hasPrev && (
            <button
              type="button"
              className="modal-nav-btn prev"
              onClick={onPrev}
              aria-label="Previous wallpaper"
            >
              <ChevronLeft size={20} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}

          <div className="modal-image-frame">
            {imageLoading && !imageFailed && (
              <div className="modal-image-loader" aria-hidden="true">
                <Loader2 size={20} className="spin-icon" />
              </div>
            )}

            {imageFailed ? (
              <div className="modal-image-error" role="alert">
                <ImageOff size={26} strokeWidth={1.6} aria-hidden="true" />
                <span>Failed to load preview image</span>
              </div>
            ) : (
              <img
                key={previewSrc}
                src={previewSrc}
                alt={`${wallpaper.alt}${activeFormatMeta ? ` — ${activeFormatMeta.label} ${activeFormatMeta.aspectRatio} preview` : ''}`}
                className={`modal-image ${imageLoading ? 'is-loading' : 'is-loaded'}`}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageLoading(false);
                  setImageFailed(true);
                }}
              />
            )}
          </div>

          {hasNext && (
            <button
              type="button"
              className="modal-nav-btn next"
              onClick={onNext}
              aria-label="Next wallpaper"
            >
              <ChevronRight size={20} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}

          <div className="modal-stage-badge" aria-live="polite">
            <span>{activeFormatMeta?.aspectRatio ?? wallpaper.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedVariant
                ? `${selectedVariant.width} × ${selectedVariant.height}`
                : `${wallpaper.sourceWidth} × ${wallpaper.sourceHeight}`}
            </span>
            {selectedVariant && (
              <>
                <span aria-hidden="true">·</span>
                <span>{selectedVariant.fileFormat}</span>
              </>
            )}
          </div>
        </div>

        {/* Right / Bottom Info & Controls Panel */}
        <div className="modal-details">
          <div>
            <div className="modal-category-row">
              <span className="modal-category-badge">{wallpaper.category}</span>
              <span
                className="modal-category-badge"
                style={{ textTransform: 'capitalize' }}
              >
                {wallpaper.orientation}
              </span>
            </div>

            <h2 id="modal-wallpaper-title" className="modal-title">
              {wallpaper.title}
            </h2>
            <p className="modal-creator">Curated by {wallpaper.creator}</p>
            <p id="modal-wallpaper-desc" className="modal-description">
              {wallpaper.description}
            </p>
          </div>

          {/* Device Format Selector */}
          <div>
            <div className="section-label">
              <span>Device Format</span>
              <span>
                {wallpaper.availableFormats.length} of {DEVICE_FORMATS.length} available
              </span>
            </div>

            <div
              className="format-grid"
              role="radiogroup"
              aria-label="Choose device aspect ratio format"
            >
              {DEVICE_FORMATS.map((fmt) => {
                const isAvailable = wallpaper.availableFormats.includes(fmt.key);
                const isSelected = selectedFormat === fmt.key;
                const unavailableReason =
                  wallpaper.missingFormatReason[fmt.key] ??
                  'No suitable native variant available for this format';

                return (
                  <button
                    key={fmt.key}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={!isAvailable}
                    title={isAvailable ? fmt.description : unavailableReason}
                    className={`format-chip ${isSelected ? 'is-selected' : ''} ${!isAvailable ? 'is-unavailable' : ''}`}
                    onClick={() => handleSelectFormat(fmt.key)}
                  >
                    <span className="format-chip-top">
                      <FormatIcon group={fmt.deviceGroup} />
                      <span className="format-chip-name">{fmt.label}</span>
                    </span>
                    <span className="format-chip-bottom">
                      <span className="format-chip-ratio">{fmt.aspectRatio}</span>
                      {!isAvailable && (
                        <span className="format-chip-status">N/A</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {unavailableCount > 0 && (
              <p className="format-availability-note">
                Some aspect ratios are marked <strong>N/A</strong> because this
                source composition lacks a native or high-quality crop for those
                displays.
              </p>
            )}
          </div>

          {/* Resolution Variants for Selected Format */}
          <div>
            <div className="section-label">
              <span>
                {activeFormatMeta
                  ? `${activeFormatMeta.label} Resolutions`
                  : 'Available Resolutions'}
              </span>
              <span>
                {variantsForFormat.length}{' '}
                {variantsForFormat.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            {variantsForFormat.length === 0 ? (
              <div className="variant-empty">
                No downloadable file is available for this format yet.
              </div>
            ) : (
              <div
                className="variant-list"
                role="radiogroup"
                aria-label="Choose download resolution"
              >
                {variantsForFormat.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`variant-option ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setDownloadError(null);
                        setJustDownloaded(false);
                      }}
                    >
                      <span className="variant-left">
                        <span className="variant-name">{variant.label}</span>
                        <span className="variant-hint">
                          {activeFormatMeta?.aspectRatio} · {variant.fileFormat}
                        </span>
                      </span>
                      <span className="variant-right">
                        <span className="variant-dims">
                          {variant.width} × {variant.height}
                        </span>
                        <span className="variant-size">
                          {variant.fileSizeLabel}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Verified File Specs & Color Palette */}
          <div className="specs-grid">
            <div className="spec-box">
              <span className="spec-label">Actual File</span>
              <span className="spec-value">
                {selectedVariant
                  ? `${selectedVariant.width}×${selectedVariant.height} ${selectedVariant.fileFormat}`
                  : `${wallpaper.sourceWidth}×${wallpaper.sourceHeight}`}
              </span>
            </div>
            <div className="spec-box">
              <span className="spec-label">Color Tone</span>
              <div className="palette-row" aria-label="Color palette swatches">
                {wallpaper.palette.map((color) => (
                  <span
                    key={color}
                    className="palette-swatch"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="modal-tags" aria-label="Tags">
            {wallpaper.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>

          {/* Download error notice */}
          {downloadError && (
            <div className="modal-error-banner" role="alert">
              <AlertCircle size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>{downloadError}</span>
            </div>
          )}

          {/* Primary Actions */}
          <div className="modal-actions">
            <button
              type="button"
              className={`btn-secondary ${isFavorite ? 'is-favorited' : ''}`}
              onClick={() => onToggleFavorite(wallpaper)}
              aria-pressed={isFavorite}
              aria-label={
                isFavorite
                  ? `Remove ${wallpaper.title} from favorites`
                  : `Add ${wallpaper.title} to favorites`
              }
            >
              <Heart
                size={17}
                strokeWidth={1.9}
                fill={isFavorite ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={handleDownload}
              disabled={!selectedVariant || isDownloading}
            >
              {isDownloading ? (
                <>
                  <Loader2 size={17} className="spin-icon" aria-hidden="true" />
                  <span>Downloading…</span>
                </>
              ) : justDownloaded ? (
                <>
                  <Check size={17} strokeWidth={2.2} aria-hidden="true" />
                  <span>Downloaded</span>
                </>
              ) : (
                <>
                  <Download size={17} strokeWidth={2} aria-hidden="true" />
                  <span>
                    Download{' '}
                    {selectedVariant
                      ? `${selectedVariant.fileFormat} (${selectedVariant.fileSizeLabel})`
                      : ''}
                  </span>
                </>
              )}
            </button>
          </div>

          <div className="modal-keyboard-hint" aria-hidden="true">
            <span>
              <kbd>←</kbd>
              <kbd>→</kbd> Browse
            </span>
            <span>
              <kbd>Esc</kbd> Close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
