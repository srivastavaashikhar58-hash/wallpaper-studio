-- Wallpaper Studio V2 — Minimal Supabase Free Schema ($0/mo)
-- Run this once in Supabase Dashboard -> SQL Editor -> New query.
-- Stores ONLY essential user-owned favorite IDs (no unnecessary personal data).

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  wallpaper_id text not null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  constraint favorites_user_wallpaper_unique unique (user_id, wallpaper_id)
);

create index if not exists favorites_user_created_idx
  on public.favorites (user_id, created_at desc);

-- Strict Row-Level Security: each user can ONLY read/write/delete their own rows.
alter table public.favorites enable row level security;

drop policy if exists "Users can view their own favorites" on public.favorites;
create policy "Users can view their own favorites"
  on public.favorites
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own favorites" on public.favorites;
create policy "Users can insert their own favorites"
  on public.favorites
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own favorites" on public.favorites;
create policy "Users can delete their own favorites"
  on public.favorites
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Optional self-serve account deletion RPC (no server backend required).
-- Deletes the authenticated caller's auth.users row (cascading to public.favorites).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_uid uuid := auth.uid();
begin
  if current_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from auth.users where id = current_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
