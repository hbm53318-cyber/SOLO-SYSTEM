create or replace function public.get_or_create_personal_exam()
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid; month_start date; goals text[]; difficulty text; exam_id uuid; task_list jsonb; skill_focus text;
begin
 uid:=auth.uid(); if uid is null then raise exception 'Authentication required'; end if;
 month_start:=date_trunc('month',now())::date;
 select p.goals into goals from public.player_profiles p where p.user_id=uid;
 if goals is null then goals:=array['consistency']::text[]; end if;
 select coalesce(s.difficulty,'normal') into difficulty from public.player_system_settings s where s.user_id=uid;
 difficulty:=coalesce(difficulty,'normal');
 select case st.track_code when 'study' then 'المعرفة' when 'movement' then 'النشاط'
   when 'focus' then 'التركيز' when 'creativity' then 'الإبداع' else 'الانضباط' end
 into skill_focus from public.player_skill_tracks st where st.user_id=uid
 order by st.points asc,st.track_code asc limit 1;
 skill_focus:=coalesce(skill_focus,'الانضباط');
 task_list:=jsonb_build_array(
  jsonb_build_object('id','personal-plan','title','اكتب خطة تناسب هدفك الأساسي لهذا الشهر.'),
  jsonb_build_object('id','personal-goal','title',case
   when 'study'=any(goals) then 'راجع درسًا واكتب أهم ثلاث أفكار فهمتها.'
   when 'skill'=any(goals) then 'تعلّم خطوة جديدة في مهارة اخترتها.'
   when 'movement'=any(goals) then 'خطط لنشاط يومي معتدل مع وقت راحة مناسب.'
   else 'أنجز خطوة واضحة مرتبطة بأحد أهدافك.' end),
  jsonb_build_object('id','personal-focus','title',case difficulty
   when 'easy' then 'أنجز جلسة تركيز قصيرة على مهمة واحدة.'
   when 'hard' then 'أنجز جلستين قصيرتين وبينهما راحة، وسجّل ما تعلمته.'
   when 'hell' then 'قسّم هدفًا كبيرًا إلى ثلاث مراحل وحدد معيار إنجاز لكل مرحلة.'
   else 'أنجز جلسة تركيز محددة، ثم اكتب نتيجة واحدة.' end),
  jsonb_build_object('id','personal-skill','title','راجع مسار '||skill_focus||' وحدد خطوة عملية صغيرة لتطويره.'),
  jsonb_build_object('id','camera-wall-check','type','camera','activity','wall_pushup','target',6,
   'title','افتح الكاميرا ونفّذ 6 ضغطات حائط ببطء وراحة.')
 );
 insert into public.monthly_exams(exam_month,exam_type,owner_user_id,title,description,starts_at,closes_at,xp_reward,tasks)
 values(month_start,'personal',uid,'اختبارك الشخصي',
 'اختبار مبني على أهدافك ومسار المهارة الأقل تقدمًا. لديك خمسة أيام من فتحه.',
 now(),now()+interval '5 days',100,task_list)
 on conflict do nothing;
 select id into exam_id from public.monthly_exams
 where exam_month=month_start and exam_type='personal' and owner_user_id=uid;
 return exam_id;
end;
$$;
revoke all on function public.get_or_create_personal_exam() from public,anon;
grant execute on function public.get_or_create_personal_exam() to authenticated;

drop policy if exists "players create own personal exams" on public.monthly_exams;
create policy "players create own personal exams" on public.monthly_exams for insert to authenticated
with check (
 exam_type='personal' and owner_user_id=(select auth.uid())
 and exam_month=date_trunc('month',now())::date and is_active=true and xp_reward=100
 and jsonb_array_length(tasks)=5 and tasks @> '[{"type":"camera","target":6}]'::jsonb
 and closes_at<=starts_at+interval '5 days'
 and starts_at<=now()+interval '1 minute' and starts_at>=now()-interval '1 minute'
);
grant insert on public.monthly_exams to authenticated;

update public.monthly_exams e
set tasks=jsonb_build_array(
 jsonb_build_object('id','personal-plan','title','اكتب خطة تناسب هدفك الأساسي لهذا الشهر.'),
 jsonb_build_object('id','personal-goal','title',case
  when 'study'=any(p.goals) then 'راجع درسًا واكتب أهم ثلاث أفكار فهمتها.'
  when 'skill'=any(p.goals) then 'تعلّم خطوة جديدة في مهارة اخترتها.'
  when 'movement'=any(p.goals) then 'خطط لنشاط يومي معتدل مع وقت راحة مناسب.'
  else 'أنجز خطوة واضحة مرتبطة بأحد أهدافك.' end),
 jsonb_build_object('id','personal-focus','title',case coalesce(s.difficulty,'normal')
  when 'easy' then 'أنجز جلسة تركيز قصيرة على مهمة واحدة.'
  when 'hard' then 'أنجز جلستين قصيرتين وبينهما راحة، وسجّل ما تعلمته.'
  when 'hell' then 'قسّم هدفًا كبيرًا إلى ثلاث مراحل وحدد معيار إنجاز لكل مرحلة.'
  else 'أنجز جلسة تركيز محددة، ثم اكتب نتيجة واحدة.' end),
 jsonb_build_object('id','personal-skill','title','راجع مسار '||
  coalesce((select case st.track_code when 'study' then 'المعرفة' when 'movement' then 'النشاط'
    when 'focus' then 'التركيز' when 'creativity' then 'الإبداع' else 'الانضباط' end
    from public.player_skill_tracks st where st.user_id=p.user_id
    order by st.points asc,st.track_code asc limit 1),'الانضباط')||
  ' وحدد خطوة عملية صغيرة لتطويره.'),
 jsonb_build_object('id','camera-wall-check','type','camera','activity','wall_pushup','target',6,
  'title','افتح الكاميرا ونفّذ 6 ضغطات حائط ببطء وراحة.')
)
from public.player_profiles p
left join public.player_system_settings s on s.user_id=p.user_id
where e.exam_type='personal' and e.owner_user_id=p.user_id
and not exists(select 1 from public.exam_attempts a where a.exam_id=e.id);
