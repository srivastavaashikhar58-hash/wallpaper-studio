/**
 * Resolves a public root-relative asset path against Vite's configured `BASE_URL`
 * so the app works identically on root domains (`/`) and subpath hosts
 * like GitHub Pages (`/wallpaper-studio/`).
 */
export function withBase(assetPath: string): string {
  if (/^(https?:)?\/\//.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}
