-- 되돌리기 ② 20261210090100_ov13_plan_guard — 직접 쓰기 권한·save_first_plan(호출자 권한)을 12/7 상태로.
-- 저장된 플랜은 그대로. created_at 열·plan_limits 'plans_stored' 줄은 남겨도 아무 일 안 함(완전히 지우려면 맨 아래 주석).
begin;
drop trigger if exists plans_write_guard on public.plans;
drop function if exists runningbom_private.plans_write_guard();
drop function if exists public.save_plan(text, text, text, date, date, integer, jsonb, text, uuid, boolean, boolean);
drop function if exists public.set_plan_status(uuid, text);
grant insert, update on public.plans to authenticated;
-- save_first_plan: 20261207090000_v24_web_signup 의 정의 그대로(security invoker)
create or replace function public.save_first_plan(
  p_title text, p_start_on date, p_end_on date, p_engine_version integer, p_plan jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare plan_id uuid;
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'authentication required' using errcode = '42501'; end if;
  if not exists(select 1 from public.profiles where user_id = auth.uid() and signup_completed_at is not null) then raise exception 'SIGNUP_REQUIRED' using errcode = 'P0001'; end if;
  if p_start_on < (now() at time zone 'Asia/Seoul')::date - 7 or p_start_on > (now() at time zone 'Asia/Seoul')::date + 7 then raise exception 'invalid start' using errcode = '22023'; end if;
  if p_engine_version is null or p_engine_version not between 1 and 100 then raise exception 'invalid engine version' using errcode = '22023'; end if;
  update public.plans set status = 'archived'
    where user_id = auth.uid() and status = 'active' and kind = 'run' and origin = 'custom' and plan_json->>'source' = 'web-today-pick';
  insert into public.plans(user_id, kind, origin, title, status, start_on, end_on, engine_version, plan_json)
  values (auth.uid(), 'run', 'custom', left(trim(p_title), 40), 'active', p_start_on, p_end_on, p_engine_version::smallint, p_plan)
  returning id into plan_id;
  return plan_id;
end;$$;
revoke all on function public.save_first_plan(text, date, date, integer, jsonb) from public, anon;
grant execute on function public.save_first_plan(text, date, date, integer, jsonb) to authenticated;
commit;
-- 완전히(자료 영향 없음): delete from public.plan_limits where key = 'plans_stored';
--   drop index if exists public.plans_user_created_idx; alter table public.plans drop column if exists created_at;
