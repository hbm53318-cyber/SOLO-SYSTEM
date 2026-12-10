-- XP is awarded server-side by a trigger, not trusted from the browser.
create or replace function public.award_quest_xp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reward integer;
  next_xp integer;
  next_rank text;
begin
  if auth.uid() is null or auth.uid() <> new.user_id then
    raise exception 'Not authorized';
  end if;
  select q.xp_reward into reward
  from public.player_quests q
  where q.id = new.quest_id and q.user_id = new.user_id and q.is_active = true;
  if reward is null then raise exception 'Quest not found or inactive'; end if;
  select coalesce(s.total_xp, 0) + reward into next_xp
  from public.player_stats s where s.user_id = new.user_id;
  if next_xp is null then next_xp := reward; end if;
  next_rank := case
    when next_xp >= 2500 then 'SS' when next_xp >= 1500 then 'S'
    when next_xp >= 1000 then 'A' when next_xp >= 600 then 'B'
    when next_xp >= 300 then 'C' when next_xp >= 100 then 'D' else 'E' end;
  new.xp_awarded := reward;
  insert into public.player_stats (user_id,total_xp,level,current_rank,completed_quests,active_days)
  values (new.user_id,reward,1 + floor(reward/100.0)::integer,next_rank,1,1)
  on conflict (user_id) do update set
    total_xp = next_xp,
    level = 1 + floor(next_xp/100.0)::integer,
    current_rank = next_rank,
    completed_quests = public.player_stats.completed_quests + 1,
    active_days = public.player_stats.active_days + case when exists (
      select 1 from public.quest_completions c
      where c.user_id = new.user_id and c.completed_on = new.completed_on
    ) then 0 else 1 end,
    updated_at = now();
  return new;
end;
$$;
revoke all on function public.award_quest_xp() from public, anon, authenticated;
drop trigger if exists award_quest_xp_before_insert on public.quest_completions;
create trigger award_quest_xp_before_insert before insert on public.quest_completions
for each row execute function public.award_quest_xp();