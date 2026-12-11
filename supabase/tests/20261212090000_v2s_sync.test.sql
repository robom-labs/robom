-- =====================================================================================
-- v2s_sync(⑱ 맞추기) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_sync'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212090000 까지).
-- 사람: A …a1 · B …b1(다른 회원) · 손님(anon)
-- 번호: 0 스위치 기본값 · 1 옛 것 그대로 · 2 블록 줄 · 3 두 기기 동시 고침 · 4 가져오기 · 5 내 것 · 6 즐겨찾기
--       7 설정 · 8 이어 하기 · 9 합친 기록 · 10 권한
-- 한 거래 안이라 now() 가 멈춰 있음 → 기기 시각은 pg_temp.ms(앞뒤 ms) 로 만듦.
-- =====================================================================================
begin;

create temp table ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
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
create function pg_temp.ms(p_offset bigint default 0) returns bigint language sql as $$ select (extract(epoch from now()) * 1000)::bigint + p_offset $$;
create function pg_temp.d(p_days integer default 0) returns text language sql as $$ select (((now() at time zone 'Asia/Seoul')::date) + p_days)::text $$;
-- 블록 하나 · 블록 줄 하나(lib/blocks/types.ts 의 Block · BlockLine 모양)
create function pg_temp.blk(p_id text, p_kind text, p_min integer default 10) returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'kind', p_kind, 'title', p_kind, 'min', p_min) ||
    case when p_kind in ('run', 'walk') then jsonb_build_object('workout', jsonb_build_object('mode', p_kind, 'kind', 'easy', 'min', p_min, 'source', 'fit',
           'steps', jsonb_build_array(jsonb_build_object('kind', 'main', 'min', p_min, 'effort', 'easy', 'rest', jsonb_build_object('kind', 'jog', 'min', 1, 'effort', 'rest')))))
         when p_kind in ('warmup', 'strength', 'cooldown', 'drill') then jsonb_build_object('moves', jsonb_build_array(jsonb_build_object('moveId', 'squat', 'reps', 10, 'sets', 2, 'restSec', 30)))
         else '{}'::jsonb end $$;
create function pg_temp.line(p_id text, p_date text, p_ms bigint, p_blocks jsonb, p_extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'date', p_date, 'slot', null, 'blocks', p_blocks, 'schema_version', 1, 'client_ms', p_ms) || p_extra $$;
create function pg_temp.put1(p jsonb) returns jsonb language sql as $$ select public.sync_put_lines(jsonb_build_array(p)) -> 'results' -> 0 $$;
create function pg_temp.row(p_user uuid, p_id text) returns public.sync_lines language sql as $$ select * from public.sync_lines where user_id = p_user and id = p_id $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('00000000-0000-4000-8000-0000000000a1'::uuid), ('00000000-0000-4000-8000-0000000000b1'::uuid)) t(id) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'sync-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
  end loop;

  -- 0. 스위치 기본값
  perform pg_temp.ok((select not enabled from public.feature_flags where key = 'sync.limits'), '0 sync.limits 기본 꺼짐');
  perform pg_temp.ok(runningbom_private.sync_limit('lines_per_day') = 2 and runningbom_private.sync_limit('blocks_per_line') = 12
                     and runningbom_private.sync_limit('line_bytes') = 16384 and runningbom_private.sync_limit('max_depth') = 10
                     and runningbom_private.sync_limit('routines') = 50 and runningbom_private.sync_limit('workouts') = 50
                     and runningbom_private.sync_limit('favorites') = 500 and runningbom_private.sync_limit('batch') = 31
                     and runningbom_private.sync_limit('merge_gap_sec') = 600 and runningbom_private.sync_limit('merge_overlap_pct') = 70,
                     '0 꺼짐 = 기본 한도');
  update public.feature_flags set payload = payload || '{"lines_per_day":99}' where key = 'sync.limits';
  perform pg_temp.ok(runningbom_private.sync_limit('lines_per_day') = 2, '0 꺼져 있으면 payload 를 바꿔도 기본값');
  update public.feature_flags set enabled = true where key = 'sync.limits';
  perform pg_temp.ok(runningbom_private.sync_limit('lines_per_day') = 6, '0 켜짐: payload 99 → 위 한도 6 으로 자름');
  update public.feature_flags set payload = payload || '{"lines_per_day":"x"}' where key = 'sync.limits';
  perform pg_temp.ok(runningbom_private.sync_limit('lines_per_day') = 2, '0 켜짐: 숫자 아님 → 기본값');
  update public.feature_flags set payload = payload || '{"lines_per_day":2}', enabled = false where key = 'sync.limits';
  begin
    perform runningbom_private.sync_limit('no_such');
    raise exception 'FAIL: 모르는 한도 이름이 통과';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: 0 모르는 한도 이름은 오류';
  end;

  -- 1. 옛 것 그대로
  perform pg_temp.ok((select pg_get_constraintdef(c.oid) like '%race%shoe%' and pg_get_constraintdef(c.oid) not like '%course%'
                        from pg_constraint c where c.conrelid = 'public.saved_items'::regclass and c.contype = 'c'), '1 saved_items 종류(race · shoe) 그대로');
  perform pg_temp.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name in ('activities', 'saved_items', 'user_settings', 'plans', 'plan_sessions')
                                   and column_name ~ '(sync|merge|rev$|client_ms|prev$)'), '1 있던 표에 새 칸 없음');
  perform pg_temp.ok(not exists (select 1 from information_schema.columns where table_schema = 'public'
                                   and table_name in ('sync_lines', 'sync_items', 'sync_favorites', 'sync_settings', 'sync_resume', 'run_merges', 'sync_rest_days')
                                   and column_name ~ '(weight|height|age|birth|hr|heart|lat|lon|lng|gps|route|polyline|track|coord)'),
                     '1 새 표에 몸 자료 · 위치 칸 없음');
end $$;

select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform public.runningbom_set_saved_items('race', array['seoul-marathon']);
  perform pg_temp.ok((select count(*) from public.saved_items where kind = 'race') = 1, '1 옛 저장(runningbom_set_saved_items) 그대로 돎');
  perform pg_temp.expect_error($q$select public.runningbom_set_saved_items('course', array['x'])$q$, 'Invalid saved item list');
end $$;

