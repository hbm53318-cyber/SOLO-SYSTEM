drop policy if exists "players update own exam attempts" on public.exam_attempts;
create policy "players update own exam attempts" on public.exam_attempts for update to authenticated using ((select auth.uid())=user_id and status='in_progress') with check ((select auth.uid())=user_id);
create or replace function public.finish_monthly_exam()
returns trigger language plpgsql security definer set search_path = '' as $$
declare exam_row public.monthly_exams%rowtype; next_xp integer; next_rank text;
begin
  if auth.uid() is null or auth.uid() <> new.user_id then raise exception 'Not authorized'; end if;
  if old.status <> 'in_progress' then raise exception 'Exam attempt is locked'; end if;
  if new.status = 'in_progress' then new.xp_awarded:=0; new.completed_at:=null; return new; end if;
  if new.status <> 'completed' then raise exception 'Invalid exam status'; end if;
  select * into exam_row from public.monthly_exams where id=new.exam_id and is_active=true;
  if not found or now() < exam_row.starts_at or now() > exam_row.closes_at or now() > new.started_at + interval '5 days' then raise exception 'Exam window has closed'; end if;
  if new.tasks_done < new.total_tasks then raise exception 'Complete all exam tasks first'; end if;
  new.completed_at:=now(); new.xp_awarded:=exam_row.xp_reward;
  select coalesce(total_xp,0)+new.xp_awarded into next_xp from public.player_stats where user_id=new.user_id;
  if next_xp is null then next_xp:=new.xp_awarded; end if;
  next_rank:=case when next_xp>=2500 then 'SS' when next_xp>=1500 then 'S' when next_xp>=1000 then 'A' when next_xp>=600 then 'B' when next_xp>=300 then 'C' when next_xp>=100 then 'D' else 'E' end;
  insert into public.player_stats(user_id,total_xp,level,current_rank,completed_quests,active_days) values(new.user_id,new.xp_awarded,1+floor(new.xp_awarded/100.0)::integer,next_rank,0,0)
  on conflict(user_id) do update set total_xp=next_xp,level=1+floor(next_xp/100.0)::integer,current_rank=next_rank,updated_at=now();
  return new;
end; $$;