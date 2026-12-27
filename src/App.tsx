import { useCallback, useMemo, useRef, useState } from 'react';
import { SearchX, ArrowUpRight } from 'lucide-react';
import { WALLPAPERS } from './data/wallpapers';
import { LIVE_WALLPAPERS } from './data/liveWallpapers';
import type {
  ArtworkTypeFilter,
  CollectionKey,
  DeviceFormatKey,
  ResolutionFilter,
  SortOption,
  Wallpaper,
  WallpaperVariant,
} from './types/wallpaper';
import { useFavorites } from './hooks/useFavorites';
import { useAuth } from './hooks/useAuth';
import { useHashRoute } from './hooks/useHashRoute';
import { useSearchShortcut } from './hooks/useKeyboardNav';
import {
  filterAndSortWallpapers,
  matchesCollection,
} from './utils/filterWallpapers';
import { Header } from './components/Header';
import {
  SearchAndFilters,
  type CollectionOption,
} from './components/SearchAndFilters';
import { MasonryGrid } from './components/MasonryGrid';
import { WallpaperModal } from './components/WallpaperModal';
import { FavoritesPage } from './components/FavoritesPage';
import { LiveWallpapersPage } from './components/LiveWallpapersPage';
import { CreatePage } from './components/CreatePage';
import { AccountPage } from './components/AccountPage';
import { EmptyState } from './components/EmptyState';
import { Toast, type ToastMessage } from './components/Toast';

const ORDERED_COLLECTIONS: CollectionKey[] = [
  'All',
  'Anime',
  'Marvel',
  'Crossovers',
  'Original Cinematic',
  'AI Generated',
  'Nature',
  'Space',
  'Architecture',
  'Abstract',
  'Minimal',
  'Digital Art',
  '3D Art',
  'Landscapes',
  'Cyberpunk',
  'Dark',
  'Gradient',
  'Texture',
];

