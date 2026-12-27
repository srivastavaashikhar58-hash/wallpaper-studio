import { useEffect, useMemo, useRef, useState } from 'react';
import { Info, Search, SearchX, X } from 'lucide-react';
import { LIVE_CATEGORIES, LIVE_WALLPAPERS } from '../data/liveWallpapers';
import type { LiveWallpaper } from '../types/liveWallpaper';
import { LiveWallpaperCard } from './LiveWallpaperCard';
import { LiveWallpaperModal } from './LiveWallpaperModal';
import { EmptyState } from './EmptyState';

interface LiveWallpapersPageProps {
  onBrowseStatic?: () => void;
  onNotify: (text: string, tone?: 'default' | 'error') => void;
}

const PLATFORM_COMPAT = [
  {
    platform: 'iOS / iPadOS',
    format: 'Live Photo (converted)',
    support: 'Partial',
    note: 'Raw MP4 videos cannot be set directly as native Lock Screen wallpapers without converting to a Live Photo.',
  },
  {
    platform: 'Android',
    format: 'MP4 (H.264, muted)',
    support: 'Native / App',
    note: 'Supported natively on select OEM launchers (e.g., Samsung) or via lightweight live-wallpaper picker apps.',
  },
  {
    platform: 'macOS',
    format: 'MOV / Aerial Loop',
    support: 'Third-party / Aerial',
    note: 'System screen savers accept Aerial-compatible loops; continuous desktop video wallpapers require a companion app.',
  },
  {
    platform: 'Windows 11',
    format: 'MP4 / WebM',
    support: 'Companion App',
    note: 'Requires an app such as Lively Wallpaper or Wallpaper Engine to render looping videos behind desktop icons.',
  },
];

export function LiveWallpapersPage({ onNotify }: LiveWallpapersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIVE_WALLPAPERS.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.category,
        item.description,
        ...item.tags,
        ...item.variants.map((v) => `${v.aspectRatio} ${v.width}x${v.height} ${v.fileFormat}`),
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((term) => haystack.includes(term));
    });
  }, [searchQuery, selectedCategory]);

  const activeIndex = useMemo(
    () => (activeId ? filtered.findIndex((i) => i.id === activeId) : -1),
    [filtered, activeId]
  );

  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : null;

  const handleOpen = (item: LiveWallpaper, trigger: HTMLElement | null) => {
    lastTriggerRef.current = trigger;
    setActiveId(item.id);
  };

  const handleClose = () => {
    setActiveId(null);
    window.setTimeout(() => lastTriggerRef.current?.focus(), 10);
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Live Wallpapers</h1>
          <p className="section-subtitle">
            Seamless, muted H.264 looping videos with static JPG fallbacks. Hover
            or tap Play to preview.
          </p>
        </div>
        <span className="section-meta">
          {LIVE_WALLPAPERS.length} loops · Desktop &amp; Phone MP4
        </span>
      </div>

      {reducedMotion && (
        <div className="notice-box" style={{ marginBottom: '14px' }}>
          <Info size={15} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>
            <strong>Reduced motion is enabled.</strong> Autoplay previews are
            paused automatically — use the Play button on any card to watch a
            loop.
          </span>
        </div>
      )}

      <section className="toolbar-wrap" aria-label="Search live wallpapers">
        <div className="toolbar-primary">
          <div className="search-field">
            <span className="search-icon" aria-hidden="true">
              <Search size={15} strokeWidth={1.8} />
            </span>
            <label htmlFor="live-search" className="sr-only">
              Search live wallpapers
            </label>
            <input
              ref={searchRef}
              id="live-search"
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live loops, rain, aurora, 3d..."
              autoComplete="off"
              spellCheck={false}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setSearchQuery('');
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
              >
                <X size={13} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="collection-picker-wrap">
            <label htmlFor="live-category-filter" className="collection-picker-label">
              Category
            </label>
            <div className="select-wrap select-wrap-collection">
              <select
                id="live-category-filter"
                className="filter-select filter-select-strong"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {LIVE_CATEGORIES.map((cat) => {
                  const count =
                    cat === 'All'
                      ? LIVE_WALLPAPERS.length
                      : LIVE_WALLPAPERS.filter((i) => i.category === cat).length;
                  return (
                    <option key={cat} value={cat}>
                      {cat} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<SearchX size={20} strokeWidth={1.7} />}
          title="No matching live wallpapers"
          description="Try clearing your search or choosing another category."
          actionLabel="Reset filters"
          onAction={() => {
            setSearchQuery('');
            setSelectedCategory('All');
          }}
        />
      ) : (
        <section className="live-grid" aria-label="Live wallpapers gallery">
          {filtered.map((item) => (
            <LiveWallpaperCard
              key={item.id}
              item={item}
              reducedMotion={reducedMotion}
              onSelect={handleOpen}
            />
          ))}
        </section>
      )}

      <section
        className="v2-panel"
        style={{ marginTop: '28px' }}
        aria-label="Platform compatibility guide"
      >
        <div className="panel-label">
          <span>Platform Compatibility Reference</span>
          <span>Honest OS Support</span>
        </div>

        <div className="table-scroll">
          <table className="compat-table">
            <thead>
              <tr>
                <th>Platform</th>
                <th>Format</th>
                <th>Support</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_COMPAT.map((row) => (
                <tr key={row.platform}>
                  <td>{row.platform}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.785rem' }}>
                    {row.format}
                  </td>
                  <td>
                    <span className="status-outline">{row.support}</span>
                  </td>
                  <td>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {activeItem && (
        <LiveWallpaperModal
          item={activeItem}
          reducedMotion={reducedMotion}
          hasPrev={activeIndex > 0}
          hasNext={activeIndex >= 0 && activeIndex < filtered.length - 1}
          onClose={handleClose}
          onPrev={() => setActiveId(filtered[activeIndex - 1].id)}
          onNext={() => setActiveId(filtered[activeIndex + 1].id)}
          onDownloaded={(filename) => onNotify(`Saved ${filename}`)}
          onDownloadError={(msg) => onNotify(msg, 'error')}
        />
      )}
    </div>
  );
}