-- ===== 2. 블록 줄 =====
do $$ declare j jsonb; r public.sync_lines; v_blocks jsonb; begin
  v_blocks := jsonb_build_array(pg_temp.blk('b1', 'warmup', 8), pg_temp.blk('b2', 'run', 30), pg_temp.blk('b3', 'strength', 15), pg_temp.blk('b4', 'cooldown', 5));
  j := pg_temp.put1(pg_temp.line('L1', pg_temp.d(0), pg_temp.ms(-60000), v_blocks, '{"slot":"am","name":"평일 아침"}'));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'L1');
  perform pg_temp.ok((j->>'applied')::boolean and r.rev = 1 and r.prev is null and r.slot = 'am' and r.blocks = v_blocks and r.name = '평일 아침',
                     '2 새 줄: 블록 4개 순서 그대로 · rev 1');
  j := pg_temp.put1(pg_temp.line('L1', pg_temp.d(0), pg_temp.ms(-59000), v_blocks, '{"slot":"am","name":"평일 아침"}'));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'L1');
  perform pg_temp.ok((j->>'applied')::boolean and r.rev = 1 and r.prev is null, '2 같은 내용 다시 저장 → rev · 되돌리기 한 벌 그대로');
  -- 순서 바꾸기(근력 먼저 — 막지 않음)
  j := pg_temp.put1(pg_temp.line('L1', pg_temp.d(0), pg_temp.ms(-58000),
         jsonb_build_array(pg_temp.blk('b3', 'strength', 15), pg_temp.blk('b1', 'warmup', 8), pg_temp.blk('b2', 'run', 30), pg_temp.blk('b4', 'cooldown', 5)), '{"slot":"am","name":"평일 아침"}'));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'L1');
  perform pg_temp.ok(r.rev = 2 and r.blocks->0->>'kind' = 'strength' and r.prev->'blocks' = v_blocks, '2 순서 바꿈 → rev 2 · 앞 한 벌 보관');
  -- 저녁 줄 하나 더(하루 2줄)
  j := pg_temp.put1(pg_temp.line('L2', pg_temp.d(0), pg_temp.ms(-58000), jsonb_build_array(pg_temp.blk('c1', 'walk', 20)), '{"slot":"pm","seq":1}'));
  perform pg_temp.ok((j->>'applied')::boolean, '2 같은 날 저녁 줄');
  -- 하루 3번째 줄 → 한 덩어리 전체가 되돌려짐(같이 보낸 다른 날 줄도 안 들어감)
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(
            pg_temp.line('L9', pg_temp.d(1), pg_temp.ms(-1000), jsonb_build_array(pg_temp.blk('x', 'rest', 5))),
            pg_temp.line('L3', pg_temp.d(0), pg_temp.ms(-1000), jsonb_build_array(pg_temp.blk('x', 'rest', 5)))
          )), 'SYNC_DAY_FULL');
  perform pg_temp.ok(pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'L9') is null, '2 하루 한도에 걸리면 같이 보낸 줄도 안 들어감');
  -- 경계값
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(2), pg_temp.ms(), jsonb_build_array(jsonb_build_object('id', 'z', 'kind', 'swim', 'min', 10))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(2), pg_temp.ms(), jsonb_build_array(jsonb_build_object('kind', 'run'))))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(2), pg_temp.ms(), '{}'::jsonb))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('bad id!', pg_temp.d(2), pg_temp.ms(), '[]'::jsonb))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(2), pg_temp.ms(), '[]'::jsonb, '{"slot":"noon"}'))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(2), pg_temp.ms(), '[]'::jsonb, '{"seq":10}'))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', '2026-02-30', pg_temp.ms(), '[]'::jsonb))), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(401), pg_temp.ms(), '[]'::jsonb))), 'SYNC_DATE_RANGE');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L4', pg_temp.d(-401), pg_temp.ms(), '[]'::jsonb))), 'SYNC_DATE_RANGE');
  perform pg_temp.ok((pg_temp.put1(pg_temp.line('L4', pg_temp.d(400), pg_temp.ms(), '[]'::jsonb))->>'applied')::boolean, '2 날짜 경계 +400일 통과 · 빈 줄 통과');
  perform pg_temp.ok((pg_temp.put1(pg_temp.line('L5', pg_temp.d(0 - 400), pg_temp.ms(),
            (select jsonb_agg(pg_temp.blk('k' || g, 'rest', 1)) from generate_series(1, 12) g)))->>'applied')::boolean, '2 블록 12개(한도) 통과 · −400일 통과');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            (select jsonb_agg(pg_temp.blk('k' || g, 'rest', 1)) from generate_series(1, 13) g)))), 'SYNC_TOO_MANY_BLOCKS');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || jsonb_build_object('note', repeat('가', 6000)))))), 'SYNC_TOO_BIG');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || '{"x":{"x":{"x":{"x":{"x":{"x":{"x":{"x":{"x":1}}}}}}}}}'::jsonb)))), 'SYNC_TOO_DEEP');
  -- 몸 자료 · 위치는 어느 깊이에 있어도 안 받음
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || '{"workout":{"mode":"run","me":{"weightKg":70}}}'::jsonb)))), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || '{"hr_max":190}'::jsonb)))), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || '{"polyline":"abc"}'::jsonb)))), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', jsonb_build_array(pg_temp.line('L6', pg_temp.d(3), pg_temp.ms(),
            jsonb_build_array(pg_temp.blk('a', 'run') || '{"points":[{"lat":37.5,"lon":126.9}]}'::jsonb)))), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_lines(%L::jsonb)', (select jsonb_agg(pg_temp.line('M' || g, pg_temp.d(g), pg_temp.ms(), '[]'::jsonb)) from generate_series(1, 32) g)), 'SYNC_BATCH_LIMIT');
  perform pg_temp.expect_error($q$select public.sync_put_lines('[]'::jsonb)$q$, 'INVALID_INPUT');
  perform pg_temp.ok(not exists (select 1 from public.sync_lines where id = 'L6'), '2 걸린 줄은 하나도 안 남음');
  -- 끌어서 날 옮기기 = 두 줄 한 번에(옮긴 줄 + 빈 원래 자리)
  j := public.sync_put_lines(jsonb_build_array(
         pg_temp.line('L2', pg_temp.d(1), pg_temp.ms(-50000), jsonb_build_array(pg_temp.blk('c1', 'walk', 20)), '{"slot":"pm","seq":1}'),
         pg_temp.line('L7', pg_temp.d(0), pg_temp.ms(-50000), jsonb_build_array(pg_temp.blk('d1', 'rest', 5)))));
  perform pg_temp.ok(jsonb_array_length(j->'results') = 2 and (pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'L2')).on_date = pg_temp.d(1)::date,
                     '2 두 줄 한 번에(날 옮김 + 새 줄)');
end $$;

