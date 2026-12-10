drop policy if exists "players create own personal exams" on public.monthly_exams;
create policy "players create own personal exams" on public.monthly_exams for insert to authenticated
with check (exam_type='personal' and owner_user_id=(select auth.uid()) and exam_month=date_trunc('month',now())::date and is_active=true and xp_reward=100 and jsonb_array_length(tasks)=4 and closes_at<=starts_at+interval '5 days' and starts_at<=now()+interval '1 minute' and starts_at>=now()-interval '1 minute');
grant insert on public.monthly_exams to authenticated;
create index if not exists monthly_exams_owner_user_id_idx on public.monthly_exams(owner_user_id);
create or replace function public.get_or_create_personal_exam()
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid; month_start date; goals text[]; exam_id uuid; task_list jsonb;
begin
 uid:=auth.uid(); if uid is null then raise exception 'Authentication required'; end if;
 month_start:=date_trunc('month',now())::date;
 select p.goals into goals from public.player_profiles p where p.user_id=uid;
 if goals is null then goals:=array['consistency']::text[]; end if;
 task_list:=jsonb_build_array(
 jsonb_build_object('id','personal-plan','title','اكتب خطة تناسب هدفك الأساسي لهذا الشهر.'),
 jsonb_build_object('id','personal-learn','title',case when 'study'=any(goals) then 'راجع درسًا واكتب أهم ثلاث أفكار.' when 'movement'=any(goals) then 'خطط لنشاط يومي معتدل يناسبك مع وقت للراحة.' else 'تعلّم مهارة صغيرة مرتبطة بهدفك.' end),
 jsonb_build_object('id','personal-focus','title','أنجز جلسة تركيز قصيرة تناسب يومك ثم خذ استراحة.'),
 jsonb_build_object('id','personal-review','title','راجع تقدمك واكتب خطوة واحدة تريد تحسينها.'));
 insert into public.monthly_exams(exam_month,exam_type,owner_user_id,title,description,starts_at,closes_at,xp_reward,tasks)
 values(month_start,'personal',uid,'اختبارك الشخصي','تم اختيار المهام بناءً على أهداف ملف اللاعب. مدة الاختبار خمسة أيام من فتحه.',now(),now()+interval '5 days',100,task_list)
 on conflict do nothing;
 select id into exam_id from public.monthly_exams where exam_month=month_start and exam_type='personal' and owner_user_id=uid;
 return exam_id;
end; $$;
revoke all on function public.get_or_create_personal_exam() from public,anon;
grant execute on function public.get_or_create_personal_exam() to authenticated;