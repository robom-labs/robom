-- v2s ⑱-4 앱 기록 올리기 준비: log_run 이 로봄 앱 타이머 · 헬스 커넥트(워치) 기록의 **요약**도 받게 넓힘.
--
-- 넓히기만(add-only): 기존 줄 · 기존 출처(SELF_LOGGED · FILE_IMPORT …)의 동작은 그대로.
--   1) source 에 'APP_TIMER'(로봄 앱 타이머) · 'HEALTH_CONNECT'(헬스 커넥트로 불러온 워치 · 폰 운동) 더함.
--      옛 'HEALTH_LINKED' 를 다시 쓰지 않는 까닭: 옛 앱 0.23.8 의 값(앱 domains/activities/types.ts "건강앱에서 가져옴")이라
--      어떤 줄이 이미 있을 수 있고, 아래 "심박 없음" 규칙을 그 줄에 걸면 기존 자료 · 동작이 바뀜. 새 값이면 새 줄에만 걸림.
--      타이머 · 워치를 나눠야 merge_runs(타이머 줄 + 워치 줄)가 어느 쪽이 뼈대인지 앎(사이트 DeviceRun origin timer · watch 와 1:1).
--   2) kind 에 strength · warmup · cooldown · drill · mixed(하루 블록 줄 한 번) 더함 — 새 출처에서만 받음(손 기록 · 파일은 옛 3개 그대로).
--   3) 새 열 block_results jsonb(없어도 됨): [{ id, kind, planned_sec, actual_sec, done }] — 블록마다 계획 · 실제 초 · 끝냄.
--      모양 · 크기(20개 · 4000바이트)를 서버가 검사(runningbom_private.block_results_ok, 열 CHECK 로도).
--   4) 새 출처 줄은 avg_hr · max_hr 이 늘 null — 함수가 심박 칸을 거절하고, 새 출처에만 걸리는 CHECK 로도 막음.
--      GPS 길 · 워치 원자료 · 심박은 기기에만(⑱-4). 좌표 열쇠는 옛 run_input_ok 가 이미 막음.
--   5) delete_run: 내가 올린 앱 기록도 지울 수 있게(옛 출처는 그대로).
-- CHECK 넓히기: Postgres 는 CHECK 를 고칠 수 없어 "옛 것 지우고 더 넓은 것 다시 만들기"(20261210090300 과 같은 방법).
--   새 CHECK 는 옛 것의 엄격한 상위 집합 → 기존 줄은 모두 통과(NOT VALID 로 만든 뒤 VALIDATE, 자료는 하나도 안 바뀜).
-- 되돌리기: supabase/rollback/20261212110000_v2s_log_run_app_down.sql
begin;

-- 블록 결과 검사(열 CHECK · log_run 이 같이 씀). 틀리면 false(오류 안 냄). 다른 함수를 부르지 않음(직접 쓰기 권한 문제 없게).
create or replace function runningbom_private.block_results_ok(b jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare x jsonb; v_ids text[] := '{}';
begin
  if b is null or jsonb_typeof(b) <> 'array' then return false; end if;
  if jsonb_array_length(b) not between 1 and 20 or octet_length(b::text) > 4000 then return false; end if;
  for x in select value from jsonb_array_elements(b) loop
    if jsonb_typeof(x) <> 'object' or not (x ?& array['id', 'kind', 'planned_sec', 'actual_sec', 'done']) then return false; end if;
    if exists (select 1 from jsonb_object_keys(x) k where k not in ('id', 'kind', 'planned_sec', 'actual_sec', 'done')) then return false; end if;
    if jsonb_typeof(x->'id') <> 'string' or (x->>'id') !~ '^[A-Za-z0-9_-]{1,64}$' or (x->>'id') = any(v_ids) then return false; end if;
    if jsonb_typeof(x->'kind') <> 'string' or (x->>'kind') not in ('warmup', 'run', 'walk', 'drill', 'strength', 'cooldown', 'rest') then return false; end if;
    if jsonb_typeof(x->'planned_sec') <> 'number' or (x->>'planned_sec') !~ '^\d{1,5}$' or (x->>'planned_sec')::integer > 86400 then return false; end if;
    if jsonb_typeof(x->'actual_sec') <> 'number' or (x->>'actual_sec') !~ '^\d{1,5}$' or (x->>'actual_sec')::integer > 86400 then return false; end if;
    if jsonb_typeof(x->'done') <> 'boolean' then return false; end if;
    v_ids := v_ids || (x->>'id');
  end loop;
  return true;
end $$;
-- 열 CHECK 가 부르므로, 표에 직접 쓰는 사람(옛 앱 0.23.8 의 SELF_LOGGED 직접 insert · 서버 작업)도 부를 수 있어야 함.
-- 자료를 읽지 않는 순수 검사라 열어도 안전(다른 private 함수도 부르지 않음).
revoke all on function runningbom_private.block_results_ok(jsonb) from public, anon;
grant execute on function runningbom_private.block_results_ok(jsonb) to authenticated, service_role;

alter table public.activities add column if not exists block_results jsonb;

do $$
begin
  -- 3) block_results 모양(없으면 통과)
  if not exists (select 1 from pg_constraint where conrelid = 'public.activities'::regclass and conname = 'activities_block_results_check') then
    alter table public.activities add constraint activities_block_results_check
      check (block_results is null or runningbom_private.block_results_ok(block_results)) not valid;
  end if;
  -- 4) 새 출처는 심박 없음(옛 출처 줄에는 걸리지 않음)
  if not exists (select 1 from pg_constraint where conrelid = 'public.activities'::regclass and conname = 'activities_app_no_hr_check') then
    alter table public.activities add constraint activities_app_no_hr_check
      check (source not in ('APP_TIMER', 'HEALTH_CONNECT') or (avg_hr is null and max_hr is null)) not valid;
  end if;