-- ===== 3. 두 기기 동시 고침: 나중 것이 남고 · 되돌리기 1단계 =====
do $$ declare j jsonb; r public.sync_lines; v_pc jsonb; v_phone jsonb; begin
  v_pc := jsonb_build_array(pg_temp.blk('p1', 'run', 40));
  v_phone := jsonb_build_array(pg_temp.blk('q1', 'walk', 30), pg_temp.blk('q2', 'cooldown', 5));
  perform pg_temp.put1(pg_temp.line('S1', pg_temp.d(5), pg_temp.ms(-30000), jsonb_build_array(pg_temp.blk('o1', 'rest', 5))));
  -- PC 가 20초 전에 고침, 폰이 10초 전에 고침 → 폰이 남음
  perform pg_temp.put1(pg_temp.line('S1', pg_temp.d(5), pg_temp.ms(-20000), v_pc));
  j := pg_temp.put1(pg_temp.line('S1', pg_temp.d(5), pg_temp.ms(-10000), v_phone));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'S1');
  perform pg_temp.ok((j->>'applied')::boolean and r.blocks = v_phone and r.rev = 3 and r.prev->'blocks' = v_pc, '3 나중 고침(폰)이 남음 · 앞 한 벌 = PC 것');
  -- 끊겼던 PC 의 옛 고침(15초 전)이 늦게 도착 → 안 들어감 · 서버 줄을 돌려줌
  j := pg_temp.put1(pg_temp.line('S1', pg_temp.d(5), pg_temp.ms(-15000), jsonb_build_array(pg_temp.blk('late', 'run', 50))));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'S1');
  perform pg_temp.ok(not (j->>'applied')::boolean and j->'line'->'blocks' = v_phone and (j->'line'->>'rev')::integer = 3 and r.blocks = v_phone and r.rev = 3,
                     '3 늦게 온 옛 고침은 버림 + 서버 줄(rev 3)을 돌려줌');
  -- 시계가 1시간 빠른 기기 → 서버 시각 + 5초로 자름(늘 이기지 않음)
  perform pg_temp.put1(pg_temp.line('S2', pg_temp.d(6), pg_temp.ms(3600000), jsonb_build_array(pg_temp.blk('f', 'rest', 5))));
  perform pg_temp.ok((pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'S2')).client_ms = pg_temp.ms(5000), '3 미래 시각은 서버 + 5초로 자름');
  perform pg_temp.ok((pg_temp.put1(pg_temp.line('S2', pg_temp.d(6), pg_temp.ms(5000), jsonb_build_array(pg_temp.blk('g', 'rest', 6))))->>'applied')::boolean,
                     '3 자른 시각과 같은 시각의 고침은 들어감(같으면 나중 것)');
  -- 되돌리기: 폰 → PC 것, 한 번 더 → 폰 것(다시 하기)
  j := public.sync_revert_line('S1');
  perform pg_temp.ok(j->'blocks' = v_pc and (j->>'rev')::integer = 4 and (j->>'can_revert')::boolean, '3 되돌리기 → PC 것 · rev 4');
  perform pg_temp.ok((pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'S1')).client_ms >= pg_temp.ms(), '3 되돌린 것은 지금 시각(옛 고침에 안 밀림)');
  j := pg_temp.put1(pg_temp.line('S1', pg_temp.d(5), pg_temp.ms(-5000), v_phone));
  perform pg_temp.ok(not (j->>'applied')::boolean, '3 되돌린 뒤 늦게 온 옛 고침은 버림');
  j := public.sync_revert_line('S1');
  perform pg_temp.ok(j->'blocks' = v_phone and (j->>'rev')::integer = 5, '3 한 번 더 = 다시 하기(폰 것)');
  -- 지우기 → 되돌리기로 살림
  j := pg_temp.put1(jsonb_build_object('id', 'S1', 'deleted', true, 'client_ms', pg_temp.ms(1000)));
  r := pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'S1');
  perform pg_temp.ok((j->>'applied')::boolean and r.deleted_at is not null and r.blocks = v_phone, '3 지우기 = 지운 표시(자료는 되돌리기용으로 남음)');
  j := public.sync_revert_line('S1');
  perform pg_temp.ok(not (j->>'deleted')::boolean and j->'blocks' = v_phone, '3 지운 것 되돌리기 → 살아남');
  perform pg_temp.expect_error($q$select public.sync_revert_line('L7')$q$, 'NOTHING_TO_REVERT');
  perform pg_temp.expect_error($q$select public.sync_revert_line('nope')$q$, 'NOT_FOUND');
  -- 지운 줄 위로 다시 쓰기(살림) · 없는 줄 지우기는 아무 일 없음
  perform pg_temp.ok((pg_temp.put1(jsonb_build_object('id', 'ghost', 'deleted', true, 'client_ms', pg_temp.ms()))->>'applied')::boolean
                     and pg_temp.row('00000000-0000-4000-8000-0000000000a1', 'ghost') is null, '3 없는 줄 지우기 = 그대로');
end $$;
reset role;

-- B 는 같은 id 를 써도 A 줄과 섞이지 않음
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.put1(pg_temp.line('L1', pg_temp.d(0), pg_temp.ms(), jsonb_build_array(pg_temp.blk('bb', 'walk', 10))));
  perform pg_temp.ok((j->>'applied')::boolean and (j->>'rev')::integer = 1, '3 다른 회원이 같은 id → 자기 줄(rev 1)');
  perform pg_temp.ok((select count(*) from public.sync_lines) = 1, '3 B 는 자기 줄만 보임(RLS)');
  perform pg_temp.expect_error($q$select public.sync_revert_line('S1')$q$, 'NOT_FOUND');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(null)->'lines') = 1, '3 B 가져오기에 A 줄 없음');
end $$;
reset role;

-- ===== 4. 가져오기(이 시각 뒤 바뀐 것만) =====
update public.sync_lines set updated_at = now() - interval '1 hour' where id in ('L1', 'L5') and user_id = '00000000-0000-4000-8000-0000000000a1';
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; v_ids text[]; begin
  j := public.sync_pull(null);
  v_ids := array(select x->>'id' from jsonb_array_elements(j->'lines') x);
  perform pg_temp.ok((j->>'full')::boolean and 'L1' = any(v_ids) and not ('ghost' = any(v_ids)) and (j->>'next_since')::timestamptz < (j->>'now')::timestamptz,
                     '4 처음 가져오기 = 전부(지운 것 빼고) · next_since 는 조금 앞');
  perform pg_temp.put1(jsonb_build_object('id', 'L4', 'deleted', true, 'client_ms', pg_temp.ms()));
  j := public.sync_pull(now() - interval '1 minute');
  v_ids := array(select x->>'id' from jsonb_array_elements(j->'lines') x);
  perform pg_temp.ok(not ('L1' = any(v_ids)) and not ('L5' = any(v_ids)) and 'S1' = any(v_ids) and 'L4' = any(v_ids), '4 since 뒤 바뀐 줄만(1시간 전 줄 빠짐)');
  perform pg_temp.ok((select (x->>'deleted')::boolean and x->'blocks' = '[]'::jsonb from jsonb_array_elements(j->'lines') x where x->>'id' = 'L4'),
                     '4 지운 줄은 deleted 표시로 옴(내용 없이)');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(now())->'lines') = 0, '4 지금 뒤로는 0');
