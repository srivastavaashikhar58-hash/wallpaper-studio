import { useEffect, useState } from 'react';
import {
  Compass,
  Heart,
  Menu,
  Play,
  PlusSquare,
  Search,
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
  subtleTag?: string;
}

const PRIMARY_NAV: NavItem[] = [
  { route: 'discover', label: 'Discover' },
  { route: 'live', label: 'Live' },
  { route: 'create', label: 'Create', subtleTag: 'Paused' },
  { route: 'favorites', label: 'Favorites' },
];

function BrandMark() {
  return (
    <svg
      className="brand-mark-svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M2.5 16.5L8.25 10.75L12.75 15.25L16.5 11.5L21.5 16.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="miter"
      />
      <circle cx="16.25" cy="7.5" r="1.75" fill="currentColor" />
    </svg>
  );
}

function NavIcon({ route }: { route: AppRoute }) {
  switch (route) {
    case 'discover':
      return <Compass size={16} strokeWidth={1.7} aria-hidden="true" />;
    case 'live':
      return <Play size={16} strokeWidth={1.7} aria-hidden="true" />;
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
            <BrandMark />
            <span className="brand-name">Wallpaper Studio</span>
          </button>

          <nav className="header-desktop-nav" aria-label="Primary navigation">
            {PRIMARY_NAV.map((item) => {
              const isActive = route === item.route;
              const isCreate = item.route === 'create';
              return (
                <button
                  key={item.route}
                  type="button"
                  className={`nav-link ${isCreate ? 'nav-link-create' : ''} ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNav(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  title={
                    isCreate
                      ? 'Create — custom generation currently paused'
                      : undefined
                  }
                >
                  {isCreate && (
                    <PlusSquare
                      size={14}
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.label}</span>
                  {item.subtleTag && (
                    <span className="nav-status-dot" aria-label={item.subtleTag} />
                  )}
                  {item.route === 'favorites' && favoriteCount > 0 && (
                    <span
                      className="nav-count"
                      aria-label={`${favoriteCount} saved`}
                    >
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

      {/* Tablet horizontal rail (640px – 1023px) */}
      <nav className="header-tablet-rail" aria-label="Secondary navigation">
        <div className="page-container tablet-rail-inner">
          {[...PRIMARY_NAV, { route: 'account' as AppRoute, label: 'Account' }].map(
            (item) => {
              const isActive = route === item.route;
              const isCreate = item.route === 'create';
              return (
                <button
                  key={item.route}
                  type="button"
                  className={`rail-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleNav(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isCreate && (
                    <PlusSquare
                      size={13}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.label}</span>
                  {'subtleTag' in item && item.subtleTag && (
                    <span className="nav-status-dot" aria-label={item.subtleTag} />
                  )}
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
              <span className="brand-drawer-lockup">
                <BrandMark />
                <span className="brand-name">Wallpaper Studio</span>
              </span>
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
                    {'subtleTag' in item && item.subtleTag && (
                      <span className="drawer-status-label">
                        {item.subtleTag}
                      </span>
                    )}
                    {item.route === 'favorites' && favoriteCount > 0 && (
                      <span className="nav-count">{favoriteCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mobile-drawer-footer">Wallpaper Studio</div>
          </aside>
        </div>
      )}
    </>
  );
}
