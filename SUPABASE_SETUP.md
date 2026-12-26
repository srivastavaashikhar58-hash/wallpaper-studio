# Supabase Free Setup Guide (Phase 4 — $0 Budget)

Wallpaper Studio uses **Supabase Free** (`$0/month`, no credit card required) strictly for optional user accounts and cloud-synced favorites. Public browsing, search, previews, downloads, and local favorites continue to work even without Supabase configured.

## 1. Create a Free Supabase Project
1. Sign up or log in at https://supabase.com/dashboard.
2. Click **New project**.
3. Choose the **Free** plan (`$0/mo` — do not add a payment method or start a trial).
4. Pick a project name (e.g. `wallpaper-studio`), a strong database password, and the nearest region.
5. Wait ~1–2 minutes for provisioning.

## 2. Create the Database Table & RLS Policies
1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Paste the full contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. Confirm it succeeds — this creates:
   - `public.favorites` (`user_id`, `wallpaper_id`, `created_at`)
   - Row-Level Security policies restricting every user strictly to their own rows
   - `public.delete_my_account()` for self-serve account deletion

## 3. Configure Auth URLs
1. Open **Authentication → URL Configuration**.
2. Set **Site URL** to your deployed site (when ready to release V2):
   - Local dev: `http://localhost:5173`
   - Future production GitHub Pages: `https://srivastavaashikhar58-hash.github.io/wallpaper-studio/`
3. Under **Redirect URLs**, add:
   - `http://localhost:5173/**`
   - `https://srivastavaashikhar58-hash.github.io/wallpaper-studio/**`
4. Keep **Email** provider enabled (default). No paid SMS or third-party auth add-ons needed.

## 4. Connect Locally (`.env.local`)
1. Go to **Project Settings → API** in Supabase.
2. Copy `.env.example` to `.env.local` (already gitignored!):
   ```bash
   cp .env.example .env.local
   ```
3. Paste ONLY the **public** values:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-PUBLIC-ANON-KEY
   ```
   > **Security:** NEVER place your `service_role` key in any frontend file or GitHub repository.
4. Restart `npm run dev` — the **Account** screen automatically activates real sign-up, sign-in, sign-out, cloud favorites sync, and account deletion!

## 5. Free-Tier Limits & Behavior
- `50,000` Monthly Active Users (MAUs)
- `500 MB` Postgres database
- `1 GB` file storage (not used in Phase 4 — favorites are tiny text IDs)
- Inactive free projects **auto-pause after 7 days** (resume anytime from the Supabase dashboard; zero charges).
- If Supabase is paused or hits a rate/quota limit, Wallpaper Studio displays an honest unavailable notice and pauses cloud writes without switching to paid billing.