end $$;

-- 1) source 넓히기(옛 5개 + 새 2개)
alter table public.activities drop constraint if exists activities_source_check;
alter table public.activities add constraint activities_source_check
  check (source in ('COACH_COMPLETED', 'HEALTH_LINKED', 'SELF_LOGGED', 'CREW_ATTENDANCE', 'FILE_IMPORT', 'APP_TIMER', 'HEALTH_CONNECT')) not valid;

-- 2) kind 넓히기(옛 3개 + 새 5개). 처음 표(20261018090404)의 이름 없는 열 CHECK = activities_kind_check.
--    이름이 다른 곳에서도 옛 CHECK 가 남아 새 값을 막지 않게, kind 한 열만 보는 CHECK 를 찾아 지우고 다시 만듦.
do $$
declare c record;
begin
  for c in
    select con.conname from pg_constraint con
     where con.conrelid = 'public.activities'::regclass and con.contype = 'c'
       and con.conkey = array[(select a.attnum from pg_attribute a where a.attrelid = 'public.activities'::regclass and a.attname = 'kind')]::smallint[]
  loop
    execute format('alter table public.activities drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.activities add constraint activities_kind_check
  check (kind in ('run', 'walk', 'recovery', 'strength', 'warmup', 'cooldown', 'drill', 'mixed')) not valid;

-- 기존 줄 확인(자료는 안 바꿈 — 넓혔으므로 모두 통과)
alter table public.activities validate constraint activities_source_check;
alter table public.activities validate constraint activities_kind_check;
alter table public.activities validate constraint activities_block_results_check;
alter table public.activities validate constraint activities_app_no_hr_check;

-- 앱 기록 입력 검사: 옛 검사(run_input_ok, kind · block_results 빼고) + 새 kind · 블록 결과 · 심박 칸 없음 · 파일 칸 없음.
create or replace function runningbom_private.app_run_input_ok(p jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' or octet_length(p::text) > 8000 then return false; end if;
  if not runningbom_private.run_input_ok(p - 'kind' - 'block_results') then return false; end if;
  if coalesce(p->>'kind', 'run') not in ('run', 'walk', 'strength', 'warmup', 'cooldown', 'drill', 'mixed') then return false; end if;
  if p ? 'block_results' and jsonb_typeof(p->'block_results') <> 'null' and not runningbom_private.block_results_ok(p->'block_results') then return false; end if;
  -- mixed = 하루 블록 줄 한 번 → 블록 결과가 꼭 있어야 함
  if p->>'kind' = 'mixed' and coalesce(jsonb_typeof(p->'block_results'), '') <> 'array' then return false; end if;
  -- 심박 · 파일 칸은 받지 않음(심박은 기기에만, 앱 기록은 파일이 아님)
  if p ?| array['avg_hr', 'max_hr', 'hr', 'heart_rate', 'hr_avg', 'hr_max', 'hrAvg', 'hrMax', 'file_kind', 'import_hash'] then return false; end if;
  return true;
end $$;
revoke all on function runningbom_private.app_run_input_ok(jsonb) from public, anon, authenticated;

-- 1. 달린 기록 적기. 돌려주는 값: { id, duplicate, session_done } (옛 모양 그대로)
--    옛 출처(SELF_LOGGED · FILE_IMPORT): 20261210090300 과 똑같이 동작(block_results 는 옛것처럼 무시).
--    새 출처(APP_TIMER · HEALTH_CONNECT): id(uuid, 다시 보내도 한 줄) 꼭 · kind 8개 · block_results? · 심박 칸 있으면 INVALID_INPUT.
create or replace function public.log_run(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_id uuid; v_source text := coalesce(p->>'source', 'SELF_LOGGED'); v_app boolean;
  v_at timestamptz; v_sec integer; v_km numeric; v_session uuid; v_existing uuid; v_today integer; v_done boolean := false;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  v_app := v_source in ('APP_TIMER', 'HEALTH_CONNECT');
  if p is null or v_source not in ('SELF_LOGGED', 'FILE_IMPORT', 'APP_TIMER', 'HEALTH_CONNECT')
     or (not v_app and not runningbom_private.run_input_ok(p))
     or (v_app and not runningbom_private.app_run_input_ok(p))
     or (v_app and p->>'id' is null)
     or (p->>'id' is not null and (p->>'id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
     or (p->>'plan_session_id' is not null and (p->>'plan_session_id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
     or (p->>'completed_at') is null or (p->>'duration_sec') is null then
    perform runningbom_private.fail('INVALID_INPUT', '거리·시간 확인');
  end if;
  begin v_at := (p->>'completed_at')::timestamptz; exception when others then perform runningbom_private.fail('INVALID_INPUT', '날짜 확인'); end;
  if v_at > now() + interval '10 minutes' or v_at < now() - interval '3 years' then perform runningbom_private.fail('INVALID_INPUT', '날짜 확인'); end if;
  v_sec := (p->>'duration_sec')::integer;
  v_km := (p->>'distance_km')::numeric;
  if v_sec not between 60 and 86400 or (v_km is not null and v_km > 300) then perform runningbom_private.fail('INVALID_INPUT', '거리·시간 확인'); end if;
  if v_source = 'FILE_IMPORT' and (p->>'import_hash') is null then perform runningbom_private.fail('INVALID_INPUT', '파일 확인'); end if;

  -- 같은 파일·같은 열쇠면 다시 넣지 않음(두 번 눌러도 한 줄)
  if p->>'import_hash' is not null then
    select id into v_existing from public.activities where user_id = v_uid and import_hash = p->>'import_hash';
    if found then return jsonb_build_object('id', v_existing, 'duplicate', true, 'session_done', false); end if;
  end if;
  if p->>'id' is not null then
    select id into v_existing from public.activities where id = (p->>'id')::uuid;
    if found then
      if not exists (select 1 from public.activities where id = v_existing and user_id = v_uid) then perform runningbom_private.fail('INVALID_INPUT', '기록 열쇠 확인'); end if;
      return jsonb_build_object('id', v_existing, 'duplicate', true, 'session_done', false);
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('runs:' || v_uid::text, 13));
  select count(*) into v_today from public.activities
   where user_id = v_uid and created_at >= (runningbom_private.kst_today()::timestamp at time zone 'Asia/Seoul');
  if v_today >= 30 then perform runningbom_private.fail('RUN_RATE_LIMIT', '오늘은 기록을 더 넣을 수 없어요'); end if;

  if p->>'plan_session_id' is not null then
    select id into v_session from public.plan_sessions where id = (p->>'plan_session_id')::uuid and user_id = v_uid;
    if not found then perform runningbom_private.fail('NOT_FOUND', '일정 없음'); end if;
  end if;

  v_id := coalesce((p->>'id')::uuid, gen_random_uuid());
  insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, distance_km, source, completed_at, timezone_id, client_created_at,
    duration_sec, avg_pace_sec, feel, note, title, plan_session_id, place_id, avg_hr, max_hr, elevation_gain_m, cadence_spm, file_kind, import_hash, block_results)
  values (v_id, v_uid, v_id, coalesce(p->>'kind', 'run'), greatest(1, least(1440, round(v_sec / 60.0)::integer)), v_km, v_source, v_at, 'Asia/Seoul', now(),
    v_sec, case when v_km is not null and v_km >= 0.1 then least(3600, greatest(60, round(v_sec / v_km)::integer)) end,
    (p->>'feel')::smallint, nullif(trim(p->>'note'), ''), nullif(trim(p->>'title'), ''), v_session, p->>'place_id',
    case when v_app then null else (p->>'avg_hr')::smallint end, case when v_app then null else (p->>'max_hr')::smallint end,
    (p->>'elevation_gain_m')::integer, (p->>'cadence_spm')::smallint, p->>'file_kind', p->>'import_hash',
    case when v_app and jsonb_typeof(p->'block_results') = 'array' then p->'block_results' end);

  if v_session is not null then
    update public.plan_sessions set status = 'done', activity_id = v_id, done_at = now(), updated_at = now()
     where id = v_session and status = 'planned';
    v_done := found;
  end if;
  return jsonb_build_object('id', v_id, 'duplicate', false, 'session_done', v_done);
end $$;
revoke all on function public.log_run(jsonb) from public, anon, authenticated;
grant execute on function public.log_run(jsonb) to authenticated;

-- 3. 지우기: 내가 적은 것(SELF_LOGGED · FILE_IMPORT) + 내가 올린 앱 기록(APP_TIMER · HEALTH_CONNECT). 나머지는 20261210090300 그대로.
create or replace function public.delete_run(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_reopened integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.activities where id = p_id and user_id = v_uid and source in ('SELF_LOGGED', 'FILE_IMPORT', 'APP_TIMER', 'HEALTH_CONNECT')) then
    perform runningbom_private.fail('NOT_FOUND', '기록 없음');
  end if;
  update public.plan_sessions set status = 'planned', activity_id = null, done_at = null, updated_at = now()
   where activity_id = p_id and user_id = v_uid and status = 'done';
  get diagnostics v_reopened = row_count;
  delete from public.activities where id = p_id and user_id = v_uid;
  return jsonb_build_object('id', p_id, 'reopened_sessions', v_reopened);
end $$;
revoke all on function public.delete_run(uuid) from public, anon, authenticated;
grant execute on function public.delete_run(uuid) to authenticated;

commit;
