-- =====================================================================================
-- v2s_log_run_app(앱 기록 요약 올리기) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_log_run_app'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212110000 까지).
-- 번호: 1 넓히기만(옛 줄 · 옛 출처 그대로) · 2 앱 타이머 · 3 헬스 커넥트 · 4 심박은 기기에만 · 5 블록 결과 · 6 지우기 · 7 권한
-- =====================================================================================
begin;

create function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_code in sqlerrm) = 0 and sqlstate <> p_code then
      raise exception 'FAIL: % → 기대 %, 실제 % (%)', p_sql, p_code, sqlerrm, sqlstate;
    end if;
    raise notice 'PASS: % → %', left(p_sql, 90), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
-- 앱 기록 한 줄(사이트 lib/records/upload.ts appRunInput 모양)
create function pg_temp.app(p_id text, p_source text, p_extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'source', p_source, 'kind', 'run', 'completed_at', now() - interval '1 hour', 'duration_sec', 1800, 'distance_km', 5.01) || p_extra $$;
create function pg_temp.blocks(p_n integer default 3) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('id', 'b' || i, 'kind', (array['warmup', 'run', 'cooldown'])[1 + (i - 1) % 3], 'planned_sec', 600, 'actual_sec', 590 + i, 'done', i < p_n)) from generate_series(1, p_n) i $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('00000000-0000-4000-8000-0000000000a1'::uuid), ('00000000-0000-4000-8000-0000000000b1'::uuid)) t(id) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'logrun-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
  end loop;
  -- 옛 줄(앱 0.23.8 의 HEALTH_LINKED · 심박 있음)이 있어도 새 규칙에 걸리지 않음
  insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, distance_km, source, completed_at, client_created_at, avg_hr, max_hr)
  values ('00000000-0000-4000-8000-00000000f001', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000f001', 'recovery', 30, 4, 'HEALTH_LINKED',
          now() - interval '3 days', now(), 140, 170);

  -- 1. 넓히기만
  perform pg_temp.ok((select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.activities'::regclass and conname = 'activities_source_check')
                       ~ 'COACH_COMPLETED.*HEALTH_LINKED.*SELF_LOGGED.*CREW_ATTENDANCE.*FILE_IMPORT.*APP_TIMER.*HEALTH_CONNECT', '1 source = 옛 5개 + 새 2개');
  perform pg_temp.ok((select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.activities'::regclass and conname = 'activities_kind_check')
                       ~ 'run.*walk.*recovery.*strength.*warmup.*cooldown.*drill.*mixed', '1 kind = 옛 3개 + 새 5개');
  perform pg_temp.ok((select count(*) from pg_constraint where conrelid = 'public.activities'::regclass and contype = 'c'
                        and conkey = array[(select attnum from pg_attribute where attrelid = 'public.activities'::regclass and attname = 'kind')]::smallint[]) = 1,
                     '1 kind CHECK 는 하나(옛 것이 남아 새 값을 막지 않음)');
  perform pg_temp.ok(not exists (select 1 from pg_constraint where conrelid = 'public.activities'::regclass and contype = 'c' and not convalidated), '1 CHECK 모두 확인됨(VALIDATE)');
  perform pg_temp.ok((select avg_hr = 140 and max_hr = 170 and source = 'HEALTH_LINKED' from public.activities where id = '00000000-0000-4000-8000-00000000f001'),
                     '1 옛 HEALTH_LINKED 줄 · 심박 그대로');
  perform pg_temp.ok(exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'activities' and column_name = 'block_results' and data_type = 'jsonb' and is_nullable = 'YES'),
                     '1 block_results jsonb 열(없어도 됨)');
end $$;

select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  -- 1. 옛 앱 0.23.8 길: 표에 SELF_LOGGED 직접 쓰기 · 고치기 · 지우기 그대로(열 CHECK 함수 권한에 막히지 않음)
  insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, distance_km, source, completed_at, client_created_at)
  values ('00000000-0000-4000-8000-00000000f002', auth.uid(), '00000000-0000-4000-8000-00000000f002', 'run', 30, 5, 'SELF_LOGGED', now() - interval '4 hours', now());
  update public.activities set distance_km = 5.2 where id = '00000000-0000-4000-8000-00000000f002';
  perform pg_temp.ok((select distance_km = 5.2 from public.activities where id = '00000000-0000-4000-8000-00000000f002'), '1 옛 앱 직접 쓰기 · 고치기 그대로');
  delete from public.activities where id = '00000000-0000-4000-8000-00000000f002';
  perform pg_temp.expect_error($q$insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, source, completed_at, client_created_at)
    values ('00000000-0000-4000-8000-00000000f003', auth.uid(), '00000000-0000-4000-8000-00000000f003', 'run', 30, 'APP_TIMER', now(), now())$q$, '42501');
  -- 1. 옛 출처는 옛 동작 그대로
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '5 hours', 'duration_sec', 1500, 'distance_km', 4, 'avg_hr', 150, 'max_hr', 172));
  perform pg_temp.ok((select source = 'SELF_LOGGED' and avg_hr = 150 and max_hr = 172 and block_results is null from public.activities where id = (j->>'id')::uuid),
                     '1 손 기록: 심박 그대로 받음(옛 동작)');
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '6 hours', 'duration_sec', 1500, 'block_results', pg_temp.blocks()));
  perform pg_temp.ok((select block_results is null from public.activities where id = (j->>'id')::uuid), '1 손 기록: block_results 는 옛것처럼 무시');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', jsonb_build_object('completed_at', now(), 'duration_sec', 600, 'kind', 'strength')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', jsonb_build_object('completed_at', now(), 'duration_sec', 600, 'kind', 'mixed', 'source', 'FILE_IMPORT', 'import_hash', repeat('c', 64))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', jsonb_build_object('completed_at', now(), 'duration_sec', 600, 'source', 'HEALTH_LINKED')), 'INVALID_INPUT');

  -- 2. 앱 타이머
  j := public.log_run(pg_temp.app('11111111-1111-4111-8111-111111111111', 'APP_TIMER', jsonb_build_object('cadence_spm', 172, 'title', '템포런 30분')));
  perform pg_temp.ok(not (j->>'duplicate')::boolean and (select source = 'APP_TIMER' and kind = 'run' and distance_km = 5.01 and duration_sec = 1800 and cadence_spm = 172
                                                          from public.activities where id = (j->>'id')::uuid), '2 앱 타이머 기록 들어감');
  j := public.log_run(pg_temp.app('11111111-1111-4111-8111-111111111111', 'APP_TIMER'));
  perform pg_temp.ok((j->>'duplicate')::boolean and (select count(*) from public.activities where source = 'APP_TIMER') = 1, '2 다시 보내도 한 줄(id)');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('11111111-1111-4111-8111-111111111111', 'APP_TIMER') - 'id'), 'INVALID_INPUT');
  perform pg_temp.ok((public.log_run(pg_temp.app('22222222-2222-4222-8222-000000000001', 'APP_TIMER', '{"kind":"strength","distance_km":0,"duration_sec":900}'))->>'id') is not null
                     and (public.log_run(pg_temp.app('22222222-2222-4222-8222-000000000002', 'APP_TIMER', '{"kind":"warmup","duration_sec":600}'))->>'id') is not null
                     and (public.log_run(pg_temp.app('22222222-2222-4222-8222-000000000003', 'APP_TIMER', '{"kind":"cooldown","duration_sec":600}'))->>'id') is not null
                     and (public.log_run(pg_temp.app('22222222-2222-4222-8222-000000000004', 'APP_TIMER', '{"kind":"drill","duration_sec":600}'))->>'id') is not null,
                     '2 새 kind: strength · warmup · cooldown · drill');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('22222222-2222-4222-8222-000000000005', 'APP_TIMER', '{"kind":"swim"}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('22222222-2222-4222-8222-000000000006', 'APP_TIMER', '{"kind":"mixed"}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('22222222-2222-4222-8222-000000000007', 'APP_TIMER', '{"lat":37.5,"lon":127}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('22222222-2222-4222-8222-000000000008', 'APP_TIMER', jsonb_build_object('import_hash', repeat('d', 64)))), 'INVALID_INPUT');

  -- 3. 헬스 커넥트(워치)
  j := public.log_run(pg_temp.app('33333333-3333-4333-8333-333333333333', 'HEALTH_CONNECT', '{"kind":"walk","distance_km":0,"duration_sec":1200,"cadence_spm":110}'));
  perform pg_temp.ok((select source = 'HEALTH_CONNECT' and kind = 'walk' and distance_km = 0 and avg_hr is null and max_hr is null from public.activities where id = (j->>'id')::uuid),
                     '3 헬스 커넥트 걷기(거리 0) 들어감');

  -- 4. 심박은 기기에만
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('44444444-4444-4444-8444-000000000001', 'HEALTH_CONNECT', '{"avg_hr":150}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('44444444-4444-4444-8444-000000000002', 'APP_TIMER', '{"max_hr":180}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('44444444-4444-4444-8444-000000000003', 'HEALTH_CONNECT', '{"hrAvg":150}')), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('44444444-4444-4444-8444-000000000004', 'HEALTH_CONNECT', '{"heart_rate":150}')), 'INVALID_INPUT');
  perform pg_temp.ok(not exists (select 1 from public.activities where id::text like '44444444%'), '4 심박 실린 앱 기록은 한 줄도 안 들어감');

  -- 5. 블록 결과
  j := public.log_run(pg_temp.app('55555555-5555-4555-8555-000000000001', 'APP_TIMER', jsonb_build_object('kind', 'mixed', 'duration_sec', 1800, 'block_results', pg_temp.blocks(3))));
  perform pg_temp.ok((select kind = 'mixed' and jsonb_array_length(block_results) = 3 and block_results->0->>'id' = 'b1' and (block_results->2->>'done')::boolean = false
                        from public.activities where id = (j->>'id')::uuid), '5 mixed + 블록 결과 3개 저장');
  perform pg_temp.ok((public.log_run(pg_temp.app('55555555-5555-4555-8555-000000000002', 'APP_TIMER', jsonb_build_object('block_results', pg_temp.blocks(1))))->>'id') is not null,
                     '5 한 블록 결과도 받음');
  perform pg_temp.ok((public.log_run(pg_temp.app('55555555-5555-4555-8555-000000000003', 'APP_TIMER', jsonb_build_object('block_results', pg_temp.blocks(20))))->>'id') is not null,
                     '5 20개까지 받음');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000010', 'APP_TIMER', jsonb_build_object('block_results', pg_temp.blocks(21)))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000011', 'APP_TIMER', jsonb_build_object('block_results', '[]'::jsonb))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000012', 'APP_TIMER', jsonb_build_object('block_results', '{"id":"b1"}'::jsonb))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000013', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 600, 'actual_sec', 600, 'done', true, 'hr', 150))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000014', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 600, 'actual_sec', 600))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000015', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'swim', 'planned_sec', 600, 'actual_sec', 600, 'done', true))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000016', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 12.5, 'actual_sec', 600, 'done', true))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000017', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 600, 'actual_sec', -1, 'done', true))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000018', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 600, 'actual_sec', 600, 'done', 'yes'))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000019', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', 'b1', 'kind', 'run', 'planned_sec', 600, 'actual_sec', 600, 'done', true), jsonb_build_object('id', 'b1', 'kind', 'walk', 'planned_sec', 60, 'actual_sec', 60, 'done', true))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('55555555-5555-4555-8555-000000000020', 'APP_TIMER', jsonb_build_object('block_results',
    jsonb_build_array(jsonb_build_object('id', repeat('x', 65), 'kind', 'run', 'planned_sec', 600, 'actual_sec', 600, 'done', true))))), 'INVALID_INPUT');

  -- 6. 지우기: 내가 올린 앱 기록은 지울 수 있음, 옛 HEALTH_LINKED 는 옛것처럼 못 지움
  j := public.delete_run('33333333-3333-4333-8333-333333333333');
  perform pg_temp.ok(not exists (select 1 from public.activities where id = '33333333-3333-4333-8333-333333333333'), '6 앱 기록 지우기');
  perform pg_temp.expect_error($q$select public.delete_run('00000000-0000-4000-8000-00000000f001')$q$, 'NOT_FOUND');
