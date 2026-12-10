-- Initial SOLO SYSTEM player progression schema.
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player' check (char_length(display_name) between 1 and 40),
  training_place text not null default 'home' check (training_place in ('home','gym','both','not_sure')),
  experience_level text not null default 'beginner' check (experience_level in ('beginner','intermediate','advanced')),
  goals text[] not null default array['consistency']::text[],
  available_equipment text[] not null default '{}'::text[],
  weekly_activity_target integer not null default 3 check (weekly_activity_target between 1 and 7),
  anime_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.player_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  current_rank text not null default 'E' check (current_rank in ('E','D','C','B','A','S','SS')),
  completed_quests integer not null default 0 check (completed_quests >= 0),
  active_days integer not null default 0 check (active_days >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.player_quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '',
  category text not null default 'personal' check (category in ('study','movement','wellbeing','skill','personal')),
  difficulty text not null default 'easy' check (difficulty in ('easy','normal','challenge')),
  xp_reward integer not null default 10 check (xp_reward between 5 and 50),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id uuid not null references public.player_quests(id) on delete cascade,
  completed_on date not null default current_date,
  xp_awarded integer not null default 0 check (xp_awarded between 0 and 50),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (user_id, quest_id, completed_on)
);
create table if not exists public.player_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null check (activity_type in ('study','movement','reading','creative','rest','other')),
  duration_minutes integer not null default 0 check (duration_minutes between 0 and 240),
  reflection text not null default '' check (char_length(reflection) <= 500),
  mood_rating integer check (mood_rating between 1 and 5),
  logged_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists player_quests_user_active_idx on public.player_quests(user_id, is_active);
create index if not exists quest_completions_user_date_idx on public.quest_completions(user_id, completed_on desc);
create index if not exists player_activity_user_date_idx on public.player_activity_logs(user_id, logged_on desc);
alter table public.player_profiles enable row level security;
alter table public.player_stats enable row level security;
alter table public.player_quests enable row level security;
alter table public.quest_completions enable row level security;
alter table public.player_activity_logs enable row level security;
create policy "players read own profile" on public.player_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "players create own profile" on public.player_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "players update own profile" on public.player_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players read own stats" on public.player_stats for select to authenticated using ((select auth.uid()) = user_id);
create policy "players create own stats" on public.player_stats for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "players update own stats" on public.player_stats for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players manage own quests" on public.player_quests for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "players read own completions" on public.quest_completions for select to authenticated using ((select auth.uid()) = user_id);
create policy "players complete own quests" on public.quest_completions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "players manage own activity logs" on public.player_activity_logs for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.player_profiles to authenticated;
grant select, insert, update on public.player_stats to authenticated;
grant select, insert, update, delete on public.player_quests to authenticated;
grant select, insert on public.quest_completions to authenticated;
grant select, insert, update, delete on public.player_activity_logs to authenticated;