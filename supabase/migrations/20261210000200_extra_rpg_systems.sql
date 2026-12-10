-- Extra RPG progression systems: long-term challenges, skill tracks, titles and cosmetic inventory.
create table if not exists public.player_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  category text not null default 'personal' check (category in ('study','movement','wellbeing','skill','personal')),
  status text not null default 'active' check (status in ('active','completed','paused')),
  xp_reward integer not null default 25 check (xp_reward between 5 and 100),
  target_date date,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.challenge_steps (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.player_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.player_skill_tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_code text not null check (track_code in ('study','movement','focus','creativity','discipline')),
  points integer not null default 0 check (points >= 0),
  updated_at timestamptz not null default now(),
  unique(user_id, track_code)
);
create table if not exists public.player_titles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title_code text not null,
  title_name text not null check (char_length(title_name) between 2 and 60),
  description text not null default '',
  unlocked_at timestamptz not null default now(),
  unique(user_id, title_code)
);
create table if not exists public.player_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_code text not null,
  item_name text not null check (char_length(item_name) between 2 and 60),
  item_type text not null default 'cosmetic' check (item_type in ('cosmetic','badge','theme')),
  is_equipped boolean not null default false,
  unlocked_at timestamptz not null default now(),
  unique(user_id, item_code)
);
create index if not exists player_challenges_user_status_idx on public.player_challenges(user_id,status);
create index if not exists challenge_steps_user_idx on public.challenge_steps(user_id,challenge_id);
create index if not exists player_titles_user_idx on public.player_titles(user_id,unlocked_at desc);
create index if not exists player_inventory_user_idx on public.player_inventory(user_id);
alter table public.player_challenges enable row level security;
alter table public.challenge_steps enable row level security;
alter table public.player_skill_tracks enable row level security;
alter table public.player_titles enable row level security;
alter table public.player_inventory enable row level security;
create policy "players manage own challenges" on public.player_challenges for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players manage own challenge steps" on public.challenge_steps for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players manage own skill tracks" on public.player_skill_tracks for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players manage own titles" on public.player_titles for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players manage own inventory" on public.player_inventory for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.player_challenges, public.challenge_steps, public.player_skill_tracks, public.player_titles, public.player_inventory to authenticated;