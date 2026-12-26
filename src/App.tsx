import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SearchX } from 'lucide-react';
import { WALLPAPERS, CATEGORIES } from './data/wallpapers';
import type {
  DeviceFormatKey,
  FilterCategory,
  ResolutionFilter,
  SortOption,
  Wallpaper,
  WallpaperVariant,
} from './types/wallpaper';
import { useFavorites } from './hooks/useFavorites';
import { useAuth } from './hooks/useAuth';
import { useHashRoute } from './hooks/useHashRoute';
import { useSearchShortcut } from './hooks/useKeyboardNav';
import { filterAndSortWallpapers } from './utils/filterWallpapers';
import { Header } from './components/Header';
import { SearchAndFilters } from './components/SearchAndFilters';
import { MasonryGrid } from './components/MasonryGrid';
import { WallpaperModal } from './components/WallpaperModal';
import { FavoritesPage } from './components/FavoritesPage';
import { LiveWallpapersPage } from './components/LiveWallpapersPage';
import { CreatePage } from './components/CreatePage';
import { AccountPage } from './components/AccountPage';
import { EmptyState } from './components/EmptyState';
import { Toast, type ToastMessage } from './components/Toast';

export function App() {
  const { route, navigate } = useHashRoute();
  const auth = useAuth();
  const {
    favoriteIds,
    favoriteCount,
    isCloudMode,
    cloudLoading,
    syncing,
    syncError,
    pendingLocalCount,
    isFavorite,
    toggleFavorite,
    clearFavorites,
    syncLocalFavoritesToCloud,
    dismissLocalSync,
  } = useFavorites(auth.user);

  const [selectedCategory, setSelectedCategory] =
    useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | DeviceFormatKey>(
    'all'
  );
  const [resolutionFilter, setResolutionFilter] =
    useState<ResolutionFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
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
      }, tone === 'error' ? 3800 : 2400);
    },
    []
  );

  const focusSearch = useCallback(() => {
    if (route !== 'discover' && route !== 'wallpapers' && route !== 'ai') {
      navigate('discover');
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      searchInputRef.current?.focus();
    }
  }, [route, navigate]);

  useSearchShortcut({
    onFocusSearch: focusSearch,
    disabled: Boolean(activeWallpaperId),
  });

  // Base pool depends on current section (`AI Wallpapers` shows only AI-generated artworks)
  const sourcePool = useMemo(() => {
    if (route === 'ai') {
      return WALLPAPERS.filter((item) => item.sourceType === 'ai-generated');
    }
    return WALLPAPERS;
  }, [route]);

  const activeCategories = useMemo<FilterCategory[]>(() => {
    return CATEGORIES.filter(
      (cat) => cat === 'All' || sourcePool.some((item) => item.category === cat)
    );
  }, [sourcePool]);

  useEffect(() => {
    if (!activeCategories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [activeCategories, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts = { All: sourcePool.length } as Record<FilterCategory, number>;
    activeCategories.forEach((cat) => {
      if (cat === 'All') return;
      counts[cat] = sourcePool.filter((item) => item.category === cat).length;
    });
    return counts;
  }, [sourcePool, activeCategories]);

  const filteredWallpapers = useMemo(
    () =>
      filterAndSortWallpapers(sourcePool, {
        category: selectedCategory,
        searchQuery,
        deviceFilter,
        resolutionFilter,
        sortBy,
      }),
    [sourcePool, selectedCategory, searchQuery, deviceFilter, resolutionFilter, sortBy]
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

  const relatedWallpapers = useMemo(() => {
    if (!activeWallpaper) return [];
    return WALLPAPERS.filter(
      (item) =>
        item.id !== activeWallpaper.id &&
        item.category === activeWallpaper.category
    ).slice(0, 3);
  }, [activeWallpaper]);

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
        added ? `Saved "${wallpaper.title}"` : `Removed "${wallpaper.title}"`,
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
    selectedCategory !== 'All' ||
    searchQuery.trim().length > 0 ||
    deviceFilter !== 'all' ||
    resolutionFilter !== 'all' ||
    sortBy !== 'featured';

  const handleSyncLocal = useCallback(async () => {
    const res = await syncLocalFavoritesToCloud();
    if (res.message) {
      showToast(res.message, res.ok ? 'default' : 'error');
    }
  }, [syncLocalFavoritesToCloud, showToast]);

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setDeviceFilter('all');
    setResolutionFilter('all');
    setSortBy('featured');
  };

  const renderGalleryView = (
    title?: string,
    subtitle?: string,
    showExtendedFilters = true
  ) => (
    <div className="page-container">
      {title && (
        <div className="section-header">
          <div>
            <h1 className="section-title">{title}</h1>
            {subtitle && <p className="section-subtitle">{subtitle}</p>}
          </div>
          <span className="section-meta">{sourcePool.length} artworks</span>
        </div>
      )}

      <SearchAndFilters
        searchInputRef={searchInputRef}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        categories={activeCategories}
        categoryCounts={categoryCounts}
        deviceFilter={deviceFilter}
        onDeviceChange={setDeviceFilter}
        resolutionFilter={resolutionFilter}
        onResolutionChange={setResolutionFilter}
        sortBy={sortBy}
        onSortChange={setSortBy}
        showExtendedFilters={showExtendedFilters}
      />

      <div className="results-bar" aria-live="polite">
        <span>
          {filteredWallpapers.length}{' '}
          {filteredWallpapers.length === 1 ? 'wallpaper' : 'wallpapers'}
          {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          {deviceFilter !== 'all' ? ' · filtered by device' : ''}
          {resolutionFilter !== 'all' ? ` · ${resolutionFilter.toUpperCase()}+` : ''}
          {searchQuery.trim() ? ` · "${searchQuery.trim()}"` : ''}
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            className="results-reset"
            onClick={handleResetFilters}
          >
            Reset
          </button>
        )}
      </div>

      {filteredWallpapers.length === 0 ? (
        <EmptyState
          icon={<SearchX size={20} strokeWidth={1.7} />}
          title="No matching wallpapers"
          description="Try clearing a filter or searching by mood, category, 4K, or aspect ratio (e.g. 21:9, 16:9, 9:16)."
          actionLabel="Reset filters"
          onAction={handleResetFilters}
        />
      ) : (
        <MasonryGrid
          wallpapers={filteredWallpapers}
          isFavorite={isFavorite}
          onSelect={handleOpenPreview}
          onToggleFavorite={handleToggleFavorite}
          ariaLabel="Wallpaper gallery"
        />
      )}
    </div>
  );

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to gallery
      </a>

      <Header
        route={route}
        favoriteCount={favoriteCount}
        onNavigate={navigate}
        onOpenSearch={focusSearch}
      />

      <main id="main-content" className="main-content">
        {route === 'favorites' && (
          <FavoritesPage
            wallpapers={favoriteWallpapers}
            isCloudMode={isCloudMode}
            cloudLoading={cloudLoading}
            pendingLocalCount={pendingLocalCount}
            syncing={syncing}
            syncError={syncError}
            isFavorite={isFavorite}
            onSelect={handleOpenPreview}
            onToggleFavorite={handleToggleFavorite}
            onClearFavorites={handleClearFavorites}
            onSyncLocal={handleSyncLocal}
            onDismissSync={dismissLocalSync}
            onExplore={() => navigate('discover')}
          />
        )}

        {route === 'live' && (
          <LiveWallpapersPage
            onNotify={(text, tone) => showToast(text, tone ?? 'default')}
          />
        )}

        {route === 'create' && <CreatePage />}

        {route === 'account' && (
          <AccountPage
            isConfigured={auth.isConfigured}
            user={auth.user}
            loading={auth.loading}
            authError={auth.authError}
            favoriteCount={favoriteCount}
            pendingLocalCount={pendingLocalCount}
            syncing={syncing}
            syncError={syncError}
            onSignIn={auth.signIn}
            onSignUp={auth.signUp}
            onSignOut={auth.signOut}
            onDeleteAccount={auth.deleteAccount}
            onSyncLocalFavorites={syncLocalFavoritesToCloud}
            onClearError={auth.clearError}
            onNotify={(text, tone) => showToast(text, tone ?? 'default')}
          />
        )}

        {route === 'discover' && renderGalleryView(undefined, undefined, true)}

        {route === 'wallpapers' &&
          renderGalleryView(
            'Wallpapers',
            'Full static library filtered by category, device format, and verified resolution.',
            true
          )}

        {route === 'ai' &&
          renderGalleryView(
            'AI Wallpapers',
            'AI-generated artworks labeled transparently with source notes and verified downloads.',
            true
          )}
      </main>

      <footer className="site-footer">
        <div className="page-container footer-inner">
          <span>Wallpaper Studio — V2 Preview (Pure Black Edition)</span>
          <span className="footer-mono">
            Branch: v2 · Press / to search · Favorites stored locally
          </span>
        </div>
      </footer>

      {activeWallpaper && (
        <WallpaperModal
          wallpaper={activeWallpaper}
          relatedWallpapers={relatedWallpapers}
          isFavorite={isFavorite(activeWallpaper.id)}
          hasPrev={activeIndex > 0}
          hasNext={activeIndex >= 0 && activeIndex < activeList.length - 1}
          onClose={handleClosePreview}
          onPrev={handlePrev}
          onNext={handleNext}
          onSelectRelated={(rel) => setActiveWallpaperId(rel.id)}
          onToggleFavorite={handleToggleFavorite}
          onDownloaded={handleDownloaded}
          onDownloadError={handleDownloadError}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}