end $$;

-- ===== 5. 내 것(내 하루 저장 · 내 루틴 · 내 훈련) =====
do $$ declare j jsonb; begin
  j := public.sync_put_item(jsonb_build_object('kind', 'day', 'id', 'D1', 'name', '퇴근 런 하루', 'client_ms', pg_temp.ms(-9000),
         'body', jsonb_build_object('blocks', jsonb_build_array(pg_temp.blk('w', 'warmup', 8), pg_temp.blk('r', 'run', 30)))));
  perform pg_temp.ok((j->>'applied')::boolean and (j->'item'->>'rev')::integer = 1, '5 내 하루 저장');
  j := public.sync_put_item(jsonb_build_object('kind', 'routine', 'id', 'R1', 'name', '무릎 지킴', 'client_ms', pg_temp.ms(-9000),
         'body', jsonb_build_object('group', 'strength', 'min', 10, 'moves', jsonb_build_array(jsonb_build_object('moveId', 'bridge', 'reps', 12, 'sets', 2, 'restSec', 30)))));
  perform pg_temp.ok((j->>'applied')::boolean, '5 내 루틴(동작 줄)');
  j := public.sync_put_item(jsonb_build_object('kind', 'workout', 'id', 'W1', 'name', '언덕 6개', 'client_ms', pg_temp.ms(-9000),
         'body', jsonb_build_object('mode', 'run', 'kind', 'interval', 'min', 40, 'source', 'custom', 'steps', '[]'::jsonb)));
  perform pg_temp.ok((j->>'applied')::boolean, '5 내 훈련');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'workout', 'id', 'W2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"mode":"swim"}'::jsonb)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'routine', 'id', 'R2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"moves":[{"reps":3}]}'::jsonb)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'day', 'id', 'D2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"blocks":[{"id":"a","kind":"fly"}]}'::jsonb)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'workout', 'id', 'W2', 'name', repeat('가', 41), 'client_ms', pg_temp.ms(), 'body', '{"mode":"run"}'::jsonb)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'workout', 'id', 'W2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"mode":"run","body_weight":70}'::jsonb)), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'shoe', 'id', 'W2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{}'::jsonb)), 'INVALID_INPUT');
  -- 고침 → 되돌리기 · 늦게 온 옛 고침
  perform public.sync_put_item(jsonb_build_object('kind', 'workout', 'id', 'W1', 'name', '언덕 8개', 'client_ms', pg_temp.ms(-5000), 'body', '{"mode":"run","kind":"interval","min":50}'::jsonb));
  j := public.sync_put_item(jsonb_build_object('kind', 'workout', 'id', 'W1', 'name', '언덕 7개', 'client_ms', pg_temp.ms(-7000), 'body', '{"mode":"run"}'::jsonb));
  perform pg_temp.ok(not (j->>'applied')::boolean and j->'item'->>'name' = '언덕 8개', '5 늦게 온 옛 고침은 버림');
  j := public.sync_revert_item('workout', 'W1');
  perform pg_temp.ok(j->>'name' = '언덕 6개' and (j->>'rev')::integer = 3, '5 되돌리기 → 앞 이름');
  perform pg_temp.expect_error($q$select public.sync_revert_item('routine', 'R1')$q$, 'NOTHING_TO_REVERT');
end $$;
reset role;
update public.feature_flags set enabled = true, payload = payload || '{"routines":2,"workouts":1}' where key = 'sync.limits';
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'routine', 'id', 'R3', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"moves":[]}'::jsonb)), 'SYNC_ITEMS_FULL');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'workout', 'id', 'W3', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"mode":"walk"}'::jsonb)), 'SYNC_ITEMS_FULL');
  perform public.sync_put_item(jsonb_build_object('kind', 'routine', 'id', 'R1', 'deleted', true, 'client_ms', pg_temp.ms()));
  perform pg_temp.ok((public.sync_put_item(jsonb_build_object('kind', 'routine', 'id', 'R3', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"moves":[]}'::jsonb))->>'applied')::boolean,
                     '5 스위치 한도(하루 저장 + 루틴 2): 하나 지우면 다시 넣어짐');
  perform pg_temp.expect_error($q$select public.sync_revert_item('routine', 'R1')$q$, 'SYNC_ITEMS_FULL');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'sync.limits';

-- ===== 6. 즐겨찾기(코스 · 훈련) =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.sync_set_favorite('course', 'hangang-banpo-5k', true);
  perform pg_temp.ok((j->>'on')::boolean, '6 코스 즐겨찾기 켬');
  perform public.sync_set_favorite('course', 'hangang-banpo-5k', true);
  perform pg_temp.ok((select count(*) from public.sync_favorites) = 1, '6 두 번 켜도 한 줄');
  perform public.sync_set_favorite('workout', 'yasso-800', true);
  j := public.sync_set_favorite('course', 'hangang-banpo-5k', false);
  perform pg_temp.ok(not (j->>'on')::boolean, '6 끔');
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(public.sync_pull(null)->'favorites') x where x->>'item_id' = 'hangang-banpo-5k'), '6 처음 가져오기엔 끈 것 없음');
  perform pg_temp.ok(exists (select 1 from jsonb_array_elements(public.sync_pull(now() - interval '1 minute')->'favorites') x
                             where x->>'item_id' = 'hangang-banpo-5k' and not (x->>'on')::boolean), '6 since 가져오기엔 끈 표시로 옴');
  perform pg_temp.expect_error($q$select public.sync_set_favorite('race', 'x', true)$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_set_favorite('course', 'a b', true)$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_set_favorite('course', 'x', null)$q$, 'INVALID_INPUT');
  perform pg_temp.ok((select count(*) from public.saved_items) = 1, '6 옛 saved_items 는 그대로(race 1)');
end $$;
reset role;
update public.feature_flags set enabled = true, payload = payload || '{"favorites":1}' where key = 'sync.limits';
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.sync_set_favorite('course', 'another', true)$q$, 'SYNC_ITEMS_FULL');
  perform pg_temp.ok((public.sync_set_favorite('workout', 'yasso-800', false)->>'on') = 'false', '6 끄기는 한도와 상관없음');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'sync.limits';

