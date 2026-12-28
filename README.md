# Wallpaper Studio

A minimal pure black-and-white wallpaper gallery featuring responsive masonry discovery, curated collections, seamless looping live wallpapers, verified device-specific downloads up to native **4K UHD**, and optional cloud-synced favorites powered by **Supabase Free**.

> **Live Demo:** https://srivastavaashikhar58-hash.github.io/wallpaper-studio/

![Wallpaper Studio desktop gallery](docs/screenshots/desktop-discover.png)

<p align="center">
  <img src="docs/screenshots/mobile-discover.png" alt="Wallpaper Studio mobile gallery" width="320" />
</p>

---

## Key Features

- **Minimal Pure Black-and-White Interface** — Pure `#000000` OLED canvas, crisp `Inter` + `JetBrains Mono` typography, hairline borders, high-contrast neutral grays (WCAG AA+), visible keyboard focus, and restrained motion (`prefers-reduced-motion` respected). Wallpaper artwork provides all the color.
- **Editorial Discovery & Curated Shortcuts** — Compact heading above the fold with instant shortcuts for **Anime**, **Marvel**, **Crossovers**, **Original Cinematic**, and **Live Wallpapers**, each displaying real live item counts.
- **Search & Expandable Filters** — Prominent search bar (`/` or `Cmd/Ctrl+K` shortcut), clean **Collection** selector, and a single expandable **Filters** panel housing **Device**, **Resolution**, **Character**, **Artwork Type**, and **Sort**. Active filters appear as removable chips with a one-click **Clear all**.
- **Responsive Balanced Masonry Feed** — Adapts from small phones (`360px`, 2 columns) through tablets (`768px`, 3 cols), laptops (`1024px`, 4 cols), desktops (`1440px`, 5 cols), and ultrawide displays (`1920px+`, 6–7 cols) with reserved aspect ratios to prevent layout shifts.
- **Cross-Device Preview Modal** — Artwork-first preview with a non-overlapping specs bar below the image, real variant switching across **Phone Tall (`9:19.5`)**, **Phone (`9:16`)**, **Tablet Portrait (`3:4`)**, **Tablet Landscape (`4:3`)**, **Desktop (`16:9`, up to `3840×2160`)**, and **Ultrawide (`21:9`, up to `3440×1440`)**. Unavailable formats are honestly marked **`N/A`** — no stretching or fake upscaling.
- **Verified Downloads** — Quick-download on cards (accessible on hover, focus, and touchscreens) and full downloads inside the modal validate HTTP status, MIME type, and non-empty blobs, saving files as `<title>-<ratio>-<width>x<height>.<ext>`.
- **Live Wallpapers (`#/live`)** — 5 original seamless H.264 looping MP4 wallpapers (`Midnight Rain`, `Obsidian Rotation`, `Lunar Drift`, `Carbon Flow`, `Aurora Horizon`) with desktop (`1280×720`) and phone (`720×1280`) downloads, static JPG posters, muted previews, play/pause controls, reduced-motion handling, and honest OS compatibility guidance.
- **Favorites & Optional Cloud Sync (`#/favorites`, `#/account`)** — Works immediately with `localStorage` persistence and no sign-in required. Optionally sign in with **Supabase Free** (Row-Level Security, email auth, self-serve account deletion) to sync favorites across devices and migrate existing local favorites in one click.
- **Honest Unavailable States (`#/create`)** — Custom AI generation stays transparently paused until a verified free provider with a hard usage cap is configured. No fake generations or paid billing.
- **Public-Safe Release Pipeline** — Third-party fan-art entries marked `review-pending` are gated out at **both** runtime (`src/data/wallpapers.ts`) and build time (`scripts/clean-public-dist.mjs`), keeping the public release strictly limited to approved original artworks.

---

## Tech Stack

- **React 19** + **TypeScript 5.8**
- **Vite 6** (with subpath support via `import.meta.env.BASE_URL` for GitHub Pages)
- **Supabase JS (`@supabase/supabase-js`)** — optional free-tier auth & RLS-protected cloud favorites
- **Lucide React** — minimal monochrome icon set
- **CSS Custom Properties** — pure monochrome design tokens (`src/styles/tokens.css`, `src/styles/global.css`)
- **Node.js + macOS `sips` / Swift AVFoundation** — deterministic procedural 4K renders, live MP4 loops, focal-point cropping, thumbnailing, and verified manifest generation

---

## Public Catalog Overview

