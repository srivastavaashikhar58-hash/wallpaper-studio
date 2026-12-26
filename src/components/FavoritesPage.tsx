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
      <section className="hero-section">
        <div>
          <span className="hero-eyebrow">Saved Locally · This Device</span>
          <h1 className="hero-title">
            Your <em>Favorites</em>
          </h1>
          <p className="hero-subtitle">
            Every artwork you save stays stored right in your browser so your
            personal collection is waiting whenever you return.
          </p>
        </div>

        <div className="hero-meta">
          <span>
            <strong>{wallpapers.length}</strong>{' '}
            {wallpapers.length === 1 ? 'saved frame' : 'saved frames'}
          </span>
        </div>
      </section>

      {wallpapers.length === 0 ? (
        <EmptyState
          icon={<Heart size={22} strokeWidth={1.7} />}
          title="No favorites yet"
          description="Tap the heart on any wallpaper while exploring to curate your own personal dark-mode gallery."
          actionLabel="Explore collection"
          actionIcon={<Compass size={16} strokeWidth={1.9} />}
          onAction={onExplore}
        />
      ) : (
        <>
          <div className="favorites-toolbar">
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Showing {wallpapers.length}{' '}
              {wallpapers.length === 1 ? 'wallpaper' : 'wallpapers'} in your
              collection
            </span>

            <button
              type="button"
              className="btn-danger-ghost"
              onClick={onClearFavorites}
            >
              <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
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
