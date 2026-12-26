import { Heart, Compass } from 'lucide-react';
import type { AppRoute } from '../types/wallpaper';

interface HeaderProps {
  route: AppRoute;
  favoriteCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function Header({ route, favoriteCount, onNavigate }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="page-container header-inner">
        <button
          type="button"
          className="brand-button"
          onClick={() => onNavigate('discover')}
          aria-label="Wallpaper Studio — Go to Discover feed"
        >
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">Wallpaper Studio</span>
          <span className="brand-edition">Archive 01</span>
        </button>

        <nav className="header-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-pill ${route === 'discover' ? 'is-active' : ''}`}
            onClick={() => onNavigate('discover')}
            aria-current={route === 'discover' ? 'page' : undefined}
          >
            <Compass size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>Discover</span>
          </button>

          <button
            type="button"
            className={`nav-pill ${route === 'favorites' ? 'is-active' : ''}`}
            onClick={() => onNavigate('favorites')}
            aria-current={route === 'favorites' ? 'page' : undefined}
          >
            <Heart
              size={15}
              strokeWidth={1.85}
              fill={route === 'favorites' ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>Favorites</span>
            {favoriteCount > 0 && (
              <span className="nav-count" aria-label={`${favoriteCount} saved`}>
                {favoriteCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