-- ===== 7. 운동 쪽 설정 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.sync_put_settings('{"metronome_on":true,"metronome_bpm":180,"auto_blocks":"ask","voice":"minji","fit_level":4}');
  perform pg_temp.ok(j->'settings'->>'metronome_bpm' = '180' and (j->>'rev')::integer = 1, '7 설정 저장');
  j := public.sync_put_settings('{"metronome_walk_bpm":120,"voice":null}');
  perform pg_temp.ok(j->'settings'->>'metronome_bpm' = '180' and not (j->'settings' ? 'voice') and j->'settings'->>'metronome_walk_bpm' = '120' and (j->>'rev')::integer = 2,
                     '7 고친 칸만 · null 은 그 칸 지움');
  j := public.sync_put_settings('{"metronome_bpm":180}');
  perform pg_temp.ok((j->>'rev')::integer = 2, '7 같은 값이면 rev 그대로');
  perform pg_temp.ok((public.sync_put_settings('{"metronome_bpm":150}')->'settings'->>'metronome_bpm') = '150', '7 bpm 150(경계) 통과');
  perform pg_temp.ok((public.sync_put_settings('{"metronome_bpm":220}')->'settings'->>'metronome_bpm') = '220', '7 bpm 220(경계) 통과');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"metronome_bpm":149}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"metronome_bpm":221}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"metronome_bpm":"180"}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"auto_blocks":"sometimes"}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"theme":"dark"}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"weight_kg":70}')$q$, 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"maxHr":190}')$q$, 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{"fit_level":9}')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.sync_put_settings('{}')$q$, 'INVALID_INPUT');
  perform pg_temp.ok(public.sync_pull(null)->'settings'->'settings'->>'auto_blocks' = 'ask', '7 가져오기에 설정');
end $$;

-- ===== 8. 이어 하기 자리 =====
do $$ declare j jsonb; begin
  j := public.sync_put_resume(jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 1, 'step_index', 3, 'sec', 125,
         'summary', '{"left_blocks":2,"left_sec":1500}'::jsonb, 'client_ms', pg_temp.ms(-3000)));
  perform pg_temp.ok((j->>'applied')::boolean and (j->'resume'->>'block_index')::integer = 1 and (j->'resume'->>'sec')::integer = 125, '8 멈춘 자리 저장');
  j := public.sync_put_resume(jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 0, 'step_index', 0, 'sec', 5, 'client_ms', pg_temp.ms(-4000)));
  perform pg_temp.ok(not (j->>'applied')::boolean and (j->'resume'->>'sec')::integer = 125, '8 늦게 온 옛 자리는 버림');
  perform pg_temp.expect_error(format('select public.sync_put_resume(%L::jsonb)', jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 100, 'step_index', 0, 'sec', 0, 'client_ms', pg_temp.ms())), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_resume(%L::jsonb)', jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 0, 'step_index', 0, 'sec', 86401, 'client_ms', pg_temp.ms())), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_put_resume(%L::jsonb)', jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(-8), 'block_index', 0, 'step_index', 0, 'sec', 0, 'client_ms', pg_temp.ms())), 'SYNC_DATE_RANGE');
  perform pg_temp.expect_error(format('select public.sync_put_resume(%L::jsonb)', jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 0, 'step_index', 0, 'sec', 0, 'client_ms', pg_temp.ms(), 'summary', '{"lat":37.5}'::jsonb)), 'BODY_DATA_NOT_STORED');
  perform pg_temp.expect_error(format('select public.sync_put_resume(%L::jsonb)', jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 0, 'step_index', 0, 'sec', 0, 'client_ms', pg_temp.ms(), 'summary', jsonb_build_object('x', repeat('a', 2100)))), 'SYNC_TOO_BIG');
  j := public.sync_clear_resume(pg_temp.ms(-1000));
  perform pg_temp.ok((j->>'applied')::boolean and (j->'resume'->>'cleared')::boolean, '8 여기까지 → 자리 비움');
  perform pg_temp.ok(public.sync_pull(null)->'resume' = 'null'::jsonb, '8 처음 가져오기엔 비운 자리 없음');
  perform pg_temp.ok((public.sync_pull(now() - interval '1 minute')->'resume'->>'cleared')::boolean, '8 since 가져오기엔 비움 표시');
  j := public.sync_put_resume(jsonb_build_object('line_id', 'L1', 'date', pg_temp.d(0), 'block_index', 2, 'step_index', 0, 'sec', 0, 'client_ms', pg_temp.ms()));
  perform pg_temp.ok((j->>'applied')::boolean and not (j->'resume'->>'cleared')::boolean, '8 다시 멈추면 새 자리');
end $$;

