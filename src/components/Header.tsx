import { useEffect, useState } from 'react';
import {
  Compass,
  Grid,
  Heart,
  Menu,
  Play,
  PlusSquare,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { AppRoute } from '../types/wallpaper';

interface HeaderProps {
  route: AppRoute;
  favoriteCount: number;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
}

interface NavItem {
  route: AppRoute;
  label: string;
  shortLabel?: string;
}

const PRIMARY_NAV: NavItem[] = [
  { route: 'discover', label: 'Discover' },
  { route: 'wallpapers', label: 'Wallpapers' },
  { route: 'live', label: 'Live Wallpapers', shortLabel: 'Live' },
  { route: 'ai', label: 'AI Wallpapers', shortLabel: 'AI' },
  { route: 'create', label: 'Create' },
  { route: 'favorites', label: 'Favorites' },
];

function NavIcon({ route }: { route: AppRoute }) {
  switch (route) {
    case 'discover':
      return <Compass size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'wallpapers':
      return <Grid size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'live':
      return <Play size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'ai':
      return <Sparkles size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'create':
      return <PlusSquare size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'favorites':
      return <Heart size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'account':
      return <User size={16} strokeWidth={1.7} aria-hidden="true" />;
  }
}

export function Header({
  route,
  favoriteCount,
  onNavigate,
  onOpenSearch,
}: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleNav = (nextRoute: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(nextRoute);
  };

  return (
    <>
      <header className="site-header">
        <div className="page-container header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={() => handleNav('discover')}
            aria-label="Wallpaper Studio — Go to Discover"
          >
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">Wallpaper Studio</span>
          </button>

          <nav className="header-desktop-nav" aria-label="Primary navigation">
            {PRIMARY_NAV.map((item) => {
              const isActive = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  className={`nav-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNav(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{item.shortLabel ?? item.label}</span>
                  {item.route === 'favorites' && favoriteCount > 0 && (
                    <span className="nav-count" aria-label={`${favoriteCount} saved`}>
                      {favoriteCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-icon-btn"
              onClick={onOpenSearch}
              aria-label="Search wallpapers"
              title="Search (/)"
            >
              <Search size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>

            <button
              type="button"
              className={`account-nav-btn ${route === 'account' ? 'is-active' : ''}`}
              onClick={() => handleNav('account')}
              aria-current={route === 'account' ? 'page' : undefined}
            >
              <User size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>Account</span>
            </button>

            <button
              type="button"
              className="header-icon-btn mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
            >
              <Menu size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Tablet horizontal rail for quick access between 640px and 1023px */}
      <nav className="header-tablet-rail" aria-label="Secondary navigation">
        <div className="page-container tablet-rail-inner">
          {[...PRIMARY_NAV, { route: 'account' as AppRoute, label: 'Account' }].map(
            (item) => {
              const isActive = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  className={`rail-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNav(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{item.shortLabel ?? item.label}</span>
                  {item.route === 'favorites' && favoriteCount > 0 && (
                    <span className="nav-count">{favoriteCount}</span>
                  )}
                </button>
              );
            }
          )}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDrawerOpen(false);
          }}
          role="presentation"
        >
          <aside
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
          >
            <div className="mobile-drawer-header">
              <span className="brand-name">Wallpaper Studio</span>
              <button
                type="button"
                className="header-icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <nav className="mobile-drawer-nav" aria-label="Mobile navigation">
              {[
                ...PRIMARY_NAV,
                { route: 'account' as AppRoute, label: 'Account' },
              ].map((item) => {
                const isActive = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    className={`drawer-link ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleNav(item.route)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="drawer-link-left">
                      <NavIcon route={item.route} />
                      <span>{item.label}</span>
                    </span>
                    {item.route === 'favorites' && favoriteCount > 0 && (
                      <span className="nav-count">{favoriteCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mobile-drawer-footer">
              V2 Preview · Pure Black Edition
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
