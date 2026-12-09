-- ov13 ④ 달린 기록: 손으로 적기 · 기록 파일 요약 (code-map 3-5·3-6, 기획 ⑥-1, 피리님 결정 3)
--
-- 기존 activities 표(앱 0.23.8 이 SELF_LOGGED 를 직접 upsert 함)에 열만 더함. 기존 칸·정책은 그대로 → 앱 그대로 돎.
-- 기록 파일(GPX·TCX·FIT)은 브라우저 안에서만 읽고 **요약 숫자만** 서버에 둔다: 원본 파일·경로(좌표)·파일 이름은 서버에 저장하지 않음.
--   중복 막기용 import_hash = 브라우저가 계산한 파일 내용의 SHA-256(되돌려 파일을 만들 수 없음).
-- 새 source 'FILE_IMPORT'(파일 요약)는 서버 함수 log_run 으로만(직접 insert 정책은 SELF_LOGGED 만 그대로).
-- 되돌리기: supabase/rollback/20261210090300_ov13_activities_log_down.sql
begin;

alter table public.activities
  add column if not exists duration_sec integer check (duration_sec is null or duration_sec between 1 and 86400),
  add column if not exists avg_pace_sec integer check (avg_pace_sec is null or avg_pace_sec between 60 and 3600),
  add column if not exists feel smallint check (feel is null or feel between 1 and 5),
  add column if not exists note text check (note is null or char_length(note) <= 300),
  add column if not exists title text check (title is null or char_length(title) <= 40),
  add column if not exists plan_session_id uuid references public.plan_sessions(id) on delete set null,
  add column if not exists place_id text check (place_id is null or place_id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  add column if not exists avg_hr smallint check (avg_hr is null or avg_hr between 30 and 240),
  add column if not exists max_hr smallint check (max_hr is null or max_hr between 30 and 250),
  add column if not exists elevation_gain_m integer check (elevation_gain_m is null or elevation_gain_m between 0 and 10000),
  add column if not exists cadence_spm smallint check (cadence_spm is null or cadence_spm between 60 and 260),
  add column if not exists file_kind text check (file_kind is null or file_kind in ('gpx', 'tcx', 'fit')),
  add column if not exists import_hash text check (import_hash is null or import_hash ~ '^[a-f0-9]{64}$'),
  add column if not exists updated_at timestamptz;
create unique index if not exists activities_user_import_hash on public.activities(user_id, import_hash) where import_hash is not null;
create index if not exists activities_plan_session_idx on public.activities(plan_session_id) where plan_session_id is not null;

-- source 에 FILE_IMPORT 더하기(넓히기만: 기존 줄은 모두 통과)
alter table public.activities drop constraint if exists activities_source_check;
alter table public.activities add constraint activities_source_check
  check (source in ('COACH_COMPLETED', 'HEALTH_LINKED', 'SELF_LOGGED', 'CREW_ATTENDANCE', 'FILE_IMPORT'));

-- 직접 쓰기(앱)로 남의 플랜 줄에 이을 수 없게
create or replace function runningbom_private.activity_link_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.plan_session_id is not null and not exists (select 1 from public.plan_sessions s where s.id = new.plan_session_id and s.user_id = new.user_id) then
    raise exception 'plan session not owned' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function runningbom_private.activity_link_guard() from public, anon, authenticated;
drop trigger if exists activities_link_guard on public.activities;
create trigger activities_link_guard before insert or update of plan_session_id on public.activities
  for each row execute function runningbom_private.activity_link_guard();

-- 입력 하나 검사 + 정리(log_run · update_run 이 같이 씀)
create or replace function runningbom_private.run_input_ok(p jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(p) = 'object' and octet_length(p::text) <= 4000
     and coalesce(p->>'kind', 'run') in ('run', 'walk', 'recovery')
     and (p->>'distance_km' is null or (case when (p->>'distance_km') ~ '^\d{1,3}(\.\d{1,3})?$' then (p->>'distance_km')::numeric <= 300 else false end))
     and (p->>'duration_sec' is null or runningbom_private.int_in(p->>'duration_sec', 60, 86400))
     and (p->>'feel' is null or (p->>'feel') ~ '^[1-5]$')
     and (p->>'note' is null or char_length(p->>'note') <= 300)
     and (p->>'title' is null or char_length(p->>'title') <= 40)
     and (p->>'place_id' is null or (p->>'place_id') ~ '^[a-z0-9][a-z0-9-]{0,79}$')
     and (p->>'avg_hr' is null or runningbom_private.int_in(p->>'avg_hr', 30, 240))
     and (p->>'max_hr' is null or runningbom_private.int_in(p->>'max_hr', 30, 250))
     and (p->>'elevation_gain_m' is null or runningbom_private.int_in(p->>'elevation_gain_m', 0, 10000))
     and (p->>'cadence_spm' is null or runningbom_private.int_in(p->>'cadence_spm', 60, 260))
     and (p->>'file_kind' is null or (p->>'file_kind') in ('gpx', 'tcx', 'fit'))
     and (p->>'import_hash' is null or (p->>'import_hash') ~ '^[a-f0-9]{64}$')
     -- 원본·좌표·경로는 받지 않음
     and not (p ?| array['file', 'gpx', 'points', 'route', 'polyline', 'track', 'coords', 'lat', 'lon', 'file_name']);
$$;
revoke all on function runningbom_private.run_input_ok(jsonb) from public, anon, authenticated;

-- 1. 달린 기록 적기(손으로 · 파일 요약). 돌려주는 값: { id, duplicate, session_done }
--    p = { id?(멱등 열쇠, uuid), kind?, completed_at, duration_sec, distance_km?, feel?, note?, title?, place_id?,
--          plan_session_id?(이 날 훈련을 끝냄으로), source?('SELF_LOGGED'|'FILE_IMPORT'),
--          avg_hr?, max_hr?, elevation_gain_m?, cadence_spm?, file_kind?, import_hash? }
create or replace function public.log_run(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_id uuid; v_source text := coalesce(p->>'source', 'SELF_LOGGED');
  v_at timestamptz; v_sec integer; v_km numeric; v_session uuid; v_existing uuid; v_today integer; v_done boolean := false;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p is null or not runningbom_private.run_input_ok(p) or v_source not in ('SELF_LOGGED', 'FILE_IMPORT')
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
    duration_sec, avg_pace_sec, feel, note, title, plan_session_id, place_id, avg_hr, max_hr, elevation_gain_m, cadence_spm, file_kind, import_hash)
  values (v_id, v_uid, v_id, coalesce(p->>'kind', 'run'), greatest(1, least(1440, round(v_sec / 60.0)::integer)), v_km, v_source, v_at, 'Asia/Seoul', now(),
    v_sec, case when v_km is not null and v_km >= 0.1 then least(3600, greatest(60, round(v_sec / v_km)::integer)) end,
    (p->>'feel')::smallint, nullif(trim(p->>'note'), ''), nullif(trim(p->>'title'), ''), v_session, p->>'place_id',
    (p->>'avg_hr')::smallint, (p->>'max_hr')::smallint, (p->>'elevation_gain_m')::integer, (p->>'cadence_spm')::smallint, p->>'file_kind', p->>'import_hash');

  if v_session is not null then
    update public.plan_sessions set status = 'done', activity_id = v_id, done_at = now(), updated_at = now()
     where id = v_session and status = 'planned';
    v_done := found;
  end if;
  return jsonb_build_object('id', v_id, 'duplicate', false, 'session_done', v_done);
end $$;
revoke all on function public.log_run(jsonb) from public, anon, authenticated;
grant execute on function public.log_run(jsonb) to authenticated;

-- 2. 고치기(느낌·한 줄·제목·장소·거리·시간). 내가 적은 것(SELF_LOGGED·FILE_IMPORT)만.
create or replace function public.update_run(p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r record; v_sec integer; v_km numeric;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p is null or not runningbom_private.run_input_ok(p) or p ?| array['source', 'import_hash', 'file_kind', 'plan_session_id', 'id', 'completed_at'] then
    perform runningbom_private.fail('INVALID_INPUT', '고칠 칸 확인');
  end if;
  select * into r from public.activities where id = p_id and user_id = v_uid and source in ('SELF_LOGGED', 'FILE_IMPORT') for update;
  if not found then perform runningbom_private.fail('NOT_FOUND', '기록 없음'); end if;
  v_sec := coalesce((p->>'duration_sec')::integer, r.duration_sec, r.duration_minutes * 60);
  v_km := case when p ? 'distance_km' then (p->>'distance_km')::numeric else r.distance_km end;
  if v_sec not between 60 and 86400 or (v_km is not null and v_km > 300) then perform runningbom_private.fail('INVALID_INPUT', '거리·시간 확인'); end if;
  update public.activities set
    kind = coalesce(p->>'kind', kind),
    duration_sec = v_sec, duration_minutes = greatest(1, least(1440, round(v_sec / 60.0)::integer)), distance_km = v_km,
    avg_pace_sec = case when v_km is not null and v_km >= 0.1 then least(3600, greatest(60, round(v_sec / v_km)::integer)) end,
    feel = case when p ? 'feel' then (p->>'feel')::smallint else feel end,
    note = case when p ? 'note' then nullif(trim(p->>'note'), '') else note end,
    title = case when p ? 'title' then nullif(trim(p->>'title'), '') else title end,
    place_id = case when p ? 'place_id' then p->>'place_id' else place_id end,
    avg_hr = case when p ? 'avg_hr' then (p->>'avg_hr')::smallint else avg_hr end,
    max_hr = case when p ? 'max_hr' then (p->>'max_hr')::smallint else max_hr end,
    elevation_gain_m = case when p ? 'elevation_gain_m' then (p->>'elevation_gain_m')::integer else elevation_gain_m end,
    cadence_spm = case when p ? 'cadence_spm' then (p->>'cadence_spm')::smallint else cadence_spm end,
    updated_at = now()
  where id = r.id;
  return jsonb_build_object('id', r.id);
end $$;
revoke all on function public.update_run(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.update_run(uuid, jsonb) to authenticated;

-- 3. 지우기(내가 적은 것만). 이 기록으로 끝냄 처리한 플랜 줄은 예정으로 돌아감.
create or replace function public.delete_run(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_reopened integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.activities where id = p_id and user_id = v_uid and source in ('SELF_LOGGED', 'FILE_IMPORT')) then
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