-- ===== 8-1. [오늘은 쉬기]로 정한 날(하루 한 줄 · 나중 것이 남음 · 되돌리기) =====
do $$ declare j jsonb; begin
  j := public.sync_set_rest_day(pg_temp.d(0)::date, true, pg_temp.ms(-9000));
  perform pg_temp.ok((j->>'applied')::boolean and (j->'day'->>'rest')::boolean and (j->'day'->>'rev')::integer = 1 and j->'day'->>'date' = pg_temp.d(0), '8-1 오늘은 쉬기(날짜 YYYY-MM-DD)');
  j := public.sync_set_rest_day(pg_temp.d(0)::date, true, pg_temp.ms(-8000));
  perform pg_temp.ok((j->'day'->>'rev')::integer = 1 and not (j->'day'->>'can_revert')::boolean, '8-1 같은 값 다시 → rev · 되돌리기 그대로');
  j := public.sync_set_rest_day(pg_temp.d(0)::date, false, pg_temp.ms(-5000));
  perform pg_temp.ok(not (j->'day'->>'rest')::boolean and (j->'day'->>'rev')::integer = 2 and (j->'day'->>'can_revert')::boolean, '8-1 폰에서 쉬기 풂 → rev 2');
  j := public.sync_set_rest_day(pg_temp.d(0)::date, true, pg_temp.ms(-7000));
  perform pg_temp.ok(not (j->>'applied')::boolean and not (j->'day'->>'rest')::boolean, '8-1 늦게 온 옛 고침은 버림 + 서버 값');
  j := public.sync_revert_rest_day(pg_temp.d(0)::date);
  perform pg_temp.ok((j->>'rest')::boolean and (j->>'rev')::integer = 3, '8-1 되돌리기 → 쉬기');
  j := public.sync_revert_rest_day(pg_temp.d(0)::date);
  perform pg_temp.ok(not (j->>'rest')::boolean and (j->>'rev')::integer = 4, '8-1 한 번 더 = 다시 하기');
  perform public.sync_set_rest_day(pg_temp.d(0)::date, true, pg_temp.ms(1000));
  perform pg_temp.ok((select count(*) from public.sync_rest_days where on_date = pg_temp.d(0)::date) = 1, '8-1 하루 한 줄');
  perform pg_temp.ok((public.sync_set_rest_day(pg_temp.d(1)::date, true, pg_temp.ms())->>'applied')::boolean, '8-1 내일(경계) 통과');
  perform pg_temp.ok((public.sync_set_rest_day(pg_temp.d(-400)::date, false, pg_temp.ms())->>'applied')::boolean, '8-1 −400일(경계) 통과');
  perform pg_temp.expect_error(format('select public.sync_set_rest_day(%L::date, true)', pg_temp.d(2)), 'SYNC_DATE_RANGE');
  perform pg_temp.expect_error(format('select public.sync_set_rest_day(%L::date, true)', pg_temp.d(-401)), 'SYNC_DATE_RANGE');
  perform pg_temp.expect_error(format('select public.sync_set_rest_day(%L::date, null)', pg_temp.d(0)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_set_rest_day(%L::date, true, -1)', pg_temp.d(0)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.sync_revert_rest_day(%L::date)', pg_temp.d(-3)), 'NOT_FOUND');
  perform pg_temp.expect_error(format('select public.sync_revert_rest_day(%L::date)', pg_temp.d(1)), 'NOTHING_TO_REVERT');
  -- 가져오기: 처음엔 쉬는 날만(YYYY-MM-DD) · since 엔 푼 날도
  perform pg_temp.ok((select array_agg(x->>'date' order by x->>'date') from jsonb_array_elements(public.sync_pull(null)->'rest_days') x) = array[pg_temp.d(0), pg_temp.d(1)],
                     '8-1 처음 가져오기 = 쉬는 날만');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(now() - interval '1 minute')->'rest_days') = 3
                     and exists (select 1 from jsonb_array_elements(public.sync_pull(now() - interval '1 minute')->'rest_days') x where not (x->>'rest')::boolean),
                     '8-1 since 가져오기엔 쉬기 아닌 날도(rest=false)');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(now())->'rest_days') = 0, '8-1 지금 뒤로는 0');
end $$;

-- ===== 9. 합친 기록(타이머 + 워치 한 카드) =====
do $$ declare t uuid; w uuid; far uuid; j jsonb; v_at timestamptz := now() - interval '2 hours'; begin
  t := (public.log_run(jsonb_build_object('completed_at', v_at, 'duration_sec', 1800, 'distance_km', 4.85, 'title', '인터벌 30분'))->>'id')::uuid;
  w := (public.log_run(jsonb_build_object('completed_at', v_at + interval '41 seconds', 'duration_sec', 1841, 'distance_km', 5.03, 'source', 'FILE_IMPORT',
          'file_kind', 'fit', 'import_hash', repeat('a', 64), 'avg_hr', 158, 'max_hr', 176, 'cadence_spm', 176, 'elevation_gain_m', 12))->>'id')::uuid;
  far := (public.log_run(jsonb_build_object('completed_at', v_at + interval '30 minutes', 'duration_sec', 1800, 'distance_km', 5))->>'id')::uuid;
  perform pg_temp.put('T', t::text); perform pg_temp.put('W', w::text);
  j := public.merge_runs(t, w);
  perform pg_temp.ok(j->>'distance_from' = 'timer' and (j->'merged'->>'distance_km')::numeric = 4.85 and (j->'merged'->>'duration_sec')::integer = 1800
                     and (j->'merged'->>'avg_hr')::integer = 158 and (j->'merged'->>'cadence_spm')::integer = 176 and (j->'merged'->>'elevation_gain_m')::integer = 12,
                     '9 한 카드: 뼈대 · 거리는 타이머, 심박 · 발걸음 · 고도는 워치');
  perform pg_temp.ok((j->>'start_gap_sec')::integer = 0 and (j->>'overlap_pct')::integer = 100, '9 시작 차이 · 겹침 % 기록');
  j := public.merge_runs(t, w, 'watch');
  perform pg_temp.ok((j->'merged'->>'distance_km')::numeric = 5.03 and (select count(*) from public.run_merges) = 1, '9 [워치 거리로] = 같은 묶음에서 거리만');
  perform pg_temp.ok((select distance_km from public.activities where id = t) = 4.85 and (select distance_km from public.activities where id = w) = 5.03,
                     '9 기록 두 줄은 그대로(activities 안 바꿈)');
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', far, w), 'RUN_ALREADY_MERGED');
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', t, t), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L, %L)', t, w, 'gps'), 'INVALID_INPUT');
  j := public.split_runs(t);
  perform pg_temp.ok((j->>'split')::boolean and (select count(*) from public.activities where id in (t, w)) = 2, '9 [따로 두기] → 두 줄 다 남음');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(null)->'merges') = 0
                     and (select bool_and((x->>'split')::boolean) from jsonb_array_elements(public.sync_pull(now() - interval '1 minute')->'merges') x),
                     '9 가져오기: 처음엔 없음 · since 엔 따로 두기 표시');
  perform pg_temp.expect_error(format('select public.split_runs(%L)', t), 'NOT_FOUND');
  -- 30분 늦게 시작 → 같은 달리기 아님
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', t, far), 'RUNS_NOT_SAME');
  -- 다시 묶기(되돌림의 되돌림)
  perform pg_temp.ok(not (public.merge_runs(t, w)->>'split')::boolean, '9 다시 묶기');