| Asset Group | Public Count | Notes |
| --- | ---: | --- |
| Static Artworks | **41** | `13` procedural 4K masters + `24` original AI-generated scenes + `4` attributed fan-art editions |
| Verified Device Variants | **187** | Focal-point-cropped, zero upscaling; `13` artworks include native `3840×2160` 4K desktop + `3440×1440` ultrawide |
| Gallery Thumbnails (`≤640px`) | **41** | `2.29 MB` total, lazy-loaded below the fold |
| Live Looping MP4 Wallpapers | **5** | `10` MP4 files + `10` JPG posters (`7.13 MB` total) |
| **Total Unique Wallpapers** | **`46`** | `41` static + `5` live |

> **Artwork Rights & Separation:** Original procedural renders and original AI-generated compositions are labeled **Original**. Unofficial character fan art (`Gojo Satoru`, `Ryomen Sukuna`, `Itachi Uchiha`, `Moon Knight`) is explicitly labeled **Fan Art** with source attribution and non-affiliation notices. Any future items marked `publicationStatus: 'review-pending'` remain excluded from public builds (`VITE_INCLUDE_REVIEW_ARTWORK` defaults to `false`), and private user uploads remain gitignored in `_unpublished_review/`.

---

## Project Structure

```text
wallpaper-studio/
├── index.html                        # Title, canonical URL, Open Graph (LinkedIn) & X metadata
├── .env.example                      # Safe template for optional Supabase Free configuration
├── .env.pages                        # Public GitHub Pages Supabase URL + publishable anon key (RLS-protected)
├── .github/workflows/deploy-pages.yml
├── public/
│   ├── favicon.svg                   # Minimal geometric monochrome frame mark
│   ├── og-preview.jpg                # 1200×630 social preview card (Signal Monolith)
│   ├── live-wallpapers/              # 5 seamless H.264 loops (desktop + phone MP4 + JPG posters)
│   └── wallpapers/                   # Masters, thumbnails, and verified device variants
├── scripts/
│   ├── build-catalog-manifest.mjs    # Verifies pixel dimensions & byte sizes into generatedManifest.json
│   ├── clean-public-dist.mjs         # Postbuild gate: strips review-pending & duplicate files from dist/
│   ├── import-batch3-artworks.mjs
│   └── import-collection-batch.mjs
├── supabase/schema.sql               # RLS-locked favorites table + self-serve delete_my_account()
├── docs/screenshots/                 # Verified desktop & mobile release screenshots
└── src/
    ├── App.tsx                       # Simplified 5-route shell & curated shortcuts
    ├── lib/supabase.ts               # Safe optional Supabase Free client
    ├── data/
    │   ├── generatedManifest.json    # Verified dimensions, formats, and sizes
    │   ├── wallpapers.ts             # Catalog metadata + runtime review-pending gate
    │   └── liveWallpapers.ts         # Live MP4 catalog metadata
    ├── hooks/                        # useAuth, useFavorites, useHashRoute, useKeyboardNav
    ├── utils/                        # assetUrl (base path), download, filterWallpapers
    ├── components/                   # Header, SearchAndFilters, MasonryGrid, WallpaperCard,
    │                                 # WallpaperModal, LiveWallpapers*, CreatePage, FavoritesPage, AccountPage
    └── styles/                       # tokens.css (WCAG AA+ monochrome), global.css
```

---

## Local Development

### Prerequisites
- **Node.js** `20+`
- **npm** `10+`

### Commands

```bash
# Clean install from package-lock.json
npm ci

# Start local dev server (http://localhost:5173)
npm run dev

# Optional: include review-pending items in local review only
VITE_INCLUDE_REVIEW_ARTWORK=true npm run dev

# Type-check with TypeScript
npm run typecheck

# Production build (automatically runs postbuild public-asset gate)
npm run build

# Exact GitHub Pages subpath build
npm run build -- --mode pages --base=/wallpaper-studio/

# Preview the subpath build locally
npm run preview -- --base=/wallpaper-studio/ --port 4173
```

### Optional Supabase Free Setup
Public browsing and local favorites work without any backend. To connect your own free Supabase project (`$0/mo`, no credit card), copy `.env.example` to `.env.local`, add your project's public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and apply `supabase/schema.sql`. Never commit `.env.local` or any `service_role` secret key.

---

## Deployment & Rollback (GitHub Pages)

Every push to `main` triggers [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml):

1. `npm ci`
2. `npm run typecheck`
3. `npm run build -- --mode pages --base=/wallpaper-studio/` (runs `scripts/clean-public-dist.mjs` via `postbuild`)
4. Deploy `dist/` to GitHub Pages → https://srivastavaashikhar58-hash.github.io/wallpaper-studio/

To roll back a release on `main`, revert the merge commit (`git revert -m 1 <merge-sha>`) and push to `main` — GitHub Actions automatically rebuilds and redeploys the previous state.
