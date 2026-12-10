insert into public.monthly_exams(exam_month,exam_type,title,description,starts_at,closes_at,xp_reward,tasks)
select m::date,'global','اختبار النظام الشهري','اختبار موحد للتخطيط والتركيز والتعلم. لديك خمسة أيام من فتح الاختبار.',m,m+interval '5 days',100,
'[{"id":"plan","title":"اكتب خطة قصيرة لهدف واحد للأسبوع القادم."},{"id":"learn","title":"راجع موضوعًا دراسيًا ثم اكتب 3 نقاط تعلمتها."},{"id":"focus","title":"أنجز جلسة تركيز قصيرة وخذ استراحة مناسبة."},{"id":"reflect","title":"اكتب ما نجح معك وما تريد تحسينه."}]'::jsonb
from generate_series(date_trunc('month',now())+interval '1 month',date_trunc('month',now())+interval '12 months',interval '1 month') as m
on conflict(exam_month,exam_type,title) do nothing;
create table if not exists public.player_public_leaderboard(user_id uuid primary key references auth.users(id) on delete cascade,display_name text not null,total_xp integer not null default 0,current_rank text not null default 'E',updated_at timestamptz not null default now());
alter table public.player_public_leaderboard enable row level security;
drop policy if exists "public can read opted in leaderboard" on public.player_public_leaderboard;
create policy "public can read opted in leaderboard" on public.player_public_leaderboard for select to anon,authenticated using (true);
revoke all on public.player_public_leaderboard from anon,authenticated;
grant select on public.player_public_leaderboard to anon,authenticated;
create or replace function public.sync_public_leaderboard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid; opted boolean; player_name text; xp integer; rank_name text;
begin
 uid:=new.user_id;
 select coalesce(s.leaderboard_opt_in,false) into opted from public.player_system_settings s where s.user_id=uid;
 if coalesce(opted,false)=false then delete from public.player_public_leaderboard where user_id=uid; return new; end if;
 select coalesce(p.display_name,'Player') into player_name from public.player_profiles p where p.user_id=uid;
 select coalesce(ps.total_xp,0),coalesce(ps.current_rank,'E') into xp,rank_name from public.player_stats ps where ps.user_id=uid;
 insert into public.player_public_leaderboard(user_id,display_name,total_xp,current_rank,updated_at) values(uid,coalesce(player_name,'Player'),coalesce(xp,0),coalesce(rank_name,'E'),now())
 on conflict(user_id) do update set display_name=excluded.display_name,total_xp=excluded.total_xp,current_rank=excluded.current_rank,updated_at=now();
 return new;
end; $$;
revoke all on function public.sync_public_leaderboard() from public,anon,authenticated;
drop trigger if exists leaderboard_on_settings on public.player_system_settings;
create trigger leaderboard_on_settings after insert or update of leaderboard_opt_in on public.player_system_settings for each row execute function public.sync_public_leaderboard();
drop trigger if exists leaderboard_on_stats on public.player_stats;
create trigger leaderboard_on_stats after insert or update of total_xp,current_rank on public.player_stats for each row execute function public.sync_public_leaderboard();
drop trigger if exists leaderboard_on_profile on public.player_profiles;
create trigger leaderboard_on_profile after update of display_name on public.player_profiles for each row execute function public.sync_public_leaderboard();