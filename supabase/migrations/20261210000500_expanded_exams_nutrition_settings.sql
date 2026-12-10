-- Expanded SOLO SYSTEM: timed monthly exams, player difficulty, and nutrition logs.
create table if not exists public.player_system_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  difficulty text not null default 'normal' check (difficulty in ('easy','normal','hard','hell')),
  leaderboard_opt_in boolean not null default false,
  pantry_items text[] not null default '{}'::text[],
  updated_at timestamptz not null default now()
);
create table if not exists public.monthly_exams (
  id uuid primary key default gen_random_uuid(),
  exam_month date not null,
  exam_type text not null check (exam_type in ('global','personal')),
  title text not null, description text not null default '',
  starts_at timestamptz not null, closes_at timestamptz not null,
  xp_reward integer not null default 100 check (xp_reward between 10 and 200),
  tasks jsonb not null default '[]'::jsonb, is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (closes_at > starts_at and closes_at <= starts_at + interval '5 days'),
  unique(exam_month, exam_type, title)
);
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.monthly_exams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(), completed_at timestamptz,
  tasks_done integer not null default 0 check (tasks_done >= 0),
  total_tasks integer not null check (total_tasks > 0),
  status text not null default 'in_progress' check (status in ('in_progress','completed','expired')),
  xp_awarded integer not null default 0 check (xp_awarded between 0 and 200),
  unique(exam_id,user_id)
);
create table if not exists public.player_nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_date date not null default current_date,
  meal_type text not null check (meal_type in ('breakfast','lunch','dinner','snack','water')),
  foods text[] not null default '{}'::text[],
  note text not null default '' check (char_length(note) <= 500),
  water_cups integer check (water_cups between 0 and 20),
  created_at timestamptz not null default now()
);
create index if not exists monthly_exams_month_idx on public.monthly_exams(exam_month desc,is_active);
create index if not exists exam_attempts_user_idx on public.exam_attempts(user_id,started_at desc);
create index if not exists nutrition_user_date_idx on public.player_nutrition_logs(user_id,meal_date desc);
alter table public.player_system_settings enable row level security;
alter table public.monthly_exams enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.player_nutrition_logs enable row level security;
create policy "players manage own system settings" on public.player_system_settings for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "authenticated players read active exams" on public.monthly_exams for select to authenticated using (is_active=true);
create policy "players read own exam attempts" on public.exam_attempts for select to authenticated using ((select auth.uid())=user_id);
create policy "players start own exam attempts" on public.exam_attempts for insert to authenticated with check ((select auth.uid())=user_id and status='in_progress' and tasks_done=0 and xp_awarded=0);
create policy "players update own exam attempts" on public.exam_attempts for update to authenticated using ((select auth.uid())=user_id and status='in_progress') with check ((select auth.uid())=user_id and xp_awarded=0);
create policy "players manage own nutrition logs" on public.player_nutrition_logs for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant select,insert,update on public.player_system_settings to authenticated;
grant select on public.monthly_exams to authenticated;
grant select,insert,update on public.exam_attempts to authenticated;
grant select,insert,update,delete on public.player_nutrition_logs to authenticated;