end $$;
-- 경계: 시작 차이 600초 = 통과 · 601초 = 아님 / 겹침 70% = 아님(넘게) · 71% = 통과
do $$ declare a uuid; b uuid; c uuid; d uuid; e uuid; f uuid; v_at timestamptz := now() - interval '1 day'; begin
  a := (public.log_run(jsonb_build_object('completed_at', v_at, 'duration_sec', 3000))->>'id')::uuid;
  b := (public.log_run(jsonb_build_object('completed_at', v_at + interval '600 seconds', 'duration_sec', 3000))->>'id')::uuid;
  perform pg_temp.ok((public.merge_runs(a, b)->>'start_gap_sec')::integer = 600, '9 시작 차이 600초(경계) 통과');
  c := (public.log_run(jsonb_build_object('completed_at', v_at - interval '2 days', 'duration_sec', 3000))->>'id')::uuid;
  d := (public.log_run(jsonb_build_object('completed_at', v_at - interval '2 days' + interval '601 seconds', 'duration_sec', 3000))->>'id')::uuid;
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', c, d), 'RUNS_NOT_SAME');
  -- 짧은 쪽 1000초 중 700초 겹침(70%) → 아님, 710초(71%) → 통과. 시작 차이 300초.
  e := (public.log_run(jsonb_build_object('completed_at', v_at - interval '4 days', 'duration_sec', 1000))->>'id')::uuid;
  f := (public.log_run(jsonb_build_object('completed_at', v_at - interval '4 days' - interval '300 seconds', 'duration_sec', 1000))->>'id')::uuid;
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', e, f), 'RUNS_NOT_SAME');
  f := (public.log_run(jsonb_build_object('completed_at', v_at - interval '4 days' - interval '290 seconds', 'duration_sec', 1000))->>'id')::uuid;
  perform pg_temp.ok((public.merge_runs(e, f)->>'overlap_pct')::integer = 71, '9 겹침 71% 통과(70% 는 아님)');
end $$;
reset role;

-- ===== 10. 권한(손님 · 다른 회원 · 본인) =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.merge_runs(%L, %L)', pg_temp.get('T'), pg_temp.get('W')), 'NOT_FOUND');
  perform pg_temp.expect_error(format('select public.split_runs(%L)', pg_temp.get('T')), 'NOT_FOUND');
  perform pg_temp.ok((select count(*) from public.run_merges) = 0 and (select count(*) from public.sync_items) = 0 and (select count(*) from public.sync_favorites) = 0
                     and (select count(*) from public.sync_settings) = 0 and (select count(*) from public.sync_resume) = 0
                     and (select count(*) from public.sync_rest_days) = 0, '10 B 는 A 의 것 하나도 안 보임');
  perform pg_temp.expect_error(format('select public.sync_revert_rest_day(%L::date)', pg_temp.d(0)), 'NOT_FOUND');
  perform pg_temp.ok(jsonb_array_length(public.sync_pull(null)->'rest_days') = 0, '10 B 가져오기에 A 쉬는 날 없음');
  perform pg_temp.ok(public.sync_pull(null)->'settings' = 'null'::jsonb and jsonb_array_length(public.sync_pull(null)->'items') = 0, '10 B 가져오기에 A 것 없음');
  perform pg_temp.expect_error($q$insert into public.sync_lines(user_id, id, on_date, client_ms) values ('00000000-0000-4000-8000-0000000000b1', 'zz', current_date, 1)$q$, '42501');
  perform pg_temp.expect_error($q$update public.sync_lines set name = 'x'$q$, '42501');
  perform pg_temp.expect_error($q$delete from public.run_merges$q$, '42501');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select public.sync_pull(null)$q$, '42501');
  perform pg_temp.expect_error($q$select public.sync_put_lines('[]'::jsonb)$q$, '42501');
  perform pg_temp.expect_error($q$select count(*) from public.sync_lines$q$, '42501');
