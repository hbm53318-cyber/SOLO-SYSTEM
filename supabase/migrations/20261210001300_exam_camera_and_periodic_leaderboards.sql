-- Extend unstarted exams with an exam-only camera movement task.
update public.monthly_exams e
set tasks = e.tasks || jsonb_build_array(jsonb_build_object(
  'id','camera-wall-check','type','camera','activity','wall_pushup','target',6,
  'title','افتح الكاميرا ونفّذ 6 ضغطات حائط ببطء وراحة.'
))
where e.is_active=true
  and not (e.tasks @> '[{"type":"camera"}]'::jsonb)
  and not exists (select 1 from public.exam_attempts a where a.exam_id=e.id);

-- Make the public, opt-in leaderboard period-aware.
alter table public.player_public_leaderboard
  add column if not exists weekly_xp integer not null default 0,
  add column if not exists monthly_xp integer not null default 0;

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
    user_id,display_name,total_xp,current_rank,weekly_xp,monthly_xp,updated_at
  ) values(uid,coalesce(player_name,'Player'),coalesce(xp,0),coalesce(rank_name,'E'),
           coalesce(week_points,0),coalesce(month_points,0),now())
  on conflict(user_id) do update set
    display_name=excluded.display_name,total_xp=excluded.total_xp,
    current_rank=excluded.current_rank,weekly_xp=excluded.weekly_xp,
    monthly_xp=excluded.monthly_xp,updated_at=now();
  return new;
end;
$$;
revoke all on function public.sync_public_leaderboard() from public,anon,authenticated;

drop trigger if exists leaderboard_on_quest_completion on public.quest_completions;
create trigger leaderboard_on_quest_completion after insert on public.quest_completions
for each row execute function public.sync_public_leaderboard();

drop trigger if exists leaderboard_on_exam_completion on public.exam_attempts;
create trigger leaderboard_on_exam_completion after update of status on public.exam_attempts
for each row when (new.status='completed' and old.status is distinct from new.status)
execute function public.sync_public_leaderboard();
