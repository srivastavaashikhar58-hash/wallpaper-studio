# Wallpaper Studio

A minimal, dark-mode wallpaper discovery web app combining a Pinterest-style balanced masonry feed with editorial typography, genuine device-specific aspect ratios, verified local downloads, and persistent browser favorites.

> **Live Demo:** _Add your deployed Vercel URL here once published._

![Wallpaper Studio preview](public/og-preview.jpg)

---

## Features

- **Balanced Responsive Masonry Feed** — Adapts seamlessly from small phones (`360px`, 2 cols) through tablets (`768px`, 3 cols), laptops (`1024px`, 4 cols), desktops (`1440px`, 5 cols), and ultrawide displays (`1920px+`, 6–7 cols) with reserved aspect ratios to prevent layout shifts.
- **Editorial Dark Design** — Deep obsidian surface tokens paired with `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono` tabular specs.
- **Search & Category Filtering** — Filter across **Nature**, **Space**, **Architecture**, **Abstract**, **Minimal**, and **Digital Art**. Search matches titles, moods, descriptions, tags, *actually supported* aspect ratios (`21:9`, `16:9`, `9:19.5`, `9:16`, `3:4`, `4:3`), and resolutions (e.g., `4k`, `3840`).
- **Cross-Device Preview Modal** — Switch between real image variants for **Phone Tall (`9:19.5`)**, **Phone (`9:16`)**, **Tablet Portrait (`3:4`)**, **Tablet Landscape (`4:3`)**, **Desktop (`16:9`, up to true 4K `3840×2160`)**, and **Ultrawide (`21:9`, up to `3440×1440`)**. Formats lacking a suitable native or high-quality asset are clearly disabled and marked **`N/A`**.
- **Verified Downloads** — Downloads fetch the exact selected image file, validate MIME type and non-empty blob, save with `<title>-<ratio>-<width>x<height>.jpg`, and show clear inline errors if anything fails. No fake upscaling or placeholder links.
- **Local Favorites** — Save and remove favorites with `localStorage` persistence across refreshes and open tabs, complete with a dedicated `#/favorites` page and clear-all action.
- **Accessible & Keyboard-Friendly** — Skip link, visible focus rings, ARIA roles/labels, `/` or `Cmd/Ctrl+K` to focus search, `ArrowLeft`/`ArrowRight` to browse artworks in preview, `Escape` to close, focus trapping, and `prefers-reduced-motion` support.
- **Optimized Image Loading** — Gallery cards load lightweight `≤640px` thumbnails (`1.0 MB` total across all 18 artworks), lazy-load below the fold, and fetch full-resolution variant files only on demand inside the preview modal.

---

## Tech Stack

- **React 19** + **TypeScript 5.8**
- **Vite 6** (build tool & dev server)
- **Lucide React** (minimal monochrome iconography)
- **CSS Custom Properties** (obsidian design tokens, responsive layout, zero heavy CSS runtime)
- **Node.js + macOS `sips`** asset scripts for deterministic shader rendering, focal-point cropping, thumbnailing, and verified manifest generation

---

## Project Structure

```text
wallpaper-studio/
├── index.html                        # Title, meta description, Open Graph & Twitter tags
├── vercel.json                       # Vite preset, cache headers & SPA rewrite config
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── favicon.svg                   # Custom geometric masonry favicon
│   ├── og-preview.jpg                # 1200×630 social preview image
│   └── wallpapers/
│       ├── *.jpg                     # Source master artworks (18 total, ~9 MB)
│       ├── thumbs/                   # Lightweight masonry thumbnails (1.0 MB total)
│       └── variants/<id>/            # Verified device-specific files (32 MB total)
├── scripts/
│   ├── generate-shader-variants.mjs  # Renders native multi-ratio 4K procedural artworks
│   ├── generate-photo-variants.mjs   # Creates focal-point crops & thumbnails (no upscaling)
│   └── build-catalog-manifest.mjs    # Verifies actual dimensions & writes manifest JSON
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/wallpaper.ts            # Device formats, variant & catalog interfaces
    ├── data/
    │   ├── generatedManifest.json    # Verified widths, heights, byte sizes & paths
    │   └── wallpapers.ts             # Editorial metadata hydrated with manifest data
    ├── hooks/
    │   ├── useFavorites.ts           # localStorage persistence + multi-tab sync
    │   ├── useHashRoute.ts           # Discover / Favorites hash routing
    │   └── useKeyboardNav.ts         # Global search shortcut (/ and Cmd/Ctrl+K)
    ├── utils/
    │   ├── download.ts               # Validated fetch-and-download helper
    │   └── filterWallpapers.ts       # Search + category + format-aware filtering
    ├── components/
    │   ├── Header.tsx
    │   ├── SearchAndFilters.tsx
    │   ├── MasonryGrid.tsx
    │   ├── WallpaperCard.tsx
    │   ├── WallpaperModal.tsx
    │   ├── FavoritesPage.tsx
    │   ├── EmptyState.tsx
    │   └── Toast.tsx
    └── styles/
        ├── tokens.css
        └── global.css
```

---

## Local Development

### Prerequisites
- **Node.js** `20+` (developed on `v24`)
- **npm** `10+`

### Commands