end $$;
reset role;
do $$ declare f text; begin
  foreach f in array array['public.sync_pull(timestamptz)', 'public.sync_put_lines(jsonb)', 'public.sync_revert_line(text)', 'public.sync_put_item(jsonb)',
                           'public.sync_revert_item(text,text)', 'public.sync_set_favorite(text,text,boolean)', 'public.sync_put_settings(jsonb)',
                           'public.sync_put_resume(jsonb)', 'public.sync_clear_resume(bigint)', 'public.merge_runs(uuid,uuid,text)', 'public.split_runs(uuid)',
                           'public.sync_set_rest_day(date,boolean,bigint)', 'public.sync_revert_rest_day(date)'] loop
    perform pg_temp.ok(not has_function_privilege('anon', f, 'execute') and has_function_privilege('authenticated', f, 'execute'), '10 회원만 ' || f);
  end loop;
  foreach f in array array['runningbom_private.sync_limit(text)', 'runningbom_private.sync_doc_problem(jsonb,integer,integer)', 'runningbom_private.sync_ms(bigint)',
                           'runningbom_private.sync_blocks_problem(jsonb,integer)', 'runningbom_private.sync_settings_ok(jsonb)', 'runningbom_private.run_merge_out(public.run_merges)'] loop
    perform pg_temp.ok(not has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute'), '10 밖에서 못 부름 ' || f);
  end loop;
  perform pg_temp.ok(not has_table_privilege('authenticated', 'public.sync_lines', 'insert') and not has_table_privilege('anon', 'public.sync_lines', 'select')
                     and (select bool_and(relrowsecurity) from pg_class where oid in ('public.sync_lines'::regclass, 'public.sync_items'::regclass, 'public.sync_favorites'::regclass,
                          'public.sync_settings'::regclass, 'public.sync_resume'::regclass, 'public.run_merges'::regclass, 'public.sync_rest_days'::regclass)), '10 새 표 7개 RLS 켬 · 직접 쓰기 없음');
  -- 탈퇴: 계정이 지워지면 새 표의 내 줄도 같이
  delete from auth.users where id = '00000000-0000-4000-8000-0000000000a1';
  perform pg_temp.ok((select count(*) from public.sync_lines where user_id = '00000000-0000-4000-8000-0000000000a1') = 0
                     and (select count(*) from public.run_merges) = 0 and (select count(*) from public.sync_settings) = 0
                     and (select count(*) from public.sync_rest_days where user_id = '00000000-0000-4000-8000-0000000000a1') = 0, '10 계정 지우면 같이 지워짐');
end $$;

-- ===== 11. 무료 · 프리미엄 개수 한도(스위치 sync.tier_limits) =====
-- 프리미엄 흉내: public.has_pass(uuid) 를 이 거래 안에서만 시험용으로(진짜가 있으면 이름을 잠깐 바꿔 두고, 끝 rollback 으로 원래대로).
-- 사람: B …b1 무료 · P …c2 프리미엄
do $$
declare B uuid := '00000000-0000-4000-8000-0000000000b1'; P uuid := '00000000-0000-4000-8000-0000000000c2';
begin
  insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
  values (P, 'sync-qa-c2@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
  if to_regprocedure('public.has_pass(uuid)') is not null then alter function public.has_pass(uuid) rename to has_pass_qa_saved_sync; end if;
  create function public.has_pass(p uuid) returns boolean language sql stable set search_path = '' as $f$ select p = '00000000-0000-4000-8000-0000000000c2'::uuid $f$;
  perform pg_temp.ok(runningbom_private.is_premium(P) and not runningbom_private.is_premium(B), '11 프리미엄 판정은 옛 is_premium 그대로');
  perform pg_temp.ok((select not enabled from public.feature_flags where key = 'sync.tier_limits'), '11 sync.tier_limits 기본 꺼짐');
  perform pg_temp.ok((select payload->'free'->'routines' = 'null'::jsonb and payload->'free'->'workouts' = 'null'::jsonb and payload->'free'->'favorites' = 'null'::jsonb
                             and payload->'premium'->'routines' = 'null'::jsonb and payload->'premium'->'workouts' = 'null'::jsonb and payload->'premium'->'favorites' = 'null'::jsonb
                        from public.feature_flags where key = 'sync.tier_limits'), '11 무료 · 프리미엄 숫자 칸은 빈 값');
  perform pg_temp.ok(runningbom_private.sync_count_limit(B, 'routines') = 50 and runningbom_private.sync_count_limit(P, 'routines') = 50
                     and runningbom_private.sync_count_limit(B, 'workouts') = 50 and runningbom_private.sync_count_limit(P, 'workouts') = 50
                     and runningbom_private.sync_count_limit(B, 'favorites') = 500 and runningbom_private.sync_count_limit(P, 'favorites') = 500, '11 꺼짐 = 기본(루틴 · 훈련 50 · 즐겨찾기 500)');
  update public.feature_flags set enabled = true where key = 'sync.tier_limits';
  perform pg_temp.ok(runningbom_private.sync_count_limit(B, 'routines') = 50 and runningbom_private.sync_count_limit(P, 'routines') = 50
                     and runningbom_private.sync_count_limit(B, 'favorites') = 500 and runningbom_private.sync_count_limit(P, 'workouts') = 50, '11 켜도 숫자가 비면 기본(실수로 안 막힘)');
  update public.feature_flags set payload = payload || '{"free":{"routines":1,"workouts":0,"favorites":1},"premium":{"routines":2,"workouts":null,"favorites":2}}' where key = 'sync.tier_limits';
  perform pg_temp.ok(runningbom_private.sync_count_limit(B, 'routines') = 1 and runningbom_private.sync_count_limit(P, 'routines') = 2
                     and runningbom_private.sync_count_limit(B, 'workouts') = 0 and runningbom_private.sync_count_limit(P, 'workouts') = 50, '11 켜고 숫자 넣음 → 등급마다 · 빈 칸은 기본');
  update public.feature_flags set payload = payload || '{"free":{"routines":1,"workouts":0,"favorites":99999}}' where key = 'sync.tier_limits';
  perform pg_temp.ok(runningbom_private.sync_count_limit(B, 'favorites') = 2000, '11 위 한도 밖 숫자는 잘라 씀');
  update public.feature_flags set payload = payload || '{"free":{"routines":1,"workouts":0,"favorites":1}}' where key = 'sync.tier_limits';
  begin
    perform runningbom_private.sync_count_limit(B, 'line_bytes');
    raise exception 'FAIL: 개수 한도가 아닌 이름이 통과';
  exception when others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: 11 개수 한도 이름만 받음';
  end;
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.sync_put_item(jsonb_build_object('kind', 'routine', 'id', 'F1', 'name', '무료 루틴', 'client_ms', pg_temp.ms(), 'body', '{"moves":[]}'::jsonb))->>'applied')::boolean, '11 무료: 루틴 1개 통과');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'day', 'id', 'F2', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"blocks":[]}'::jsonb)), 'SYNC_ITEMS_FULL');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'workout', 'id', 'F3', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"mode":"run"}'::jsonb)), 'SYNC_ITEMS_FULL');
  perform pg_temp.ok((public.sync_set_favorite('course', 'free-a', true)->>'on')::boolean, '11 무료: 즐겨찾기 1개 통과');
  perform pg_temp.expect_error($q$select public.sync_set_favorite('workout', 'free-b', true)$q$, 'SYNC_ITEMS_FULL');
  begin
    perform public.sync_set_favorite('workout', 'free-b', true);
  exception when others then
    declare h text; begin
      get stacked diagnostics h = pg_exception_hint;
      perform pg_temp.ok(sqlerrm = 'SYNC_ITEMS_FULL' and h <> '' and h !~ '[0-9]', '11 오류는 코드 + 한 줄(숫자 · 날짜 없음)');
    end;
  end;
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c2'); set local role authenticated;
do $$ begin
  perform public.sync_put_item(jsonb_build_object('kind', 'routine', 'id', 'P1', 'name', '프리미엄 루틴', 'client_ms', pg_temp.ms(), 'body', '{"moves":[]}'::jsonb));
  perform pg_temp.ok((public.sync_put_item(jsonb_build_object('kind', 'day', 'id', 'P2', 'name', '프리미엄 하루', 'client_ms', pg_temp.ms(), 'body', '{"blocks":[]}'::jsonb))->>'applied')::boolean, '11 프리미엄: 2개 통과');
  perform pg_temp.expect_error(format('select public.sync_put_item(%L::jsonb)', jsonb_build_object('kind', 'routine', 'id', 'P3', 'name', 'x', 'client_ms', pg_temp.ms(), 'body', '{"moves":[]}'::jsonb)), 'SYNC_ITEMS_FULL');
  perform pg_temp.ok((public.sync_put_item(jsonb_build_object('kind', 'workout', 'id', 'P4', 'name', '프리미엄 훈련', 'client_ms', pg_temp.ms(), 'body', '{"mode":"walk"}'::jsonb))->>'applied')::boolean, '11 프리미엄 훈련: 빈 칸 = 기본 50');
  perform public.sync_set_favorite('course', 'prem-a', true);
  perform pg_temp.ok((public.sync_set_favorite('course', 'prem-b', true)->>'on')::boolean, '11 프리미엄: 즐겨찾기 2개 통과');
  perform pg_temp.expect_error($q$select public.sync_set_favorite('course', 'prem-c', true)$q$, 'SYNC_ITEMS_FULL');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'sync.tier_limits';
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.sync_put_item(jsonb_build_object('kind', 'day', 'id', 'F2', 'name', '무료 하루', 'client_ms', pg_temp.ms(), 'body', '{"blocks":[]}'::jsonb))->>'applied')::boolean,
                     '11 스위치 끄면 숫자가 있어도 기본 50(옛 동작)');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.sync_count_limit(uuid,text)', 'execute')
                     and not has_function_privilege('anon', 'runningbom_private.sync_count_limit(uuid,text)', 'execute'), '11 밖에서 못 부름 sync_count_limit');
end $$;

do $$ begin raise notice 'ALL PASS — v2s_sync'; end $$;
rollback;
