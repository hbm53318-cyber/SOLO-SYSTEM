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
  quest_category text;
  skill_code text;
  quest_count integer;
begin
  if auth.uid() is null or auth.uid() <> new.user_id then raise exception 'Not authorized'; end if;
  select q.xp_reward, q.category into reward, quest_category
  from public.player_quests q where q.id = new.quest_id and q.user_id = new.user_id and q.is_active = true;
  if reward is null then raise exception 'Quest not found or inactive'; end if;
  select coalesce(s.total_xp,0) + reward into next_xp from public.player_stats s where s.user_id = new.user_id;
  if next_xp is null then next_xp := reward; end if;
  next_rank := case when next_xp >= 2500 then 'SS' when next_xp >= 1500 then 'S' when next_xp >= 1000 then 'A' when next_xp >= 600 then 'B' when next_xp >= 300 then 'C' when next_xp >= 100 then 'D' else 'E' end;
  skill_code := case when quest_category='study' then 'study' when quest_category='movement' then 'movement' when quest_category='skill' then 'focus' when quest_category='wellbeing' then 'discipline' else 'creativity' end;
  new.xp_awarded := reward;
  insert into public.player_stats(user_id,total_xp,level,current_rank,completed_quests,active_days)
  values(new.user_id,reward,1+floor(reward/100.0)::integer,next_rank,1,1)
  on conflict(user_id) do update set total_xp=next_xp,level=1+floor(next_xp/100.0)::integer,current_rank=next_rank,completed_quests=public.player_stats.completed_quests+1,active_days=public.player_stats.active_days+case when exists(select 1 from public.quest_completions c where c.user_id=new.user_id and c.completed_on=new.completed_on) then 0 else 1 end,updated_at=now();
  insert into public.player_skill_tracks(user_id,track_code,points) values(new.user_id,skill_code,reward)
  on conflict(user_id,track_code) do update set points=public.player_skill_tracks.points+excluded.points,updated_at=now();
  select completed_quests into quest_count from public.player_stats where user_id=new.user_id;
  if quest_count >= 1 then insert into public.player_titles(user_id,title_code,title_name,description) values(new.user_id,'first_step','بداية الرحلة','أكملت أول مهمة في نظامك.') on conflict(user_id,title_code) do nothing; end if;
  if quest_count >= 10 then insert into public.player_titles(user_id,title_code,title_name,description) values(new.user_id,'steady_player','صاحب الاستمرارية','أكملت 10 مهام.') on conflict(user_id,title_code) do nothing; end if;
  if quest_count >= 25 then insert into public.player_titles(user_id,title_code,title_name,description) values(new.user_id,'quest_master','خبير المهام','أكملت 25 مهمة.') on conflict(user_id,title_code) do nothing; end if;
  if next_xp >= 100 then insert into public.player_inventory(user_id,item_code,item_name,item_type) values(new.user_id,'blue_aura','هالة البداية','theme') on conflict(user_id,item_code) do nothing; end if;
  if next_xp >= 500 then insert into public.player_inventory(user_id,item_code,item_name,item_type) values(new.user_id,'veteran_badge','شارة المثابرة','badge') on conflict(user_id,item_code) do nothing; end if;
  return new;
end;
$$;
revoke all on function public.award_quest_xp() from public, anon, authenticated;