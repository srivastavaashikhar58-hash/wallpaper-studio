import { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from '../types/wallpaper';

const VALID_ROUTES: AppRoute[] = [
  'discover',
  'live',
  'create',
  'favorites',
  'account',
];

function parseHash(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (hash === 'wallpapers' || hash === 'ai') {
    return 'discover';
  }
  if (VALID_ROUTES.includes(hash as AppRoute)) {
    return hash as AppRoute;
  }
  return 'discover';
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return 'discover';
    return parseHash();
  });

  useEffect(() => {
    const initialRaw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
    if (initialRaw === 'wallpapers' || initialRaw === 'ai') {
      window.location.hash = '#/discover';
    }
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetHash = `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
