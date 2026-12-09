-- ov13 ③ 플랜의 날마다 한 줄(plan_sessions) + 끝냈어요·건너뜀·옮김·자동 조정 (code-map 3-6, 기획 ⑥-1·⑥-2)
--
-- 플랜 전체 일정은 브라우저 플랜 엔진(lib/plan-engine)이 날짜로 펼쳐 put_plan_sessions 로 한 번에 넣는다.
-- 상태: planned(예정) · done(끝냄) · skipped(건너뜀) · moved(다른 날로 옮김 → 새 줄이 생김) · auto_changed(자동 조정으로 바뀜).
-- 표는 본인만 읽음(RLS). 쓰기는 서버 함수로만.
-- 되돌리기: supabase/rollback/20261210090200_ov13_plan_sessions_down.sql (표를 지우면 완료 기록이 사라짐 — 백업 먼저)
begin;

create table if not exists public.plan_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  on_date date not null,
  week_no smallint not null check (week_no between 1 and 60),
  day_no smallint not null check (day_no between 0 and 6),            -- 0 일 · 1 월 … 6 토 (자바스크립트 getDay 와 같음)
  kind text not null check (kind ~ '^[a-z][a-z_]{1,19}$'),           -- easy · long · tempo · interval · race · rest · gym … (엔진이 정함)
  workout_id text check (workout_id is null or workout_id ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  title text check (title is null or char_length(title) <= 40),
  target_minutes smallint check (target_minutes is null or target_minutes between 0 and 600),
  target_km numeric(5, 2) check (target_km is null or target_km between 0 and 100),
  pace_min_sec smallint check (pace_min_sec is null or pace_min_sec between 120 and 1800),   -- 1km 몇 초(빠른 쪽)
  pace_max_sec smallint check (pace_max_sec is null or pace_max_sec between 120 and 1800),   -- 1km 몇 초(느린 쪽)
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped', 'moved', 'auto_changed')),
  moved_from uuid references public.plan_sessions(id) on delete set null,   -- 옮겨 온 줄이면 원래 줄
  moved_to date,                                                            -- moved 줄이면 옮긴 날
  original jsonb check (original is null or octet_length(original::text) <= 2000),  -- 자동 조정 전 값(되돌리기용)
  note text check (note is null or char_length(note) <= 200),             -- 자동 조정 까닭 · 건너뛴 까닭
  activity_id uuid references public.activities(id) on delete set null,     -- 끝냈을 때 달린 기록(있으면)
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pace_min_sec is null or pace_max_sec is null or pace_min_sec <= pace_max_sec),
  check ((status = 'moved') = (moved_to is not null))
);
create index if not exists plan_sessions_user_date_idx on public.plan_sessions(user_id, on_date);
create index if not exists plan_sessions_plan_idx on public.plan_sessions(plan_id, on_date);
create index if not exists plan_sessions_activity_idx on public.plan_sessions(activity_id) where activity_id is not null;

alter table public.plan_sessions enable row level security;
drop policy if exists plan_sessions_own_read on public.plan_sessions;
create policy plan_sessions_own_read on public.plan_sessions for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.plan_sessions from anon, authenticated;
grant select on public.plan_sessions to authenticated;

-- 하루(KST)에 한 줄 기준이 아니라 같은 날 달리기 + 헬스가 함께 있을 수 있음. 플랜 하나에 최대 450줄.
create or replace function runningbom_private.int_in(v text, lo integer, hi integer) returns boolean
language sql immutable set search_path = '' as $$
  select case when v ~ '^\d{1,6}$' then v::integer between lo and hi else false end;
$$;
revoke all on function runningbom_private.int_in(text, integer, integer) from public, anon, authenticated;