```bash
# Install dependencies cleanly from package-lock.json
npm ci

# Start local dev server (http://localhost:5173)
npm run dev

# Type-check with TypeScript
npm run typecheck

# Build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

### Regenerating the Verified Asset Manifest

```bash
# Rebuild src/data/generatedManifest.json from actual files in public/wallpapers/
node scripts/build-catalog-manifest.mjs
```

---

## Artwork Sources, Variant Coverage & Usage Rights

The catalog contains **18 curated artworks** split into two asset pipelines:

1. **6 Procedural Shader Artworks** (*original deterministic JavaScript renders created for Wallpaper Studio*):
   - `Signal Monolith`, `First Light Sea`, `Contour Study 04`, `Layered Arches`, `Dusk Pavilion`, `Equinox Disc`
   - **Coverage:** Complete across all 6 device formats — including native **4K (`3840×2160`)** desktop and **UWQHD (`3440×1440`)** ultrawide files.
2. **12 AI-Generated Fine-Art Photographs** (*generated during project development*):
   - Focal-point-cropped strictly **without upscaling** for formats that preserve composition.
   - Formats that would severely crop or drop below usable resolution are intentionally marked **`N/A`** in the UI rather than stretched or falsely labeled as 4K.

| Artwork Group | Available Formats | Pending Native Variants |
| --- | --- | --- |
| 6 procedural artworks | `9:19.5`, `9:16`, `3:4`, `4:3`, `16:9` (**4K**), `21:9` | None — complete |
| Portrait 2:3 (`Concrete Solstice`, `Boreal Drift`) | `9:19.5`, `9:16`, `3:4` | `4:3`, `16:9` (4K), `21:9` |
| Portrait 3:4 (`Still Fjord`, `Skyward Canyon`, `Dust of Orion`) | `9:19.5`, `9:16`, `3:4` | `4:3`, `16:9` (4K), `21:9` |
| Portrait 3:4 (`Nocturne Drape`) | `9:16`, `3:4` | `9:19.5`, `4:3`, `16:9` (4K), `21:9` |
| Square 1:1 (`Terminator Line`) | `9:16`, `3:4`, `4:3` | `9:19.5`, `16:9` (4K), `21:9` |
| Square 1:1 (`Refracted Ribbon`, `Frosted Arc`) | `3:4`, `4:3` | `9:19.5`, `9:16`, `16:9` (4K), `21:9` |
| Landscape 16:9 (`Amber Ridge`, `Orbital Corona`, `Basalt & Gold`) | `4:3`, `16:9` (`1344×756` source) | `9:19.5`, `9:16`, `3:4`, `21:9`, native 4K `16:9` |

### Usage Notes
- All artworks in this repository are included for personal desktop/mobile wallpaper use and portfolio demonstration of Wallpaper Studio.

---

## Asset Size & Storage Strategy

| Directory | Size | Role |
| --- | ---: | --- |
| `public/wallpapers/thumbs/` | `1.0 MB` | Initial gallery load (lazy-loaded below the fold) |
| `public/wallpapers/variants/` | `32 MB` | On-demand preview & downloads (84 verified files) |
| `public/wallpapers/*.jpg` | `~9 MB` | Source masters kept for reproducible variant scripts |
| **Total** | **`~42 MB`** | Well within GitHub's repository limits |

**Recommendation:** At ~42 MB total, committing all assets directly to GitHub and serving them via Vercel's global CDN is fast, zero-config, and reliable. If the catalog grows beyond ~250–500 MB (or expands to 100+ 4K artworks), consider moving `public/wallpapers/variants/` to object storage such as **Cloudflare R2**, **Vercel Blob**, or **Amazon S3 + CloudFront** while keeping lightweight thumbnails bundled or CDN-cached.

---

## Deploying to GitHub & Vercel

### 1. Create a GitHub Repository & Push
```bash
# Inside wallpaper-studio/
git init
git branch -M main
git add .
git commit -m "Initial release: Wallpaper Studio"

# Replace <YOUR-USERNAME> with your GitHub handle after creating the repo
git remote add origin https://github.com/<YOUR-USERNAME>/wallpaper-studio.git
git push -u origin main
```

### 2. Import & Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `wallpaper-studio` GitHub repository.
2. Vercel detects `vercel.json` automatically:
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Click **Deploy**.
4. Once deployed, update the **Live Demo** line at the top of this README with your real Vercel URL (and optionally set absolute `og:image` / `twitter:image` URLs in `index.html`).

---

## Capturing Portfolio Screenshots

To capture crisp screenshots locally after starting `npm run dev`:
1. **Desktop Gallery (`1440×900`)** — Full Discover masonry view with category filters visible.
2. **Preview Modal (`1440×900`)** — Open *Signal Monolith* and toggle to `Ultrawide 21:9` or `Desktop 16:9 (4K UHD)`.
3. **Favorites Page (`1440×900`)** — Save 3–4 artworks and open `#/favorites`.
4. **Mobile View (`390×844` & `360×780`)** — Show the 2-column masonry feed and the sticky-topbar preview modal.

---

## Current Scope

Authentication, payments, user uploads, social feeds, and a backend publishing dashboard are intentionally outside this v1 release. The catalog schema (`src/types/wallpaper.ts` + `src/data/wallpapers.ts`) is structured so a future API/CMS can drop straight in.
