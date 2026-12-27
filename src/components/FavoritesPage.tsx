import { AlertCircle, Cloud, Compass, Heart, Loader2, Trash2 } from 'lucide-react';
import type { Wallpaper, WallpaperVariant } from '../types/wallpaper';
import { MasonryGrid } from './MasonryGrid';
import { EmptyState } from './EmptyState';

interface FavoritesPageProps {
  wallpapers: Wallpaper[];
  isCloudMode: boolean;
  cloudLoading: boolean;
  pendingLocalCount: number;
  syncing: boolean;
  syncError: string | null;
  isFavorite: (id: string) => boolean;
  onSelect: (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  onQuickDownloaded?: (
    wallpaper: Wallpaper,
    variant: WallpaperVariant,
    filename: string
  ) => void;
  onQuickDownloadError?: (message: string) => void;
  onClearFavorites: () => void;
  onSyncLocal: () => void;
  onDismissSync: () => void;
  onExplore: () => void;
}

export function FavoritesPage({
  wallpapers,
  isCloudMode,
  cloudLoading,
  pendingLocalCount,
  syncing,
  syncError,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onQuickDownloaded,
  onQuickDownloadError,
  onClearFavorites,
  onSyncLocal,
  onDismissSync,
  onExplore,
}: FavoritesPageProps) {
  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Favorites</h1>
          <p className="section-subtitle">
            {isCloudMode
              ? 'Synced to your Supabase Free account across devices.'
              : 'Saved locally in this browser. Sign in under Account to sync across devices.'}
          </p>
        </div>
        <span className="section-meta">
          {cloudLoading
            ? 'Loading...'
            : `${wallpapers.length} ${wallpapers.length === 1 ? 'item' : 'items'}${
                isCloudMode ? ' · Cloud' : ' · Local'
              }`}
        </span>
      </div>

      {syncError && (
        <div className="modal-error-banner" role="alert" style={{ marginBottom: '14px' }}>
          <AlertCircle size={15} strokeWidth={1.9} aria-hidden="true" />
          <span>{syncError}</span>
        </div>
      )}

      {isCloudMode && pendingLocalCount > 0 && (
        <div
          className="notice-box"
          style={{
            marginBottom: '16px',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '10px', flex: '1 1 240px' }}>
            <Cloud size={16} strokeWidth={1.8} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>
              <strong>
                {pendingLocalCount} local{' '}
                {pendingLocalCount === 1 ? 'favorite' : 'favorites'} ready to
                sync.
              </strong>{' '}
              Add them to your cloud account now.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ flex: '0 0 auto', height: '34px', padding: '0 14px', fontSize: '0.857rem' }}
              onClick={onSyncLocal}
              disabled={syncing}
            >
              {syncing ? (
                <Loader2 size={13} className="spin-icon" aria-hidden="true" />
              ) : (
                <Cloud size={13} aria-hidden="true" />
              )}
              <span>{syncing ? 'Syncing...' : 'Sync now'}</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: '34px', padding: '0 12px', fontSize: '0.857rem' }}
              onClick={onDismissSync}
              disabled={syncing}
            >
              Later
            </button>
          </div>
        </div>
      )}

      {cloudLoading ? (
        <div className="empty-state">
          <Loader2 size={20} className="spin-icon" aria-hidden="true" />
          <p className="empty-description" style={{ marginTop: '12px', marginBottom: 0 }}>
            Loading your cloud favorites...
          </p>
        </div>
      ) : wallpapers.length === 0 ? (
        <EmptyState
          icon={<Heart size={20} strokeWidth={1.7} />}
          title="No saved wallpapers"
          description="Save any artwork from Discover to build your personal wallpaper collection."
          actionLabel="Browse Discover"
          actionIcon={<Compass size={15} strokeWidth={1.9} />}
          onAction={onExplore}
        />
      ) : (
        <>
          <div className="favorites-toolbar">
            <span className="section-meta">
              Showing {wallpapers.length} saved
            </span>

            <button
              type="button"
              className="btn-secondary"
              style={{ height: '34px', padding: '0 12px', fontSize: '0.857rem' }}
              onClick={onClearFavorites}
            >
              <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>Clear all</span>
            </button>
          </div>

          <MasonryGrid
            wallpapers={wallpapers}
            isFavorite={isFavorite}
            onSelect={onSelect}
            onToggleFavorite={onToggleFavorite}
            onQuickDownloaded={onQuickDownloaded}
            onQuickDownloadError={onQuickDownloadError}
            ariaLabel="Favorite wallpapers gallery"
          />
        </>
      )}
    </div>
  );
}
