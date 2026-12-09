-- ov13 ② 플랜 저장 한도를 서버에서 (code-map S6)
--
-- 지금: 회원이 plans 에 직접 insert·update 할 수 있음. "진행 중 맞춤 플랜 무료 1개"는 트리거(plans_limit)가 지키지만,
--       보관(archived)·템플릿 줄은 끝없이 쌓을 수 있음(한 줄 40KB).
-- 바꾼 뒤:
--   - 직접 insert·update 권한 회수 → 쓰기는 save_plan · save_first_plan · set_plan_status 서버 함수로만. 지우기(본인)는 그대로.
--   - 모든 쓰기 길에 걸리는 트리거: 하루(KST) 새 플랜 20개 · 저장된 플랜 합계 무료 30 / 프리미엄 100(plan_limits 'plans_stored').
--   - save_first_plan 은 같은 일을 하되 서버 권한(security definer)으로 바꿈(직접 쓰기 권한이 없어도 돌게). 이름·인자·돌려주는 값 그대로.
-- 앱 0.23.8 은 plans 를 쓰지 않음(확인: apps/mobile 에 'plans' 없음).
-- 되돌리기: supabase/rollback/20261210090100_ov13_plan_guard_down.sql
begin;

alter table public.plans add column if not exists created_at timestamptz not null default now();
create index if not exists plans_user_created_idx on public.plans(user_id, created_at desc);

insert into public.plan_limits(key, free_limit, pass_limit, label) values
  ('plans_stored', 30, 100, '저장된 플랜(보관 포함)')
on conflict (key) do nothing;

-- 1. 쓰기 길 모두에 걸리는 개수·속도 한도
create or replace function runningbom_private.plans_write_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_stored integer; v_limit integer; v_today integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('plans:' || new.user_id::text, 13));
  select count(*) into v_today from public.plans
   where user_id = new.user_id and created_at >= (runningbom_private.kst_today()::timestamp at time zone 'Asia/Seoul');
  if v_today >= 20 then perform runningbom_private.fail('PLAN_RATE_LIMIT', '오늘은 플랜을 더 만들 수 없어요'); end if;
  v_limit := runningbom_private.limit_for(new.user_id, 'plans_stored');
  select count(*) into v_stored from public.plans where user_id = new.user_id;
  if v_limit is not null and v_stored >= v_limit then perform runningbom_private.fail('PLAN_STORE_FULL', '지난 플랜을 지우고 다시'); end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function runningbom_private.plans_write_guard() from public, anon, authenticated;
drop trigger if exists plans_write_guard on public.plans;
create trigger plans_write_guard before insert on public.plans for each row execute function runningbom_private.plans_write_guard();

-- 2. 직접 쓰기 회수(읽기·지우기는 본인 것 그대로)
revoke insert, update on public.plans from authenticated;

-- 3. 오늘 첫 방문 "플랜 고르기" — 같은 일, 서버 권한으로
create or replace function public.save_first_plan(
  p_title text, p_start_on date, p_end_on date, p_engine_version integer, p_plan jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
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

-- 4. 플랜 저장(만들기·대회 플랜·템플릿). p_replace = 같은 종류(kind)·같은 갈래(origin)의 진행 중 플랜을 보관으로 돌리고 새로.
--    진행 중 맞춤·대회 플랜 개수는 기존 plans_limit 트리거가 지킴(무료 1 · 프리미엄 5, 넘으면 'PASS_REQUIRED:custom_plan_run').
create or replace function public.save_plan(
  p_kind text, p_origin text, p_title text, p_start_on date, p_end_on date, p_engine_version integer, p_plan jsonb,
  p_template_id text default null, p_race_entry_id uuid default null, p_auto_adjust boolean default false, p_replace boolean default true
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_archived integer := 0; v_today date := runningbom_private.kst_today();
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists(select 1 from public.profiles where user_id = v_uid and signup_completed_at is not null) then
    perform runningbom_private.fail('SIGNUP_REQUIRED', '가입 마무리 필요');
  end if;
  if p_kind not in ('run', 'gym') or p_origin not in ('custom', 'template', 'race')
     or p_title is null or char_length(trim(p_title)) not between 1 and 40
     or p_start_on is null or p_end_on is null or p_end_on < p_start_on or p_end_on - p_start_on > 400
     or p_start_on < v_today - 30 or p_start_on > v_today + 400
     or p_engine_version is null or p_engine_version not between 1 and 100
     or p_plan is null or jsonb_typeof(p_plan) <> 'object' or octet_length(p_plan::text) > 40000
     or (p_template_id is not null and p_template_id !~ '^[a-z0-9-]{1,60}$') then
    perform runningbom_private.fail('INVALID_INPUT', '플랜 내용 확인');
  end if;
  if p_replace then
    update public.plans set status = 'archived'
     where user_id = v_uid and status = 'active' and kind = p_kind and origin = p_origin;
    get diagnostics v_archived = row_count;
  end if;
  insert into public.plans(user_id, kind, origin, template_id, title, status, auto_adjust, race_entry_id, start_on, end_on, engine_version, plan_json)
  values (v_uid, p_kind, p_origin, p_template_id, trim(p_title), 'active', coalesce(p_auto_adjust, false), p_race_entry_id,
          p_start_on, p_end_on, p_engine_version::smallint, p_plan)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'archived', v_archived);
end $$;
revoke all on function public.save_plan(text, text, text, date, date, integer, jsonb, text, uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.save_plan(text, text, text, date, date, integer, jsonb, text, uuid, boolean, boolean) to authenticated;

-- 5. 진행 중 · 잠시 멈춤 · 끝 · 보관 바꾸기(다시 진행 중으로 돌릴 때도 plans_limit 이 한도를 봄)
create or replace function public.set_plan_status(p_plan_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r record;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_status not in ('active', 'paused', 'done', 'archived') then perform runningbom_private.fail('INVALID_INPUT', '상태 확인'); end if;
  update public.plans set status = p_status where id = p_plan_id and user_id = v_uid returning id, status into r;
  if not found then perform runningbom_private.fail('NOT_FOUND', '플랜 없음'); end if;
  return jsonb_build_object('id', r.id, 'status', r.status);
end $$;
revoke all on function public.set_plan_status(uuid, text) from public, anon, authenticated;
grant execute on function public.set_plan_status(uuid, text) to authenticated;

commit;
