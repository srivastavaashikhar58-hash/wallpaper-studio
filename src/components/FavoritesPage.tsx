import { Compass, Heart, Trash2 } from 'lucide-react';
import type { Wallpaper } from '../types/wallpaper';
import { MasonryGrid } from './MasonryGrid';
import { EmptyState } from './EmptyState';

interface FavoritesPageProps {
  wallpapers: Wallpaper[];
  isFavorite: (id: string) => boolean;
  onSelect: (wallpaper: Wallpaper, triggerEl: HTMLElement | null) => void;
  onToggleFavorite: (wallpaper: Wallpaper) => void;
  onClearFavorites: () => void;
  onExplore: () => void;
}

export function FavoritesPage({
  wallpapers,
  isFavorite,
  onSelect,
  onToggleFavorite,
  onClearFavorites,
  onExplore,
}: FavoritesPageProps) {
  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Favorites</h1>
          <p className="section-subtitle">
            Saved locally in this browser until accounts sync in Phase 4.
          </p>
        </div>
        <span className="section-meta">
          {wallpapers.length} {wallpapers.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {wallpapers.length === 0 ? (
        <EmptyState
          icon={<Heart size={20} strokeWidth={1.7} />}
          title="No saved wallpapers"
          description="Save any artwork from Discover, Wallpapers, or AI Wallpapers to build your local collection."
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
            ariaLabel="Favorite wallpapers gallery"
          />
        </>
      )}
    </div>
  );
}