create or replace function runningbom_private.session_json_ok(s jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(s) = 'object'
     and coalesce(s->>'on_date', '') ~ '^\d{4}-\d{2}-\d{2}$'
     and coalesce(s->>'kind', '') ~ '^[a-z][a-z_]{1,19}$'
     and runningbom_private.int_in(s->>'week_no', 1, 60)
     and (s->>'workout_id' is null or (s->>'workout_id') ~ '^[a-z0-9][a-z0-9-]{0,59}$')
     and (s->>'title' is null or char_length(s->>'title') <= 40)
     and (s->>'target_minutes' is null or runningbom_private.int_in(s->>'target_minutes', 0, 600))
     and (s->>'target_km' is null or (case when (s->>'target_km') ~ '^\d{1,3}(\.\d{1,2})?$' then (s->>'target_km')::numeric <= 100 else false end))
     and (s->>'pace_min_sec' is null or runningbom_private.int_in(s->>'pace_min_sec', 120, 1800))
     and (s->>'pace_max_sec' is null or runningbom_private.int_in(s->>'pace_max_sec', 120, 1800))
     and (s->>'pace_min_sec' is null or s->>'pace_max_sec' is null or (s->>'pace_min_sec')::integer <= (s->>'pace_max_sec')::integer);
$$;
revoke all on function runningbom_private.session_json_ok(jsonb) from public, anon, authenticated;

-- 1. 일정 넣기(처음 · 다시 짜기). p_from 부터의 "예정(planned)" 줄만 지우고 새로 넣음 → 끝냄·건너뜀·옮김 기록은 남음.
--    p_sessions: [{ on_date, week_no, kind, workout_id?, title?, target_minutes?, target_km?, pace_min_sec?, pace_max_sec? }, …]
create or replace function public.put_plan_sessions(p_plan_id uuid, p_sessions jsonb, p_from date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_plan record; v_from date; v_removed integer; v_added integer; v_total integer; s jsonb; v_date date;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select id, status, start_on, end_on into v_plan from public.plans where id = p_plan_id and user_id = v_uid for update;
  if not found then perform runningbom_private.fail('NOT_FOUND', '플랜 없음'); end if;
  if v_plan.status not in ('active', 'paused') then perform runningbom_private.fail('PLAN_NOT_ACTIVE', '진행 중인 플랜만'); end if;
  if p_sessions is null or jsonb_typeof(p_sessions) <> 'array' or jsonb_array_length(p_sessions) > 450 then
    perform runningbom_private.fail('INVALID_INPUT', '일정 확인');
  end if;
  v_from := greatest(coalesce(p_from, v_plan.start_on), v_plan.start_on);
  for s in select value from jsonb_array_elements(p_sessions) loop
    if not runningbom_private.session_json_ok(s) then perform runningbom_private.fail('INVALID_INPUT', '일정 칸 확인'); end if;
    v_date := (s->>'on_date')::date;
    if v_date < v_from or v_date > v_plan.end_on + 14 then perform runningbom_private.fail('INVALID_INPUT', '플랜 기간 밖 날짜'); end if;
  end loop;
  delete from public.plan_sessions where plan_id = p_plan_id and user_id = v_uid and status = 'planned' and on_date >= v_from;
  get diagnostics v_removed = row_count;
  insert into public.plan_sessions(plan_id, user_id, on_date, week_no, day_no, kind, workout_id, title, target_minutes, target_km, pace_min_sec, pace_max_sec)
  select p_plan_id, v_uid, (e->>'on_date')::date, (e->>'week_no')::smallint, extract(dow from (e->>'on_date')::date)::smallint,
         e->>'kind', e->>'workout_id', e->>'title', (e->>'target_minutes')::smallint, (e->>'target_km')::numeric,
         (e->>'pace_min_sec')::smallint, (e->>'pace_max_sec')::smallint
    from jsonb_array_elements(p_sessions) e;
  get diagnostics v_added = row_count;
  select count(*) into v_total from public.plan_sessions where plan_id = p_plan_id;
  if v_total > 450 then perform runningbom_private.fail('INVALID_INPUT', '일정이 너무 많아요'); end if;
  return jsonb_build_object('removed', v_removed, 'added', v_added, 'total', v_total);
end $$;
revoke all on function public.put_plan_sessions(uuid, jsonb, date) from public, anon, authenticated;
grant execute on function public.put_plan_sessions(uuid, jsonb, date) to authenticated;

-- 2. 한 줄 상태 바꾸기
--   done        : 끝냈어요(p_activity_id = 내 달린 기록, 없어도 됨)
--   skipped     : 건너뜀(p_note = 까닭, 없어도 됨)
--   moved       : p_to_date 로 옮김 → 이 줄은 moved, 그 날에 새 예정 줄(moved_from = 이 줄)이 생김. 돌려주는 new_id.
--   auto_changed: 자동 조정. p_changes = { kind?, workout_id?, title?, target_minutes?, target_km?, pace_min_sec?, pace_max_sec? }, p_note = 까닭.
--                 바뀌기 전 값은 original 에 남김(planned 로 되돌리면 원래대로).
--   planned     : 되돌리기(끝냄·건너뜀 취소 · 옮김 취소면 옮겨 간 예정 줄을 지움 · 자동 조정 취소면 원래 값으로)
create or replace function public.mark_session(
  p_session_id uuid, p_status text, p_activity_id uuid default null, p_to_date date default null,
  p_note text default null, p_changes jsonb default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); s record; v_new uuid; v_today date := runningbom_private.kst_today(); v_end date;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_status not in ('planned', 'done', 'skipped', 'moved', 'auto_changed') then perform runningbom_private.fail('INVALID_INPUT', '상태 확인'); end if;
  if p_note is not null and char_length(p_note) > 200 then perform runningbom_private.fail('INVALID_INPUT', '200자까지'); end if;
  select * into s from public.plan_sessions where id = p_session_id and user_id = v_uid for update;
  if not found then perform runningbom_private.fail('NOT_FOUND', '일정 없음'); end if;

  if p_status = 'planned' then
    if s.status = 'moved' then
      if exists (select 1 from public.plan_sessions c where c.moved_from = s.id and c.status <> 'planned') then
        perform runningbom_private.fail('SESSION_NOT_PLANNED', '옮긴 날 기록을 먼저 되돌린 뒤');
      end if;
      delete from public.plan_sessions where moved_from = s.id and user_id = v_uid and status = 'planned';
    end if;
    update public.plan_sessions set
      status = 'planned', moved_to = null, activity_id = null, done_at = null, note = null,
      kind = coalesce(s.original->>'kind', kind), workout_id = case when s.original ? 'workout_id' then s.original->>'workout_id' else workout_id end,
      title = case when s.original ? 'title' then s.original->>'title' else title end,
      target_minutes = case when s.original ? 'target_minutes' then (s.original->>'target_minutes')::smallint else target_minutes end,
      target_km = case when s.original ? 'target_km' then (s.original->>'target_km')::numeric else target_km end,
      pace_min_sec = case when s.original ? 'pace_min_sec' then (s.original->>'pace_min_sec')::smallint else pace_min_sec end,
      pace_max_sec = case when s.original ? 'pace_max_sec' then (s.original->>'pace_max_sec')::smallint else pace_max_sec end,
      original = null, updated_at = now()
     where id = s.id;
    return jsonb_build_object('id', s.id, 'status', 'planned');
  end if;

  if s.status <> 'planned' then perform runningbom_private.fail('SESSION_NOT_PLANNED', '먼저 되돌린 뒤'); end if;

  if p_status = 'done' then
    if s.on_date > v_today + 1 then perform runningbom_private.fail('SESSION_IN_FUTURE', '아직 오지 않은 날'); end if;
    if p_activity_id is not null and not exists (select 1 from public.activities a where a.id = p_activity_id and a.user_id = v_uid) then
      perform runningbom_private.fail('NOT_FOUND', '기록 없음');
    end if;
    update public.plan_sessions set status = 'done', activity_id = p_activity_id, done_at = now(), note = coalesce(p_note, note), updated_at = now() where id = s.id;
  elsif p_status = 'skipped' then
    update public.plan_sessions set status = 'skipped', note = p_note, updated_at = now() where id = s.id;
  elsif p_status = 'moved' then
    select end_on into v_end from public.plans where id = s.plan_id;
    if p_to_date is null or p_to_date = s.on_date or p_to_date < v_today - 1 or p_to_date > s.on_date + 14 or p_to_date > v_end + 14 then
      perform runningbom_private.fail('INVALID_MOVE', '옮길 날 확인(2주 안)');
    end if;
    update public.plan_sessions set status = 'moved', moved_to = p_to_date, note = p_note, updated_at = now() where id = s.id;
    insert into public.plan_sessions(plan_id, user_id, on_date, week_no, day_no, kind, workout_id, title, target_minutes, target_km, pace_min_sec, pace_max_sec, moved_from)
    values (s.plan_id, v_uid, p_to_date, s.week_no, extract(dow from p_to_date)::smallint, s.kind, s.workout_id, s.title, s.target_minutes, s.target_km, s.pace_min_sec, s.pace_max_sec, s.id)
    returning id into v_new;
  else -- auto_changed
    if p_changes is null or jsonb_typeof(p_changes) <> 'object' or octet_length(p_changes::text) > 1000
       or not runningbom_private.session_json_ok(p_changes || jsonb_build_object('on_date', s.on_date::text, 'week_no', s.week_no::text,
            'kind', coalesce(p_changes->>'kind', s.kind))) then
      perform runningbom_private.fail('INVALID_INPUT', '바꿀 값 확인');
    end if;
    update public.plan_sessions set
      status = 'auto_changed',
      original = jsonb_build_object('kind', s.kind, 'workout_id', s.workout_id, 'title', s.title, 'target_minutes', s.target_minutes,
                                    'target_km', s.target_km, 'pace_min_sec', s.pace_min_sec, 'pace_max_sec', s.pace_max_sec),
      kind = coalesce(p_changes->>'kind', kind),
      workout_id = case when p_changes ? 'workout_id' then p_changes->>'workout_id' else workout_id end,
      title = case when p_changes ? 'title' then p_changes->>'title' else title end,
      target_minutes = case when p_changes ? 'target_minutes' then (p_changes->>'target_minutes')::smallint else target_minutes end,
      target_km = case when p_changes ? 'target_km' then (p_changes->>'target_km')::numeric else target_km end,
      pace_min_sec = case when p_changes ? 'pace_min_sec' then (p_changes->>'pace_min_sec')::smallint else pace_min_sec end,
      pace_max_sec = case when p_changes ? 'pace_max_sec' then (p_changes->>'pace_max_sec')::smallint else pace_max_sec end,
      note = p_note, updated_at = now()
     where id = s.id;
  end if;
  return jsonb_build_object('id', s.id, 'status', p_status, 'new_id', v_new);
end $$;
revoke all on function public.mark_session(uuid, text, uuid, date, text, jsonb) from public, anon, authenticated;
grant execute on function public.mark_session(uuid, text, uuid, date, text, jsonb) to authenticated;

commit;
