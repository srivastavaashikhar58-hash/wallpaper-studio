# Wallpaper Studio V2 — Strict $0 Budget Plan & Free-Tier Limits

This document locks in the V2 architecture under a **strict $0 budget**: no paid subscriptions, no credit purchases, no paid trials, no automatic billing, and no paid AI generation APIs.

> **Production Safety:** V2 development lives on branch `v2`. The live V1 website on `main` (`https://srivastavaashikhar58-hash.github.io/wallpaper-studio/`) stays live and unchanged until V2 is reviewed and approved.

---

## 1. Approved Architecture ($0/month)

| Layer | Service | Tier | Why |
| --- | --- | --- | --- |
| **Frontend Hosting** | **GitHub Pages** (primary) | Free | Zero commercial-use restriction headaches, automatic CI/CD via GitHub Actions on `main`, HTTPS enforced. |
| **Optional Mirror** | **Vercel Hobby** *(optional)* | Free *(non-commercial only)* | Use **only** if Wallpaper Studio stays strictly personal/non-commercial. Otherwise stay on GitHub Pages. |
| **Auth + Database** | **Supabase** | Free | Email/password auth, Postgres database for cloud favorites & metadata, Row-Level Security (RLS), zero credit card required. |
| **Large Media (optional future)** | **Supabase Storage** Free / **Cloudflare R2** Free | Free | Only needed once total wallpaper assets exceed comfortable GitHub Pages repo size (~250 MB+). |
| **Custom AI Generation** | **Disabled until verified free hard-capped provider exists** | $0 | No paid APIs, no auto-billing, no fake generated results. |

---

## 2. Exact Free-Tier Limits (Current Published Quotas)

Always re-check provider pricing pages before enabling any account, as free-tier quotas can change:

- **GitHub Pages (Free):**
  - Published site soft limit: `1 GB`
  - Soft bandwidth limit: `100 GB / month`
  - Builds/hour soft limit: `10`
  - Static files only (no server-side API routes or secrets)
- **Supabase Free ($0/mo, no credit card):**
  - `50,000` Monthly Active Users (MAUs)
  - `500 MB` Postgres database
  - `1 GB` File Storage
  - `5 GB` cached / `5 GB` uncached egress (check current dashboard quota)
  - **Pause policy:** Inactive free projects auto-pause after `7 days` (can be manually resumed from the Supabase dashboard).
  - **Limit behavior:** When a quota is approached or reached, the app MUST surface a clear unavailable message and stop write requests — **never** upgrade or enable billing automatically.
- **Vercel Hobby ($0/mo, personal non-commercial use only):**
  - `100 GB` Fast Data Transfer / month
  - `1M` Function invocations / month
  - **Restriction:** Non-commercial personal projects only. Do not use Vercel Hobby for monetized/commercial launches.
- **Cloudflare R2 Free (only if needed later):**
  - `10 GB` storage / month, `0` egress fees
  - Note: Cloudflare typically requires a payment method on file for R2 activation — **skipped under strict no-billing rules** unless you explicitly opt in later.

---

## 3. Access Model (Public Browsing Preserved)

- **Public (no sign-in required):** Browse `Discover`, `Wallpapers`, `AI Wallpapers`, `Live Wallpapers`, search, filter, preview all device variants, download wallpapers, and save **local** favorites (`localStorage`).
- **Signed-in users (Phase 4 via Supabase Free):** Sync favorites across devices, view generation history (if a free generator is ever connected), manage profile, and delete their own account & data.
- **Owner dashboard (Phase 6 via Supabase Free + RLS):** Admin-only route for real collected counts only (registered users, published artworks, real download events if logged, artwork CRUD). No unnecessary personal data or fabricated metrics.

---

## 4. Features Blocked Under Strict $0 Policy

| Feature | Status | Reason |
| --- | --- | --- |
| Custom AI Wallpaper Generation (`Create`) | **Blocked / Honest Unavailable State** | No reliable, zero-cost, hard-capped production image-generation API currently exists without card/billing risk. Paid APIs (OpenAI Images, paid Imagen, fal.ai, Replicate) are excluded by the $0 policy. |
| Large 4K AI Regeneration of existing 12 photos | **Deferred** | External image-gen quota exhausted earlier (`HTTP 429`); existing quality crops stay live and missing ratios remain honestly marked `N/A`. |
| Paid CDN / Video Transcoding | **Blocked** | Future Phase 3 live wallpapers will use compact, manually optimized looping MP4/WebM assets only (no paid video hosting). |
| Account Auth & Cloud Sync | **Ready for Phase 4** | Requires you to create a free Supabase project (no credit card) and provide its **public** Project URL + anon key (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). |

---

## 5. Phased Roadmap

- **Phase 1 (Done on `v2`):** Pure black-and-white visual redesign, 7-item responsive nav, monochrome modal with related wallpapers, honest route shells.
- **Phase 2 (Current on `v2`):** Expanded catalog to **25 artworks** across **13 populated categories** by adding **7 new original procedural 4K artworks** (`3D Art`, `Landscapes`, `Cyberpunk`, `Dark`, `Gradient`, `Texture`, `Anime-inspired original art`) — 100% $0 cost, all 6 device ratios native up to `3840×2160`.
- **Phase 3:** Add compact, muted, reduced-motion-safe procedural looping video live wallpapers (generated locally via Python/FFmpeg or Canvas if available — $0 cost) with play/pause controls & OS compatibility notices.
- **Phase 4:** Connect **Supabase Free** for real sign-in, sign-up, sign-out, profile, cloud-synced favorites, and self-serve account deletion.
- **Phase 5:** Keep `Create` in honest unavailable state unless you explicitly approve a verified free hard-capped generator.
- **Phase 6:** Owner dashboard backed by real Supabase tables & RLS (zero fake analytics).
- **Phase 7:** Final review & merge `v2` → `main` (auto-deploys to GitHub Pages).
