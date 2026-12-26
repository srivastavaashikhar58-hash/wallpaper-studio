import { useCallback, useMemo, useRef, useState } from 'react';
import { SearchX } from 'lucide-react';
import { WALLPAPERS, CATEGORIES } from './data/wallpapers';
import type {
  FilterCategory,
  Wallpaper,
  WallpaperVariant,
} from './types/wallpaper';
import { useFavorites } from './hooks/useFavorites';
import { useHashRoute } from './hooks/useHashRoute';
import { useSearchShortcut } from './hooks/useKeyboardNav';
import { filterWallpapers } from './utils/filterWallpapers';
import { Header } from './components/Header';
import { SearchAndFilters } from './components/SearchAndFilters';
import { MasonryGrid } from './components/MasonryGrid';
import { WallpaperModal } from './components/WallpaperModal';
import { FavoritesPage } from './components/FavoritesPage';
import { EmptyState } from './components/EmptyState';
import { Toast, type ToastMessage } from './components/Toast';

export function App() {
  const { route, navigate } = useHashRoute();
  const {
    favoriteIds,
    favoriteCount,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  } = useFavorites();

  const [selectedCategory, setSelectedCategory] =
    useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWallpaperId, setActiveWallpaperId] = useState<string | null>(
    null
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'default') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, tone === 'error' ? 3800 : 2600);
    },
    []
  );

  useSearchShortcut({
    onFocusSearch: () => {
      if (route !== 'discover') {
        navigate('discover');
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
      } else {
        searchInputRef.current?.focus();
      }
    },
    disabled: Boolean(activeWallpaperId),
  });

  const categoryCounts = useMemo(() => {
    const counts = { All: WALLPAPERS.length } as Record<FilterCategory, number>;
    CATEGORIES.forEach((cat) => {
      if (cat === 'All') return;
      counts[cat] = WALLPAPERS.filter((item) => item.category === cat).length;
    });
    return counts;
  }, []);

  const filteredWallpapers = useMemo(
    () => filterWallpapers(WALLPAPERS, selectedCategory, searchQuery),
    [selectedCategory, searchQuery]
  );

  const favoriteWallpapers = useMemo(() => {
    const map = new Map(WALLPAPERS.map((item) => [item.id, item]));
    return favoriteIds
      .map((id) => map.get(id))
      .filter((item): item is Wallpaper => Boolean(item));
  }, [favoriteIds]);

  const activeList =
    route === 'favorites' ? favoriteWallpapers : filteredWallpapers;

  const activeIndex = useMemo(() => {
    if (!activeWallpaperId) return -1;
    return activeList.findIndex((item) => item.id === activeWallpaperId);
  }, [activeList, activeWallpaperId]);

  const activeWallpaper = useMemo(() => {
    if (!activeWallpaperId) return null;
    if (activeIndex >= 0) return activeList[activeIndex];
    return WALLPAPERS.find((item) => item.id === activeWallpaperId) ?? null;
  }, [activeIndex, activeList, activeWallpaperId]);

  const handleOpenPreview = useCallback(
    (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => {
      lastTriggerRef.current = triggerEl;
      setActiveWallpaperId(wallpaper.id);
    },
    []
  );

  const handleClosePreview = useCallback(() => {
    setActiveWallpaperId(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 10);
  }, []);

  const handlePrev = useCallback(() => {
    if (activeIndex > 0) {
      setActiveWallpaperId(activeList[activeIndex - 1].id);
    }
  }, [activeIndex, activeList]);

  const handleNext = useCallback(() => {
    if (activeIndex >= 0 && activeIndex < activeList.length - 1) {
      setActiveWallpaperId(activeList[activeIndex + 1].id);
    }
  }, [activeIndex, activeList]);

  const handleToggleFavorite = useCallback(
    (wallpaper: Wallpaper) => {
      const added = toggleFavorite(wallpaper.id);
      showToast(
        added
          ? `Saved "${wallpaper.title}" to favorites`
          : `Removed "${wallpaper.title}" from favorites`,
        added ? 'favorite' : 'default'
      );
    },
    [toggleFavorite, showToast]
  );

  const handleClearFavorites = useCallback(() => {
    clearFavorites();
    showToast('Cleared all saved favorites');
  }, [clearFavorites, showToast]);

  const handleDownloaded = useCallback(
    (_wallpaper: Wallpaper, variant: WallpaperVariant, filename: string) => {
      showToast(`Saved ${filename} (${variant.width}×${variant.height})`);
    },
    [showToast]
  );

  const handleDownloadError = useCallback(
    (message: string) => {
      showToast(message, 'error');
    },
    [showToast]
  );

  const hasActiveFilters =
    selectedCategory !== 'All' || searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to gallery
      </a>

      <Header
        route={route}
        favoriteCount={favoriteCount}
        onNavigate={navigate}
      />

      <main id="main-content" className="main-content">
        {route === 'favorites' ? (
          <FavoritesPage
            wallpapers={favoriteWallpapers}
            isFavorite={isFavorite}
            onSelect={handleOpenPreview}
            onToggleFavorite={handleToggleFavorite}
            onClearFavorites={handleClearFavorites}
            onExplore={() => navigate('discover')}
          />
        ) : (
          <div className="page-container">
            <section className="hero-section">
              <div>
                <span className="hero-eyebrow">
                  Curated High-Resolution Gallery
                </span>
                <h1 className="hero-title">
                  Wallpaper <em>Studio</em>
                </h1>
                <p className="hero-subtitle">
                  Quiet, dark-mode photography and digital studies tailored for
                  phones, tablets, studio displays, and ultrawide canvases.
                </p>
              </div>

              <div className="hero-meta" aria-label="Archive summary">
                <span>
                  <strong>{WALLPAPERS.length}</strong> artworks
                </span>
                <span>
                  <strong>{CATEGORIES.length - 1}</strong> categories
                </span>
              </div>
            </section>

            <SearchAndFilters
              searchInputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              categories={CATEGORIES}
              categoryCounts={categoryCounts}
            />

            <div className="results-bar" aria-live="polite">
              <span>
                {filteredWallpapers.length}{' '}
                {filteredWallpapers.length === 1 ? 'wallpaper' : 'wallpapers'}
                {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                {searchQuery.trim()
                  ? ` matching "${searchQuery.trim()}"`
                  : ''}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="results-reset"
                  onClick={handleResetFilters}
                >
                  Reset filters
                </button>
              )}
            </div>

            {filteredWallpapers.length === 0 ? (
              <EmptyState
                icon={<SearchX size={22} strokeWidth={1.7} />}
                title="No matching wallpapers"
                description="Try searching by title, mood, category, or a supported ratio like 16:9, 21:9, 3:4, or 9:16."
                actionLabel="Show all wallpapers"
                onAction={handleResetFilters}
              />
            ) : (
              <MasonryGrid
                wallpapers={filteredWallpapers}
                isFavorite={isFavorite}
                onSelect={handleOpenPreview}
                onToggleFavorite={handleToggleFavorite}
                ariaLabel="Discover wallpapers gallery"
              />
            )}
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="page-container footer-inner">
          <span>
            Wallpaper Studio — Minimal dark curation for every display.
          </span>
          <span className="footer-mono">
            Local catalog · Press / to search · Favorites saved in browser
          </span>
        </div>
      </footer>

      {activeWallpaper && (
        <WallpaperModal
          wallpaper={activeWallpaper}
          isFavorite={isFavorite(activeWallpaper.id)}
          hasPrev={activeIndex > 0}
          hasNext={activeIndex >= 0 && activeIndex < activeList.length - 1}
          onClose={handleClosePreview}
          onPrev={handlePrev}
          onNext={handleNext}
          onToggleFavorite={handleToggleFavorite}
          onDownloaded={handleDownloaded}
          onDownloadError={handleDownloadError}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}