const CURATED_SHORTCUTS: Array<{
  key: CollectionKey | 'Live Wallpapers';
  label: string;
  isLive?: boolean;
}> = [
  { key: 'Anime', label: 'Anime' },
  { key: 'Marvel', label: 'Marvel' },
  { key: 'Crossovers', label: 'Crossovers' },
  { key: 'Original Cinematic', label: 'Original Cinematic' },
  { key: 'Live Wallpapers', label: 'Live Wallpapers', isLive: true },
];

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

  const [selectedCollection, setSelectedCollection] =
    useState<CollectionKey>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | DeviceFormatKey>(
    'all'
  );
  const [resolutionFilter, setResolutionFilter] =
    useState<ResolutionFilter>('all');
  const [characterFilter, setCharacterFilter] = useState<string>('all');
  const [artworkTypeFilter, setArtworkTypeFilter] =
    useState<ArtworkTypeFilter>('all');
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
    if (route !== 'discover') {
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

  const hasReviewPending = useMemo(
    () => WALLPAPERS.some((item) => item.publicationStatus === 'review-pending'),
    []
  );

  const visibleShortcuts = useMemo(() => {
    return CURATED_SHORTCUTS.map((shortcut) => ({
      ...shortcut,
      count: shortcut.isLive
        ? LIVE_WALLPAPERS.length
        : WALLPAPERS.filter((item) =>
            matchesCollection(item, shortcut.key as CollectionKey)
          ).length,
    })).filter((shortcut) => shortcut.isLive || shortcut.count > 0);
  }, []);

  const collections = useMemo<CollectionOption[]>(() => {
    return ORDERED_COLLECTIONS.map((key) => ({
      key,
      label: key === 'All' ? 'All Collections' : key,
      count: WALLPAPERS.filter((item) => matchesCollection(item, key)).length,
    })).filter((option) => option.key === 'All' || option.count > 0);
  }, []);

  const characters = useMemo<string[]>(() => {
    return Array.from(
      new Set(
        WALLPAPERS.map((item) => item.characterName).filter(
          (name): name is string => Boolean(name)
        )
      )
    ).sort((a, b) => a.localeCompare(b));
  }, []);

  const filteredWallpapers = useMemo(
    () =>
      filterAndSortWallpapers(WALLPAPERS, {
        collection: selectedCollection,
        searchQuery,
        deviceFilter,
        resolutionFilter,
        characterFilter,
        artworkTypeFilter,
        sortBy,
      }),
    [
      selectedCollection,
      searchQuery,
      deviceFilter,
      resolutionFilter,
      characterFilter,
      artworkTypeFilter,
      sortBy,
    ]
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

  const handleSyncLocal = useCallback(async () => {
    const res = await syncLocalFavoritesToCloud();
    if (res.message) {
      showToast(res.message, res.ok ? 'default' : 'error');
    }
  }, [syncLocalFavoritesToCloud, showToast]);

  const handleResetFilters = () => {
    setSelectedCollection('All');
    setSearchQuery('');
    setDeviceFilter('all');
    setResolutionFilter('all');
    setCharacterFilter('all');
    setArtworkTypeFilter('all');
    setSortBy('featured');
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
            onQuickDownloaded={handleDownloaded}
            onQuickDownloadError={handleDownloadError}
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

        {route === 'discover' && (
          <div className="page-container">
            <header className="discover-header">
              <div className="discover-intro">
                <h1 className="discover-title">Curated walls</h1>
                <p className="discover-subtitle">
                  Minimal photography, 4K masters, and cinematic scenes sized
                  for every display.
                </p>
              </div>
              <span className="discover-stats">
                {WALLPAPERS.length} static · {LIVE_WALLPAPERS.length} live
              </span>
            </header>

            <nav
              className="curated-shortcuts"
              aria-label="Curated collections"
            >
              {visibleShortcuts.map((shortcut) => {
                const isActive =
                  !shortcut.isLive && selectedCollection === shortcut.key;
                return (
                  <button
                    key={shortcut.key}
                    type="button"
                    className={`curated-shortcut ${isActive ? 'is-active' : ''}`}
                    aria-pressed={shortcut.isLive ? undefined : isActive}
                    onClick={() => {
                      if (shortcut.isLive) {
                        navigate('live');
                        return;
                      }
                      setSelectedCollection(
                        isActive ? 'All' : (shortcut.key as CollectionKey)
                      );
                    }}
                  >
                    <span className="curated-shortcut-label">
                      {shortcut.label}
                    </span>
                    <span className="curated-shortcut-meta">
                      <span>{shortcut.count}</span>
                      {shortcut.isLive && (
                        <ArrowUpRight
                          size={12}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>

            <SearchAndFilters
              searchInputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCollection={selectedCollection}
              onSelectCollection={setSelectedCollection}
              collections={collections}
              deviceFilter={deviceFilter}
              onDeviceChange={setDeviceFilter}
              resolutionFilter={resolutionFilter}
              onResolutionChange={setResolutionFilter}
              characterFilter={characterFilter}
              onCharacterChange={setCharacterFilter}
              characters={characters}
              artworkTypeFilter={artworkTypeFilter}
              onArtworkTypeChange={setArtworkTypeFilter}
              hasReviewPending={hasReviewPending}
              sortBy={sortBy}
              onSortChange={setSortBy}
              resultCount={filteredWallpapers.length}
              onResetAll={handleResetFilters}
            />

            {filteredWallpapers.length === 0 ? (
              <EmptyState
                icon={<SearchX size={20} strokeWidth={1.7} />}
                title="No matching wallpapers"
                description="Try clearing a filter or searching by mood, character, 4K, or aspect ratio (e.g. 21:9, 16:9, 9:16)."
                actionLabel="Clear all filters"
                onAction={handleResetFilters}
              />
            ) : (
              <MasonryGrid
                wallpapers={filteredWallpapers}
                isFavorite={isFavorite}
                onSelect={handleOpenPreview}
                onToggleFavorite={handleToggleFavorite}
                onQuickDownloaded={handleDownloaded}
                onQuickDownloadError={handleDownloadError}
                ariaLabel="Wallpaper gallery"
              />
            )}
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="page-container footer-inner">
          <span>Wallpaper Studio</span>
          <span className="footer-mono">Press / to search</span>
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
