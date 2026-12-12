-- 되돌리기: 20261212110000_v2s_log_run_app.sql — 앱 기록 받기를 끄고 함수 · 규칙을 바탕(20261210090300)으로 돌림. 자료는 지우지 않음.
--   · log_run · delete_run → 20261210090300 과 같은 글(아래는 그 파일에서 그대로 옮김). app_run_input_ok 지움.
--   · source · kind CHECK → 옛 목록으로 다시 만듦. 다만 NOT VALID: 앞으로 쓰는 줄은 옛 규칙으로 막고,
--     이미 올라온 앱 기록 줄(APP_TIMER · HEALTH_CONNECT · 새 kind)은 지우거나 바꾸지 않고 남김(검사만 건너뜀).
--     그 줄을 고치는(update) 길은 바탕에 없음(update_run 은 SELF_LOGGED · FILE_IMPORT 만). 지우기(delete)는 CHECK 와 상관없음.
--   · activities_app_no_hr_check 지움(새 출처를 더는 받지 않으므로 할 일 없음 · 지워도 자료 그대로).
--   · block_results 열 · 그 CHECK · block_results_ok 는 남김(안에 든 자료를 지키려고. 옛 함수는 이 열을 모름 → 영향 없음).
begin;

drop function if exists runningbom_private.app_run_input_ok(jsonb);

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

alter table public.activities drop constraint if exists activities_app_no_hr_check;
alter table public.activities drop constraint if exists activities_source_check;
alter table public.activities add constraint activities_source_check
  check (source in ('COACH_COMPLETED', 'HEALTH_LINKED', 'SELF_LOGGED', 'CREW_ATTENDANCE', 'FILE_IMPORT')) not valid;
alter table public.activities drop constraint if exists activities_kind_check;
alter table public.activities add constraint activities_kind_check
  check (kind in ('run', 'walk', 'recovery')) not valid;

commit;
-- 완전히(앱 기록 줄을 없애고 옛 규칙을 모든 줄에 다시 확인 — 자료가 사라지므로 백업 먼저, 피리님 확인 뒤에만):
--   delete from public.activities where source in ('APP_TIMER', 'HEALTH_CONNECT');
--   alter table public.activities validate constraint activities_source_check;
--   alter table public.activities validate constraint activities_kind_check;
--   alter table public.activities drop constraint if exists activities_block_results_check;
--   alter table public.activities drop column if exists block_results;
--   drop function if exists runningbom_private.block_results_ok(jsonb);
