alter table public.monthly_exams add column if not exists owner_user_id uuid references auth.users(id) on delete cascade;
drop policy if exists "authenticated players read active exams" on public.monthly_exams;
drop policy if exists "players read global and own personal exams" on public.monthly_exams;
create policy "players read global and own personal exams" on public.monthly_exams for select to authenticated using (is_active=true and (exam_type='global' or owner_user_id=(select auth.uid())));
create unique index if not exists one_personal_exam_per_player_month on public.monthly_exams(exam_month,owner_user_id) where owner_user_id is not null;
create or replace function public.get_or_create_personal_exam()
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid; month_start date; goals text[]; exam_id uuid; task_list jsonb;
begin
 uid:=auth.uid(); if uid is null then raise exception 'Authentication required'; end if;
 month_start:=date_trunc('month',now())::date;
 select p.goals into goals from public.player_profiles p where p.user_id=uid;
 if goals is null then goals:=array['consistency']::text[]; end if;
 task_list:=jsonb_build_array(
 jsonb_build_object('id','personal-plan','title','اكتب خطة تناسب هدفك الأساسي لهذا الشهر.'),
 jsonb_build_object('id','personal-learn','title',case when 'study'=any(goals) then 'راجع درسًا واكتب أهم ثلاث أفكار.' else 'تعلّم مهارة صغيرة مرتبطة بهدفك.' end),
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