end $$;
reset role;

-- 4. 함수를 거치지 않아도 새 출처 줄에는 심박이 못 들어감(CHECK) — 옛 출처는 그대로
do $$ begin
  perform pg_temp.expect_error($q$update public.activities set avg_hr = 150 where id = '11111111-1111-4111-8111-111111111111'$q$, '23514');
  perform pg_temp.expect_error($q$update public.activities set block_results = '[{"id":"b1"}]' where id = '11111111-1111-4111-8111-111111111111'$q$, '23514');
  update public.activities set avg_hr = 141 where id = '00000000-0000-4000-8000-00000000f001';
  perform pg_temp.ok((select avg_hr from public.activities where id = '00000000-0000-4000-8000-00000000f001') = 141, '4 옛 출처 줄은 심박 고치기 그대로');
end $$;

-- 남의 열쇠 · 남의 기록
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.log_run(%L::jsonb)', pg_temp.app('11111111-1111-4111-8111-111111111111', 'APP_TIMER')), 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.delete_run('11111111-1111-4111-8111-111111111111')$q$, 'NOT_FOUND');
end $$;
reset role;

-- 7. 권한: 새 검사 함수는 밖에서 못 부름 · 손님은 log_run 못 부름
do $$ begin
  perform pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.app_run_input_ok(jsonb)', 'execute')
                     and not has_function_privilege('anon', 'runningbom_private.block_results_ok(jsonb)', 'execute')
                     and not has_function_privilege('anon', 'public.log_run(jsonb)', 'execute')
                     and has_function_privilege('authenticated', 'public.log_run(jsonb)', 'execute'), '7 권한');
end $$;

do $$ begin raise notice 'ALL PASS — v2s_log_run_app'; end $$;
rollback;
