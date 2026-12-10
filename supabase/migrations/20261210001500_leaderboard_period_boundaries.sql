alter table public.player_public_leaderboard
  add column if not exists weekly_period date not null default date_trunc('week',now())::date,
  add column if not exists monthly_period date not null default date_trunc('month',now())::date;

update public.player_public_leaderboard
set weekly_xp=0,monthly_xp=0,
    weekly_period=date_trunc('week',now())::date,
    monthly_period=date_trunc('month',now())::date;

create index if not exists public_leaderboard_week_idx
  on public.player_public_leaderboard(weekly_period,weekly_xp desc);
create index if not exists public_leaderboard_month_idx
  on public.player_public_leaderboard(monthly_period,monthly_xp desc);

create or replace function public.sync_public_leaderboard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid; opted boolean; player_name text; xp integer; rank_name text;
        week_points integer; month_points integer;
begin
  uid:=new.user_id;
  select coalesce(s.leaderboard_opt_in,false) into opted
  from public.player_system_settings s where s.user_id=uid;
  if coalesce(opted,false)=false then
    delete from public.player_public_leaderboard where user_id=uid;
    return new;
  end if;
  select coalesce(p.display_name,'Player') into player_name
  from public.player_profiles p where p.user_id=uid;
  select coalesce(ps.total_xp,0),coalesce(ps.current_rank,'E')
  into xp,rank_name from public.player_stats ps where ps.user_id=uid;
  select coalesce(sum(points),0)::integer into week_points from (
    select c.xp_awarded points from public.quest_completions c
      where c.user_id=uid and c.created_at>=date_trunc('week',now())
    union all
    select a.xp_awarded points from public.exam_attempts a
      where a.user_id=uid and a.completed_at>=date_trunc('week',now())
  ) recent_week;
  select coalesce(sum(points),0)::integer into month_points from (
    select c.xp_awarded points from public.quest_completions c
      where c.user_id=uid and c.created_at>=date_trunc('month',now())
    union all
    select a.xp_awarded points from public.exam_attempts a
      where a.user_id=uid and a.completed_at>=date_trunc('month',now())
  ) recent_month;
  insert into public.player_public_leaderboard(
    user_id,display_name,total_xp,current_rank,weekly_xp,monthly_xp,
    weekly_period,monthly_period,updated_at
  ) values(
    uid,coalesce(player_name,'Player'),coalesce(xp,0),coalesce(rank_name,'E'),
    coalesce(week_points,0),coalesce(month_points,0),
    date_trunc('week',now())::date,date_trunc('month',now())::date,now()
  )
  on conflict(user_id) do update set
    display_name=excluded.display_name,total_xp=excluded.total_xp,
    current_rank=excluded.current_rank,weekly_xp=excluded.weekly_xp,
    monthly_xp=excluded.monthly_xp,weekly_period=excluded.weekly_period,
    monthly_period=excluded.monthly_period,updated_at=now();
  return new;
end;
$$;
revoke all on function public.sync_public_leaderboard() from public,anon,authenticated;