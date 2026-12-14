-- =====================================================================================
-- v2s_board_cert(⑳ 러닝 인증 글 · 20-S1) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_board_cert'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212190000 까지).
-- 사람: A(어른 · 위치 동의) · B(어른 · 위치 동의 · 차단 시험) · Y(만 19세 미만 · 위치 동의) · K(어른 · 위치 동의 없음) · AD(운영) · 손님(anon)
-- 번호: 0 기본값 · 1 스위치 꺼짐 · 2 인증 글 · 카드 손질 · 3 크기 · 4 금지 이름 · 5 숫자 · 글 칸 · 6 길 스위치 꺼짐 · 7 길 모양 검사
--       8 19세 · 위치 동의 · 9 손님 읽기 · 10 차단 양쪽 · 11 하루 5개 · 빈 본문 · 12 지우기 · 13 위치 동의 거둠 · 14 고치기 · 내 길 지우기
--       15 피드와 따로 · 16 권한 · 17 직접 쓰는 길 · 18 인증 스위치 다시 끔 · 19 표를 바로 읽기(RESTRICTIVE 정책) · 20 보일 면(faces)
-- 한 거래 안이라 now() 가 멈춰 있음 → "1분에 1개" 한도는 pg_temp.age() 로 앞 글을 2분 앞으로 옮겨 넘김.
-- =====================================================================================
begin;

create temp table ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
create function pg_temp.uid(p_tail text) returns uuid language sql as $$ select ('00000000-0000-4000-8000-000000000' || p_tail)::uuid $$;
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
      raise exception 'FAIL: % → 기대 %, 실제 % (%)', left(p_sql, 200), p_code, sqlerrm, sqlstate;
    end if;
    raise notice 'PASS: % → %', left(p_sql, 90), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', left(p_sql, 200), p_code;
end $$;
create function pg_temp.age(p_user uuid) returns void language sql as $$
  update public.posts set created_at = created_at - interval '2 minutes' where author_id = p_user;
$$;
-- 하루 한도(인증 5 · 게시판 10)를 넘기지 않게 그 사람 글을 25시간 앞으로
create function pg_temp.aged(p_user uuid) returns void language sql as $$
  update public.posts set created_at = created_at - interval '25 hours' where author_id = p_user;
$$;
-- 맞는 카드(오늘 · 러닝 5.21km 28:40 · 고른 칸 6개). p_route 가 있으면 붙임.
create function pg_temp.card(p_route jsonb default null) returns jsonb language sql as $$
  select jsonb_build_object('v', 1, 'theme', 'robom', 'side', 'left', 'date', to_char((now() at time zone 'Asia/Seoul')::date, 'YYYY-MM-DD'),
    'items', jsonb_build_array(jsonb_build_object('kind', 'run', 'label', '템포런', 'km', 5.21, 'sec', 1720, 'pace', 330)),
    'total', jsonb_build_object('km', 5.21, 'sec', 1720),
    'fields', jsonb_build_object('cadence', 172, 'laps', jsonb_build_array(335, 330, 328), 'bestKm', 320,
                                 'region', '서울 마포구', 'stamp', '첫 5K', 'nick', '아무 이름'))
    || case when p_route is null then '{}'::jsonb else jsonb_build_object('route', p_route) end $$;
-- 길 모양: 점 p_n 개 · x 가 0~1000.
create function pg_temp.route(p_n integer default 60, p_trim integer default 200) returns jsonb language sql as $$
  select jsonb_build_object('ar', 1.6, 'trim', p_trim,
    'pts', (select jsonb_agg(jsonb_build_array(round(i * 1000.0 / (p_n - 1))::integer, round(500 + 300 * sin(i / 5.0))::integer) order by i)
              from generate_series(0, p_n - 1) i)) $$;
create function pg_temp.cert(p_title text, p_body text, p_card jsonb) returns jsonb language sql as $$
  select public.create_board_cert_post(p_title, p_body, p_card) $$;
create function pg_temp.card_of(p_id text) returns jsonb language sql security definer as $$ select card from public.posts where id = p_id::uuid $$;
create function pg_temp.route_of(p_id text) returns jsonb language sql security definer as $$ select route from runningbom_private.board_cert_routes where post_id = p_id::uuid $$;
create function pg_temp.log_text(p_post text) returns text language sql security definer as $$
  select coalesce(string_agg(to_jsonb(l)::text, ' '), '') from runningbom_private.board_route_log l where l.post_id = p_post::uuid $$;
create function pg_temp.log_cols() returns text[] language sql security definer as $$
  select array_agg(a.attname::text order by a.attname) from pg_attribute a
   where a.attrelid = 'runningbom_private.board_route_log'::regclass and a.attnum > 0 and not a.attisdropped $$;
create function pg_temp.log_n(p_post text, p_action text) returns integer language sql security definer as $$
  select count(*)::integer from runningbom_private.board_route_log where post_id = p_post::uuid and action = p_action $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record; v_ver text := (select current_version from public.consent_requirements where consent_type = 'LBS');
        v_year integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer;
begin
  for r in select * from (values ('1a1', 30, '인증에이', v_year - 30, true), ('1b1', 30, '인증비', v_year - 35, true),
                                 ('1c1', 30, '인증씨', v_year - 40, true), ('1e1', 30, '인증어린이', v_year - 15, true),
                                 ('1d1', 30, '인증동의없음', v_year - 30, false), ('1f9', 30, '인증운영', v_year - 40, true)) t(tail, days, nick, birth, lbs) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.uid(r.tail), 'cert-qa-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - make_interval(days => r.days), now());
    insert into public.member_handles(user_id, handle) values (pg_temp.uid(r.tail), 'qa_crt_' || r.tail);
    insert into public.profiles(user_id, nickname) values (pg_temp.uid(r.tail), r.nick);
    insert into public.profile_private(user_id, birth_year) values (pg_temp.uid(r.tail), r.birth)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at)
    values (pg_temp.uid(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED', now() - interval '1 day');
    if r.lbs then
      insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at)
      values (pg_temp.uid(r.tail), 'LBS', v_ver, 'ACCEPTED', now() - interval '1 day');
    end if;
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.uid('1f9'), 'owner');

  -- 0. 기본값 · 옛 것 그대로
  perform pg_temp.ok((select count(*) = 2 from public.feature_flags where key in ('board.cert.enabled', 'board.cert.route') and not enabled),
                     '0 board.cert.enabled · board.cert.route 기본 꺼짐');
  perform pg_temp.ok(not exists (select 1 from public.feature_flags where key = 'board.cert'), '0 스위치 이름은 board.cert.enabled(board.cert 줄 없음)');
  perform pg_temp.ok((select count(*) = 0 from public.posts where card is not null), '0 옛 글 card 빈 값');
  perform pg_temp.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'posts'
                                   and column_name ~ '(lat|lon|lng|gps|gpx|coord|route|weight|heart|kcal)'), '0 posts 에 위치 · 몸 칸 없음(길은 card 안 · 선택)');
  perform pg_temp.ok((select pg_get_constraintdef(oid) like '%4096%' from pg_constraint where conname = 'posts_card_check'), '0 card 크기 제약 4096 바이트');
  perform pg_temp.ok((select pg_get_constraintdef(oid) like '%러닝인증%' and pg_get_constraintdef(oid) like '%질문%' and pg_get_constraintdef(oid) like '%공지%'
                        from pg_constraint where conname = 'posts_board_cat_check'), '0 말머리 제약 = 옛 6개 + 러닝인증');
  perform pg_temp.ok(not exists (select 1 from pg_constraint where conname = 'posts_body_check' and conrelid = 'public.posts'::regclass)
                     and exists (select 1 from pg_constraint where conname = 'posts_body_cert_check'), '0 본문 제약: 인증 글만 0자');
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.proname in ('create_board_cert_post', 'update_board_cert_post', 'drop_my_board_routes',
                                   'board_cert_route_ok', 'board_categories', 'list_board', 'search_board', 'get_board_post')
                                   and array_to_string(coalesce(p.proargnames, '{}'), ',') ~ '(lat|lon|lng|gps|coord)'), '0 함수 인자에 위도 · 경도 없음');
end $$;
update public.feature_flags set enabled = true where key = 'board.enabled';

-- ===== 1. 인증 스위치 꺼짐 = 거절 · 안 보임 =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '12/12 토 · 러닝 5.2km', '', pg_temp.card()), 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.list_board('러닝인증')$q$, 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.search_board('러닝', '러닝인증')$q$, 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.create_board_post('러닝인증', '옛 함수로 인증', '본문')$q$, 'INVALID_INPUT');
  perform pg_temp.ok(not exists (select 1 from public.board_categories() where cat = '러닝인증')
                     and (select array_agg(cat) from public.board_categories()) = array['질문', '잡담', '훈련', '장비', '대회', '공지'], '1 꺼짐 = 말머리 목록에 인증 없음');
  perform pg_temp.ok((select c.can_write from public.board_categories() c where c.cat = '공지') = false
                     and (select bool_and(c.can_write) from public.board_categories() c where c.cat <> '공지'), '1 공지 쓰기는 운영만 · 나머지는 회원');
  perform pg_temp.expect_error(format('select public.update_board_cert_post(%L, %L)', gen_random_uuid(), '제목'), 'BOARD_OFF');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.board_categories() where cat = '러닝인증'), '1 꺼짐이어도 운영은 미리 보기(게시판 꺼짐과 같은 규칙)');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '12/12 토 · 러닝 5.2km', '', pg_temp.card()), 'BOARD_OFF');
  perform pg_temp.expect_error($q$select * from public.board_categories()$q$, 'BOARD_OFF');
end $$;
reset role;
update public.feature_flags set enabled = true where key in ('board.enabled', 'board.cert.enabled');

-- ===== 2. 인증 글 올리기 · 카드 손질(모르는 이름 버림 · 닉네임 · 연락처 가림) =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; c jsonb; v_in jsonb; begin
  v_in := pg_temp.card() || '{"foo":1,"secret":"x"}'::jsonb;
  v_in := jsonb_set(v_in, '{items,0,bar}', '"모름"');
  v_in := jsonb_set(v_in, '{fields,zzz}', '7');
  v_in := jsonb_set(v_in, '{total,extra}', '1');
  j := pg_temp.cert('  12/12 토 ·  러닝 5.2km ', '', v_in);
  perform pg_temp.put('c1', j ->> 'id');
  c := pg_temp.card_of(j ->> 'id');
  perform pg_temp.ok(j ->> 'route' is null and (j ->> 'masked')::boolean = false, '2 올리기 → id · 길 없음(route null)');
  perform pg_temp.ok((select board_cat = '러닝인증' and title = '12/12 토 · 러닝 5.2km' and body = '' and kind = 'GENERAL' and visibility = 'PUBLIC'
                        from public.posts where id = (j ->> 'id')::uuid), '2 말머리 러닝인증 · 제목 · 본문 0자');
  perform pg_temp.ok(not (c ? 'foo') and not (c ? 'secret') and not (c -> 'items' -> 0 ? 'bar') and not (c -> 'fields' ? 'zzz') and not (c -> 'total' ? 'extra'),
                     '2 모르는 이름은 버림(맨 위 · 줄 · 칸 · 합)');
  perform pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(c) k) = array['date', 'faces', 'fields', 'items', 'side', 'theme', 'total', 'v'], '2 저장 카드 맨 위 이름');
  perform pg_temp.ok(c -> 'faces' = '["stats"]'::jsonb, '2 faces 없는 옛 카드(길 없음) → 저장 faces ["stats"]');
  perform pg_temp.ok(c -> 'fields' ->> 'nick' = '인증에이', '2 닉네임 칸 = 글쓴이 닉네임(보낸 글 아님)');
  perform pg_temp.ok(c -> 'items' -> 0 = '{"kind":"run","label":"템포런","km":5.21,"sec":1720,"pace":330}'::jsonb
                     and c -> 'total' = '{"km":5.21,"sec":1720}'::jsonb and c -> 'fields' -> 'laps' = '[335,330,328]'::jsonb, '2 숫자 그대로');
  perform pg_temp.ok(octet_length(c::text) < 1024, '2 카드 자료 1KB 아래(길 없음)');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; c jsonb; begin
  j := pg_temp.cert('12/12 토 · 러닝 5.2km', '오늘 좋았어요', jsonb_set(pg_temp.card(), '{items,0,label}', '"010-1234-5678"'));
  c := pg_temp.card_of(j ->> 'id');
  perform pg_temp.ok(c -> 'items' -> 0 ->> 'label' !~ '1234-5678', '2 label 연락처 가림');
  perform pg_temp.put('c2', j ->> 'id');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, null)', '카드 없음', ''), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '한', '', pg_temp.card()), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '제목입니다', repeat('가', 2001), pg_temp.card()), 'INVALID_INPUT');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));

-- ===== 3. 크기(4KB) =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '큰 카드', '',
                                      pg_temp.card() || jsonb_build_object('pad', repeat('x', 4100))), 'CARD_TOO_BIG');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '배열 카드', '', '[1,2]'), 'CARD_INVALID');
end $$;
reset role;
do $$ begin
  -- 트리거를 끈 직접 쓰기(운영 SQL)도 제약이 막음
  set local session_replication_role = replica;
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L',
                                      jsonb_build_object('v', 1, 'pad', repeat('x', 4200)), pg_temp.get('c1')), '23514');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', '"글"', pg_temp.get('c1')), '23514');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card(pg_temp.route()), pg_temp.get('c1')), '23514');
  set local session_replication_role = origin;
end $$;

-- ===== 4. 금지 이름(어느 깊이든) =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare k text; v_card jsonb; begin
  foreach k in array array['lat', 'lon', 'lng', 'gpx', 'hr', 'kcal', 'weight', 'latitude', 'startLng', 'avgHR', 'heartRate', 'calories', 'bodyWeight', 'maxBpm', '심박', '몸무게', '칼로리', '위도'] loop
    perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '', pg_temp.card() || jsonb_build_object(k, 1)), 'CARD_BANNED_KEY');
  end loop;
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '', jsonb_set(pg_temp.card(), '{items,0,hr}', '150')), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '', jsonb_set(pg_temp.card(), '{fields,kcal}', '400')), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '', jsonb_set(pg_temp.card(), '{total,weight}', '70')), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '',
                                      pg_temp.card(pg_temp.route() || '{"gpx":"<gpx/>"}'::jsonb)), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '금지 이름', '',
                                      pg_temp.card() || '{"x":[{"y":{"lat":37.5}}]}'::jsonb), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '깊은 카드', '',
                                      pg_temp.card() || '{"a":[[[[[[[[1]]]]]]]]}'::jsonb), 'CARD_INVALID');
end $$;
reset role;
do $$ begin
  -- 쓰는 이름은 하나도 걸리지 않음
  perform pg_temp.ok(not exists (select 1 from unnest(array['v', 'theme', 'items', 'kind', 'label', 'km', 'sec', 'pace', 'total', 'date', 'fields', 'cadence', 'laps',
                                   'bestKm', 'feel', 'monthKm', 'streak', 'region', 'stamp', 'nick', 'route', 'pts', 'ar', 'trim', 'side']) kn
                                 where (select runningbom_private.board_card_key_bad(kn))), '4 판 1 이름은 금지 이름에 안 걸림');
end $$;

-- ===== 5. 숫자 · 글 칸 =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare c jsonb := pg_temp.card(); b text[]; begin
  foreach b slice 1 in array array[
      array['{items,0,km}', '301'], array['{items,0,km}', '-1'], array['{items,0,pace}', '400'], array['{items,0,sec}', '1.5'], array['{items,0,sec}', '"1720"'],
      array['{total,sec}', '2000'], array['{total,km}', '7'], array['{v}', '2'], array['{theme}', '"Robom!"'],
      array['{date}', '"2026-02-30"'], array['{side}', '"up"'], array['{items}', '[]'], array['{fields,region}', '"서울 마포구 망원동"'],
      array['{fields,region}', '"마포구 123"'], array['{fields,bestKm}', '"320"'], array['{fields,laps}', '[1,2,3,4,5,6]'], array['{fields,cadence}', '999'],
      array['{fields,laps}', '[99]'], array['{fields,monthKm}', '7']] loop
    perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '숫자 시험', '', jsonb_set(c, b[1]::text[], b[2]::jsonb)), 'CARD_INVALID');
  end loop;
  -- 날짜: 2000-01-01 ~ 한국 오늘 + 1일
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '날짜 시험', '', jsonb_set(c, '{date}', '"1999-12-31"')), 'CARD_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '날짜 시험', '',
                                      jsonb_set(c, '{date}', to_jsonb(to_char((now() at time zone 'Asia/Seoul')::date + 2, 'YYYY-MM-DD')))), 'CARD_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '날짜 시험', '', jsonb_set(c, '{date}', '"2099-01-01"')), 'CARD_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '긴 이름', '', jsonb_set(c, '{items,0,label}', to_jsonb(repeat('가', 21)))), 'CARD_INVALID');
end $$;
reset role;
-- 날짜 끝(2000-01-01 · 내일)은 됨 · hint = check.ts 까닭 'date'
do $$ declare v_hint text; begin
  perform pg_temp.ok(runningbom_private.board_card_clean(jsonb_set(pg_temp.card(), '{date}', '"2000-01-01"'), pg_temp.uid('1a1')) ->> 'date' = '2000-01-01'
                     and runningbom_private.board_card_clean(jsonb_set(pg_temp.card(), '{date}', to_jsonb(to_char((now() at time zone 'Asia/Seoul')::date + 1, 'YYYY-MM-DD'))), pg_temp.uid('1a1')) is not null,
                     '5 날짜 2000-01-01 · 한국 내일 됨');
  begin
    perform runningbom_private.board_card_clean(jsonb_set(pg_temp.card(), '{date}', '"1999-12-31"'), pg_temp.uid('1a1'));
  exception when others then get stacked diagnostics v_hint = pg_exception_hint;
  end;
  perform pg_temp.ok(v_hint = 'date', '5 날짜 거절 hint = date');
end $$;
-- 묶음(러닝 + 근력) · 거리 없는 실내는 됨
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.cert('12/12 토 · 러닝 5.2km + 근력 30분', '', pg_temp.card() || jsonb_build_object(
         'items', '[{"kind":"run","label":"러닝","km":5.21,"sec":1720,"pace":330},{"kind":"strength","label":"근력","sec":1800}]'::jsonb,
         'total', '{"km":5.21,"sec":3520}'::jsonb));
  perform pg_temp.ok(jsonb_array_length(pg_temp.card_of(j ->> 'id') -> 'items') = 2, '5 묶음 기록 카드(러닝 + 근력)');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));

-- ===== 6. 길 스위치 꺼짐 = 서버가 길을 빼고 저장 =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.cert('12/12 토 · 길 꺼짐', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.ok(j ->> 'route' = 'off' and pg_temp.route_of(j ->> 'id') is null, '6 길 스위치 꺼짐 → route 저장 0 · 답 route = off');
  perform pg_temp.ok(pg_temp.log_n(j ->> 'id', 'posted') = 0, '6 기록 없음(올린 길 없음)');
  perform pg_temp.ok((public.board_cert_route_ok() ->> 'reason') = 'off', '6 board_cert_route_ok = off');
  -- 꺼져 있어도 틀린 길은 거절
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 꺼짐', '', pg_temp.card(pg_temp.route(60, 0))), 'ROUTE_TRIM');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));
update public.feature_flags set enabled = true where key = 'board.cert.route';

-- ===== 7. 길 모양 검사 =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; c jsonb; r jsonb := pg_temp.route(); begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(pg_temp.route(121))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card('{"ar":1,"trim":200,"pts":[[0,0]]}'::jsonb)), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '[1001, 5]'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '[5, -1]'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '[5.5, 9]'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '[5, 9, 3]'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '"5,9"'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{pts,3}', '[37.56, 126.97]'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(pg_temp.route(60, 300))), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(pg_temp.route(60, 1100))), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(pg_temp.route(60, 199))), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(pg_temp.route(60, 0))), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(r - 'trim')), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{trim}', '"200"'))), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_set(r, '{ar}', '0'))), 'ROUTE_INVALID');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '길 시험', '', pg_temp.card(jsonb_build_array(1))), 'ROUTE_INVALID');
  -- 120개 · trim 200 됨
  j := pg_temp.cert('12/12 토 · 길 카드', '', pg_temp.card(pg_temp.route(120, 200) || '{"color":"#fff"}'::jsonb));
  c := pg_temp.route_of(j ->> 'id');
  perform pg_temp.put('r1', j ->> 'id');
  perform pg_temp.ok(j ->> 'route' = 'kept' and jsonb_array_length(c -> 'pts') = 120 and (c ->> 'trim')::integer = 200
                     and not (c ? 'color') and (c ->> 'ar')::numeric = 1.6, '7 점 120개 · trim 200 → 저장(모르는 이름 버림)');
  perform pg_temp.ok(not (pg_temp.card_of(j ->> 'id') ? 'route'), '7 길은 posts.card 에 없음(손님이 표로 바로 읽어도 0)');
  perform pg_temp.ok(octet_length((pg_temp.card_of(j ->> 'id') || jsonb_build_object('route', c))::text) between 1000 and 4096, '7 길 카드 자료 ≈ 2KB(4KB 아래)');
  perform pg_temp.ok(pg_temp.log_n(j ->> 'id', 'posted') = 1, '7 기록: posted 한 줄');
  perform pg_temp.ok(pg_temp.log_text(j ->> 'id') ~ '"action": "posted"' and pg_temp.log_text(j ->> 'id') !~ '(pts|trim|\[)' and pg_temp.log_cols() = array['action', 'at', 'id', 'post_id', 'user_id'],
                     '7 기록에 모양 자료 없음');
  perform pg_temp.ok((public.board_cert_route_ok() ->> 'ok')::boolean, '7 board_cert_route_ok = ok');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));
-- 세로가 긴 모양 · trim 1000
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.cert('12/12 토 · 세로 길', '', pg_temp.card(jsonb_build_object('ar', 0.5, 'trim', 1000, 'pts', '[[100,0],[300,500],[200,1000]]'::jsonb)));
  perform pg_temp.ok(j ->> 'route' = 'kept', '7 세로로 0~1000 · trim 1000 됨');
  perform pg_temp.put('r2', j ->> 'id');
end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1a1'));

-- ===== 7-2. check.ts 와 같은 판정(PR #238 site/lib/runcard/check.ts · f236f675 · faces 포함) =====
-- 아래 고정 카드 237개는 check.ts 의 checkCard(카드, { board: true, today: "2026-12-12" }) 로 돌린 결과를 그대로 적은 것(ok · 거절 까닭 r · 받을 때 바뀌는 곳 o · JSON 바이트 b).
-- d = 기준 카드(good)에서 바뀐 곳 [[경로, 값]](값 없음 = 지움) · c = 카드 통째.
-- 서버는 같은 카드를 같은 판정으로: 받음 = 같은 결과(닉네임만 글쓴이 것) · 거절 = 코드 + hint 가 check.ts 까닭 그대로.
-- 날짜는 1999-12-31 · 2000-01-01 · 2026-12-12 · 2026-12-13(그날 +1) · 2099 · 1900 만 → 서버가 2026-12-12 뒤 어느 날 돌아도 판정이 같음(오늘 +1 · +2 끝은 5번에서).
-- server_only = check.ts 와 판정이 다른 카드(지금은 0개 — 다르면 여기 적고 까닭을 남김).
create function pg_temp.fx_path(p jsonb) returns text[] language sql immutable as $$
  select coalesce(array_agg(e.v order by e.i), '{}') from jsonb_array_elements_text(p) with ordinality e(v, i) $$;
create function pg_temp.fx_apply(p_base jsonb, p_diffs jsonb) returns jsonb language plpgsql immutable as $$
declare d jsonb; c jsonb := p_base;
begin
  for d in select x from jsonb_array_elements(coalesce(p_diffs, '[]')) x loop
    if jsonb_array_length(d) = 1 then c := c #- pg_temp.fx_path(d -> 0);
    else c := jsonb_set(c, pg_temp.fx_path(d -> 0), d -> 1, true); end if;
  end loop;
  return c;
end $$;
do $do$
declare
  fx jsonb := $fx$
{"good": {"v":1,"theme":"robom","items":[{"kind":"run","label":"템포런","km":5.21,"sec":1720,"pace":330},{"kind":"strength","label":"근력","sec":1800}],"total":{"km":5.21,"sec":3520},"date":"2026-12-12","fields":{"cadence":172,"laps":[335,331,328,330,326],"bestKm":326,"feel":"good","monthKm":88.4,"streak":3},"route":{"pts":[[0,0],[91,37],[182,74],[273,111],[364,148],[455,185],[545,222],[636,259],[727,296],[818,333],[909,370],[1000,407]],"ar":1.25,"trim":200},"side":"right"},
"rows": [
{"n":"good","d":[],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"indoor","c":{"v":1,"theme":"midnight","items":[{"kind":"strength","label":"근력","sec":1800}],"total":{"sec":1800},"date":"2026-12-12","fields":{},"side":"left"},"b":151,"ok":true,"o":[[["faces"],["stats"]]]},
{"n":"unknown names dropped","d":[[["items","0","note"],"hi"],[["total","avg"],1],[["fields","level"],3],[["route","color"],"#fff"],[["extra"],"x"]],"b":531,"ok":true,"o":[[["extra"]],[["items","0","note"]],[["total","avg"]],[["fields","level"]],[["faces"],["route","stats"]],[["route","color"]]]},
{"n":"forbidden top lat","d":[[["lat"],1]],"b":482,"ok":false,"r":"forbidden:lat"},
{"n":"forbidden top lon","d":[[["lon"],1]],"b":482,"ok":false,"r":"forbidden:lon"},
{"n":"forbidden top lng","d":[[["lng"],1]],"b":482,"ok":false,"r":"forbidden:lng"},
{"n":"forbidden top gpx","d":[[["gpx"],1]],"b":482,"ok":false,"r":"forbidden:gpx"},
{"n":"forbidden top hr","d":[[["hr"],1]],"b":481,"ok":false,"r":"forbidden:hr"},
{"n":"forbidden top kcal","d":[[["kcal"],1]],"b":483,"ok":false,"r":"forbidden:kcal"},
{"n":"forbidden top weight","d":[[["weight"],1]],"b":485,"ok":false,"r":"forbidden:weight"},
{"n":"forbidden top latitude","d":[[["latitude"],1]],"b":487,"ok":false,"r":"forbidden:latitude"},
{"n":"forbidden top longitude","d":[[["longitude"],1]],"b":488,"ok":false,"r":"forbidden:longitude"},
{"n":"forbidden top Lat","d":[[["Lat"],1]],"b":482,"ok":false,"r":"forbidden:Lat"},
{"n":"forbidden top LNG","d":[[["LNG"],1]],"b":482,"ok":false,"r":"forbidden:LNG"},
{"n":"forbidden top startLat","d":[[["startLat"],1]],"b":487,"ok":false,"r":"forbidden:startLat"},
{"n":"forbidden top start_lon","d":[[["start_lon"],1]],"b":488,"ok":false,"r":"forbidden:start_lon"},
{"n":"forbidden top avgHr","d":[[["avgHr"],1]],"b":484,"ok":false,"r":"forbidden:avgHr"},
{"n":"forbidden top hr_max","d":[[["hr_max"],1]],"b":485,"ok":false,"r":"forbidden:hr_max"},
{"n":"forbidden top maxHR","d":[[["maxHR"],1]],"b":484,"ok":false,"r":"forbidden:maxHR"},
{"n":"forbidden top heartRate","d":[[["heartRate"],1]],"b":488,"ok":false,"r":"forbidden:heartRate"},
{"n":"forbidden top heart_rate","d":[[["heart_rate"],1]],"b":489,"ok":false,"r":"forbidden:heart_rate"},
{"n":"forbidden top heartbeat","d":[[["heartbeat"],1]],"b":488,"ok":false,"r":"forbidden:heartbeat"},
{"n":"forbidden top calories","d":[[["calories"],1]],"b":487,"ok":false,"r":"forbidden:calories"},
{"n":"forbidden top calorie","d":[[["calorie"],1]],"b":486,"ok":false,"r":"forbidden:calorie"},
{"n":"forbidden top Kcal","d":[[["Kcal"],1]],"b":483,"ok":false,"r":"forbidden:Kcal"},
{"n":"forbidden top bodyWeight","d":[[["bodyWeight"],1]],"b":489,"ok":false,"r":"forbidden:bodyWeight"},
{"n":"forbidden top weightKg","d":[[["weightKg"],1]],"b":487,"ok":false,"r":"forbidden:weightKg"},
{"n":"forbidden top body-weight","d":[[["body-weight"],1]],"b":490,"ok":false,"r":"forbidden:body-weight"},
{"n":"forbidden top bpm","d":[[["bpm"],1]],"b":482,"ok":false,"r":"forbidden:bpm"},
{"n":"forbidden top age","d":[[["age"],1]],"b":482,"ok":false,"r":"forbidden:age"},
{"n":"forbidden top birthYear","d":[[["birthYear"],1]],"b":488,"ok":false,"r":"forbidden:birthYear"},
{"n":"forbidden top polyline","d":[[["polyline"],1]],"b":487,"ok":false,"r":"forbidden:polyline"},
{"n":"forbidden top geojson","d":[[["geojson"],1]],"b":486,"ok":false,"r":"forbidden:geojson"},
{"n":"forbidden top height","d":[[["height"],1]],"b":485,"ok":false,"r":"forbidden:height"},
{"n":"forbidden top dob","d":[[["dob"],1]],"b":482,"ok":false,"r":"forbidden:dob"},
{"n":"forbidden item hr","d":[[["items","0","hr"],1]],"b":481,"ok":false,"r":"forbidden:hr"},
{"n":"forbidden fields hr","d":[[["fields","hr"],1]],"b":481,"ok":false,"r":"forbidden:hr"},
{"n":"forbidden route hr","d":[[["route","hr"],[37.5,127]]],"b":490,"ok":false,"r":"forbidden:hr"},
{"n":"forbidden deep hr","d":[[["extra"],{"more":[{"hr":1}]}]],"b":502,"ok":false,"r":"forbidden:hr"},
{"n":"forbidden item startLat","d":[[["items","0","startLat"],1]],"b":487,"ok":false,"r":"forbidden:startLat"},
{"n":"forbidden fields startLat","d":[[["fields","startLat"],1]],"b":487,"ok":false,"r":"forbidden:startLat"},
{"n":"forbidden route startLat","d":[[["route","startLat"],[37.5,127]]],"b":496,"ok":false,"r":"forbidden:startLat"},
{"n":"forbidden deep startLat","d":[[["extra"],{"more":[{"startLat":1}]}]],"b":508,"ok":false,"r":"forbidden:startLat"},
{"n":"forbidden item kcal","d":[[["items","0","kcal"],1]],"b":483,"ok":false,"r":"forbidden:kcal"},
{"n":"forbidden fields kcal","d":[[["fields","kcal"],1]],"b":483,"ok":false,"r":"forbidden:kcal"},
{"n":"forbidden route kcal","d":[[["route","kcal"],[37.5,127]]],"b":492,"ok":false,"r":"forbidden:kcal"},
{"n":"forbidden deep kcal","d":[[["extra"],{"more":[{"kcal":1}]}]],"b":504,"ok":false,"r":"forbidden:kcal"},
{"n":"forbidden item bodyWeight","d":[[["items","0","bodyWeight"],1]],"b":489,"ok":false,"r":"forbidden:bodyWeight"},
{"n":"forbidden fields bodyWeight","d":[[["fields","bodyWeight"],1]],"b":489,"ok":false,"r":"forbidden:bodyWeight"},
{"n":"forbidden route bodyWeight","d":[[["route","bodyWeight"],[37.5,127]]],"b":498,"ok":false,"r":"forbidden:bodyWeight"},
{"n":"forbidden deep bodyWeight","d":[[["extra"],{"more":[{"bodyWeight":1}]}]],"b":510,"ok":false,"r":"forbidden:bodyWeight"},
{"n":"allowed name page","d":[[["page"],1]],"b":483,"ok":true,"o":[[["page"]],[["faces"],["route","stats"]]]},
{"n":"allowed name note","d":[[["note"],1]],"b":483,"ok":true,"o":[[["note"]],[["faces"],["route","stats"]]]},
{"n":"allowed name shrink","d":[[["shrink"],1]],"b":485,"ok":true,"o":[[["shrink"]],[["faces"],["route","stats"]]]},
{"n":"allowed name stage","d":[[["stage"],1]],"b":484,"ok":true,"o":[[["stage"]],[["faces"],["route","stats"]]]},
{"n":"allowed name category","d":[[["category"],1]],"b":487,"ok":true,"o":[[["category"]],[["faces"],["route","stats"]]]},
{"n":"allowed name heat","d":[[["heat"],1]],"b":483,"ok":true,"o":[[["heat"]],[["faces"],["route","stats"]]]},
{"n":"allowed name flat","d":[[["flat"],1]],"b":483,"ok":true,"o":[[["flat"]],[["faces"],["route","stats"]]]},
{"n":"allowed name latte","d":[[["latte"],1]],"b":484,"ok":true,"o":[[["latte"]],[["faces"],["route","stats"]]]},
{"n":"too deep","d":[[["a"],[[[[[[[[1]]]]]]]]]],"b":496,"ok":false,"r":"too_deep"},
{"n":"route 121 pts","d":[[["route","pts"],[[0,0],[8,37],[17,74],[25,111],[33,148],[42,185],[50,222],[58,259],[67,296],[75,333],[83,370],[92,407],[100,444],[108,481],[117,518],[125,555],[133,592],[142,629],[150,666],[158,703],[167,740],[175,777],[183,814],[192,851],[200,888],[208,925],[217,962],[225,999],[233,35],[242,72],[250,109],[258,146],[267,183],[275,220],[283,257],[292,294],[300,331],[308,368],[317,405],[325,442],[333,479],[342,516],[350,553],[358,590],[367,627],[375,664],[383,701],[392,738],[400,775],[408,812],[417,849],[425,886],[433,923],[442,960],[450,997],[458,33],[467,70],[475,107],[483,144],[492,181],[500,218],[508,255],[517,292],[525,329],[533,366],[542,403],[550,440],[558,477],[567,514],[575,551],[583,588],[592,625],[600,662],[608,699],[617,736],[625,773],[633,810],[642,847],[650,884],[658,921],[667,958],[675,995],[683,31],[692,68],[700,105],[708,142],[717,179],[725,216],[733,253],[742,290],[750,327],[758,364],[767,401],[775,438],[783,475],[792,512],[800,549],[808,586],[817,623],[825,660],[833,697],[842,734],[850,771],[858,808],[867,845],[875,882],[883,919],[892,956],[900,993],[908,29],[917,66],[925,103],[933,140],[942,177],[950,214],[958,251],[967,288],[975,325],[983,362],[992,399],[1000,436]]]],"b":1545,"ok":false,"r":"route.pts"},
{"n":"route 120 pts","d":[[["route","pts"],[[0,0],[8,37],[17,74],[25,111],[34,148],[42,185],[50,222],[59,259],[67,296],[76,333],[84,370],[92,407],[101,444],[109,481],[118,518],[126,555],[134,592],[143,629],[151,666],[160,703],[168,740],[176,777],[185,814],[193,851],[202,888],[210,925],[218,962],[227,999],[235,35],[244,72],[252,109],[261,146],[269,183],[277,220],[286,257],[294,294],[303,331],[311,368],[319,405],[328,442],[336,479],[345,516],[353,553],[361,590],[370,627],[378,664],[387,701],[395,738],[403,775],[412,812],[420,849],[429,886],[437,923],[445,960],[454,997],[462,33],[471,70],[479,107],[487,144],[496,181],[504,218],[513,255],[521,292],[529,329],[538,366],[546,403],[555,440],[563,477],[571,514],[580,551],[588,588],[597,625],[605,662],[613,699],[622,736],[630,773],[639,810],[647,847],[655,884],[664,921],[672,958],[681,995],[689,31],[697,68],[706,105],[714,142],[723,179],[731,216],[739,253],[748,290],[756,327],[765,364],[773,401],[782,438],[790,475],[798,512],[807,549],[815,586],[824,623],[832,660],[840,697],[849,734],[857,771],[866,808],[874,845],[882,882],[891,919],[899,956],[908,993],[916,29],[924,66],[933,103],[941,140],[950,177],[958,214],[966,251],[975,288],[983,325],[992,362],[1000,399]]]],"b":1535,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"route bad point [-1,5]","d":[[["route","pts","3","0"],-1],[["route","pts","3","1"],5]],"b":471,"ok":false,"r":"route.pts"},
{"n":"route bad point [1001,5]","d":[[["route","pts","3","0"],1001],[["route","pts","3","1"],5]],"b":473,"ok":false,"r":"route.pts"},
{"n":"route bad point [5,1200]","d":[[["route","pts","3","0"],5],[["route","pts","3","1"],1200]],"b":473,"ok":false,"r":"route.pts"},
{"n":"route bad point [5.5,3]","d":[[["route","pts","3","0"],5.5],[["route","pts","3","1"],3]],"b":472,"ok":false,"r":"route.pts"},
{"n":"route bad point [\"1\",2]","d":[[["route","pts","3","0"],"1"],[["route","pts","3","1"],2]],"b":472,"ok":false,"r":"route.pts"},
{"n":"route bad point [1]","d":[[["route","pts","3"],[1]]],"b":468,"ok":false,"r":"route.pts"},
{"n":"route bad point [1,2,3]","d":[[["route","pts","3"],[1,2,3]]],"b":472,"ok":false,"r":"route.pts"},
{"n":"route trim 0","d":[[["route","trim"],0]],"b":472,"ok":false,"r":"route.trim"},
{"n":"route trim 100","d":[[["route","trim"],100]],"b":474,"ok":false,"r":"route.trim"},
{"n":"route trim 199","d":[[["route","trim"],199]],"b":474,"ok":false,"r":"route.trim"},
{"n":"route trim 300","d":[[["route","trim"],300]],"b":474,"ok":false,"r":"route.trim"},
{"n":"route trim \"200\"","d":[[["route","trim"],"200"]],"b":476,"ok":false,"r":"route.trim"},
{"n":"route trim 500","d":[[["route","trim"],500]],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"route trim 1000","d":[[["route","trim"],1000]],"b":475,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"route 1 point","d":[[["route","pts"],[[1,1]]]],"b":366,"ok":false,"r":"route.pts"},
{"n":"route ar 0","d":[[["route","ar"],0]],"b":471,"ok":false,"r":"route.ar"},
{"n":"route ar 100","d":[[["route","ar"],100]],"b":473,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"route not object","d":[[["route"],[1]]],"b":333,"ok":false,"r":"route"},
{"n":"route null","d":[[["route"],null]],"b":334,"ok":false,"r":"route"},
{"n":"route not filling grid","d":[[["route","pts"],[[0,0],[900,10],[450,800]]]],"b":385,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"too big","d":[[["junk"],"가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가가"]],"b":4684,"ok":false,"r":"too_big"},
{"n":"exactly 4096 bytes","d":[[["junk"],"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]],"b":4096,"ok":true,"o":[[["junk"]],[["faces"],["route","stats"]]]},
{"n":"4097 bytes","d":[[["junk"],"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]],"b":4097,"ok":false,"r":"too_big"},
{"n":"max real card","d":[[["items"],[{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576},{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576},{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576},{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576},{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576},{"kind":"run","label":"가가가가가가가가가가가가가가가가가가가가","km":50,"sec":28800,"pace":576}]],[["total","km"],300],[["total","sec"],172800],[["fields","bestKm"]],[["fields","feel"]],[["fields","streak"]],[["fields","laps","0"],600],[["fields","laps","1"],600],[["fields","laps","2"],600],[["fields","laps","3"],600],[["fields","laps","4"],600],[["fields","region"],"가가가가가가가가가가가가가가가가가가가가"],[["fields","stamp"],"가가가가가가가가가가가가가가가가가가가가"],[["fields","nick"],"가가가가가가가가가가가가가가가가가가가가"],[["fields","cadence"],180],[["fields","monthKm"],300],[["route","pts"],[[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000],[1000,1000]]]],"b":2562,"ok":false,"r":"fields.region"},
{"n":"km 301","d":[[["items","0","km"],301],[["total","km"],301]],"b":472,"ok":false,"r":"items[0].km"},
{"n":"km -1","d":[[["items","0","km"],-1]],"b":472,"ok":false,"r":"items[0].km"},
{"n":"pace 9% off","d":[[["items","0","pace"],300]],"b":474,"ok":false,"r":"items[0].pace"},
{"n":"pace 3% off","d":[[["items","0","pace"],340]],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"pace without km","d":[[["items","0","km"]],[["total","km"]]],"b":454,"ok":false,"r":"items[0].pace"},
{"n":"total.sec 13% off","d":[[["total","sec"],4000]],"b":474,"ok":false,"r":"total.sec"},
{"n":"total.km off","d":[[["total","km"],6]],"b":471,"ok":false,"r":"total.km"},
{"n":"item sec 0","d":[[["items","1","sec"],0]],"b":471,"ok":false,"r":"items[1].sec"},
{"n":"item sec -1","d":[[["items","1","sec"],-1]],"b":472,"ok":false,"r":"items[1].sec"},
{"n":"item sec 1.5","d":[[["items","1","sec"],1.5]],"b":473,"ok":false,"r":"items[1].sec"},
{"n":"item sec \"100\"","d":[[["items","1","sec"],"100"]],"b":475,"ok":false,"r":"items[1].sec"},
{"n":"item sec 200000","d":[[["items","1","sec"],200000]],"b":476,"ok":false,"r":"items[1].sec"},
{"n":"no items","d":[[["items"],[]]],"b":360,"ok":false,"r":"items"},
{"n":"7 items","d":[[["items"],[{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60}]],[["total","km"]],[["total","sec"],420]],"b":670,"ok":false,"r":"items"},
{"n":"6 items","d":[[["items"],[{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60},{"kind":"strength","label":"근력","sec":60}]],[["total","km"]],[["total","sec"],360]],"b":624,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"label 21","d":[[["items","0","label"],"가가가가가가가가가가가가가가가가가가가가가"]],"b":528,"ok":false,"r":"items[0].label"},
{"n":"label 20","d":[[["items","0","label"],"가가가가가가가가가가가가가가가가가가가가"]],"b":525,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"label spaces squeezed","d":[[["items","0","label"],"  템포\n\t 런  "]],"b":483,"ok":true,"o":[[["items","0","label"],"템포 런"],[["faces"],["route","stats"]]]},
{"n":"label coord-like","d":[[["items","0","label"],"37.55123 126.98"]],"b":480,"ok":false,"r":"items[0].label"},
{"n":"top v=2","c":{"v":2,"theme":"robom","items":[{"kind":"run","label":"템포런","km":5.21,"sec":1720,"pace":330},{"kind":"strength","label":"근력","sec":1800}],"total":{"km":5.21,"sec":3520},"date":"2026-12-12","fields":{"cadence":172,"laps":[335,331,328,330,326],"bestKm":326,"feel":"good","monthKm":88.4,"streak":3},"route":{"pts":[[0,0],[91,37],[182,74],[273,111],[364,148],[455,185],[545,222],[636,259],[727,296],[818,333],[909,370],[1000,407]],"ar":1.25,"trim":200},"side":"right"},"b":474,"ok":false,"r":"v"},
{"n":"top v=\"1\"","c":{"v":"1","theme":"robom","items":[{"kind":"run","label":"템포런","km":5.21,"sec":1720,"pace":330},{"kind":"strength","label":"근력","sec":1800}],"total":{"km":5.21,"sec":3520},"date":"2026-12-12","fields":{"cadence":172,"laps":[335,331,328,330,326],"bestKm":326,"feel":"good","monthKm":88.4,"streak":3},"route":{"pts":[[0,0],[91,37],[182,74],[273,111],[364,148],[455,185],[545,222],[636,259],[727,296],[818,333],[909,370],[1000,407]],"ar":1.25,"trim":200},"side":"right"},"b":476,"ok":false,"r":"v"},
{"n":"top theme=\"Robom!\"","d":[[["theme"],"Robom!"]],"b":475,"ok":false,"r":"theme"},
{"n":"top theme=\"\"","d":[[["theme"],""]],"b":469,"ok":false,"r":"theme"},
{"n":"top theme=\"aaaaaaaaaaaaaaaaaaaaaaaaa\"","d":[[["theme"],"aaaaaaaaaaaaaaaaaaaaaaaaa"]],"b":494,"ok":false,"r":"theme"},
{"n":"top date=\"2026-02-30\"","d":[[["date"],"2026-02-30"]],"b":474,"ok":false,"r":"date"},
{"n":"top date=\"12/12\"","d":[[["date"],"12/12"]],"b":469,"ok":false,"r":"date"},
{"n":"top side=\"up\"","d":[[["side"],"up"]],"b":471,"ok":false,"r":"side"},
{"n":"side missing","d":[[["side"]]],"b":459,"ok":false,"r":"side"},
{"n":"theme with dash","d":[[["theme"],"night-run2"]],"b":479,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"date far future","d":[[["date"],"2099-01-01"]],"b":474,"ok":false,"r":"date"},
{"n":"kind bike","d":[[["items","0","kind"],"bike"]],"b":475,"ok":false,"r":"items[0].kind"},
{"n":"not object null","c":null,"b":null,"ok":false,"r":"not_object"},
{"n":"not object 5","c":5,"b":null,"ok":false,"r":"not_object"},
{"n":"not object \"card\"","c":"card","b":null,"ok":false,"r":"not_object"},
{"n":"not object []","c":[],"b":null,"ok":false,"r":"not_object"},
{"n":"7 fields","d":[[["fields","cadence"],170],[["fields","laps"],[300]],[["fields","bestKm"],300],[["fields","feel"],"easy"],[["fields","monthKm"],10],[["fields","streak"],1],[["fields","nick"],"봄"]],"b":469,"ok":false,"r":"fields.count"},
{"n":"fields cadence=20","d":[[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","cadence"],20]],"b":391,"ok":false,"r":"fields.cadence"},
{"n":"fields cadence=400","d":[[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","cadence"],400]],"b":392,"ok":false,"r":"fields.cadence"},
{"n":"fields laps=[300,300,300,300,300,300]","d":[[["fields","cadence"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","laps"],[300,300,300,300,300,300]]],"b":411,"ok":false,"r":"fields.laps"},
{"n":"fields laps=[10]","d":[[["fields","cadence"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","laps"],[10]]],"b":390,"ok":false,"r":"fields.laps"},
{"n":"fields bestKm=5","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","bestKm"],5]],"b":389,"ok":false,"r":"fields.bestKm"},
{"n":"fields feel=\"great\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","feel"],"great"]],"b":393,"ok":false,"r":"fields.feel"},
{"n":"fields monthKm=-1","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","streak"]],[["fields","monthKm"],-1]],"b":391,"ok":false,"r":"fields.monthKm"},
{"n":"fields streak=1.5","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"],1.5]],"b":391,"ok":false,"r":"fields.streak"},
{"n":"fields streak=1001","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"],1001]],"b":392,"ok":false,"r":"fields.streak"},
{"n":"fields region=\"가가가가가가가가가가가가가가가가가가가가가\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"가가가가가가가가가가가가가가가가가가가가가"]],"b":453,"ok":false,"r":"fields.region"},
{"n":"fields nick=3","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","nick"],3]],"b":387,"ok":false,"r":"fields.nick"},
{"n":"fields ok region=\"서울 마포구\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"서울 마포구"]],"b":406,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"fields ok region=\"마포구 망원동\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"마포구 망원동"]],"b":409,"ok":false,"r":"fields.region"},
{"n":"fields ok stamp=\"첫 5K\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","stamp"],"첫 5K"]],"b":395,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"fields ok nick=\"아무 이름\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","nick"],"아무 이름"]],"b":401,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"fields ok streak=1000","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"],1000]],"b":392,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"fields ok cadence=100","d":[[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","cadence"],100]],"b":392,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"forbidden ko top 심박","d":[[["심박"],1]],"b":485,"ok":false,"r":"forbidden:심박"},
{"n":"forbidden ko top 맥박","d":[[["맥박"],1]],"b":485,"ok":false,"r":"forbidden:맥박"},
{"n":"forbidden ko top 칼로리","d":[[["칼로리"],1]],"b":488,"ok":false,"r":"forbidden:칼로리"},
{"n":"forbidden ko top 열량","d":[[["열량"],1]],"b":485,"ok":false,"r":"forbidden:열량"},
{"n":"forbidden ko top 몸무게","d":[[["몸무게"],1]],"b":488,"ok":false,"r":"forbidden:몸무게"},
{"n":"forbidden ko top 체중","d":[[["체중"],1]],"b":485,"ok":false,"r":"forbidden:체중"},
{"n":"forbidden ko top 체지방","d":[[["체지방"],1]],"b":488,"ok":false,"r":"forbidden:체지방"},
{"n":"forbidden ko top 신장","d":[[["신장"],1]],"b":485,"ok":false,"r":"forbidden:신장"},
{"n":"forbidden ko top 나이","d":[[["나이"],1]],"b":485,"ok":false,"r":"forbidden:나이"},
{"n":"forbidden ko top 생일","d":[[["생일"],1]],"b":485,"ok":false,"r":"forbidden:생일"},
{"n":"forbidden ko top 위도","d":[[["위도"],1]],"b":485,"ok":false,"r":"forbidden:위도"},
{"n":"forbidden ko top 경도","d":[[["경도"],1]],"b":485,"ok":false,"r":"forbidden:경도"},
{"n":"forbidden ko top 좌표","d":[[["좌표"],1]],"b":485,"ok":false,"r":"forbidden:좌표"},
{"n":"forbidden ko top 주소","d":[[["주소"],1]],"b":485,"ok":false,"r":"forbidden:주소"},
{"n":"forbidden ko top 위치","d":[[["위치"],1]],"b":485,"ok":false,"r":"forbidden:위치"},
{"n":"forbidden ko top 평균심박수","d":[[["평균심박수"],1]],"b":494,"ok":false,"r":"forbidden:평균심박수"},
{"n":"forbidden ko top 시작위치","d":[[["시작위치"],1]],"b":491,"ok":false,"r":"forbidden:시작위치"},
{"n":"forbidden ko top 내나이","d":[[["내나이"],1]],"b":488,"ok":false,"r":"forbidden:내나이"},
{"n":"forbidden ko fields 심박수","d":[[["fields","심박수"],150]],"b":490,"ok":false,"r":"forbidden:심박수"},
{"n":"forbidden ko deep 위도","d":[[["extra"],[{"a":{"위도":37.5}}]]],"b":506,"ok":false,"r":"forbidden:위도"},
{"n":"allowed ko name 기록","d":[[["기록"],1]],"b":485,"ok":true,"o":[[["기록"]],[["faces"],["route","stats"]]]},
{"n":"allowed ko name 메모","d":[[["메모"],1]],"b":485,"ok":true,"o":[[["메모"]],[["faces"],["route","stats"]]]},
{"n":"allowed ko name 구간","d":[[["구간"],1]],"b":485,"ok":true,"o":[[["구간"]],[["faces"],["route","stats"]]]},
{"n":"region \"마포구 망원동\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"마포구 망원동"]],"b":409,"ok":false,"r":"fields.region"},
{"n":"region \"망원동\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"망원동"]],"b":399,"ok":false,"r":"fields.region"},
{"n":"region \"양평읍\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"양평읍"]],"b":399,"ok":false,"r":"fields.region"},
{"n":"region \"봉평면\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"봉평면"]],"b":399,"ok":false,"r":"fields.region"},
{"n":"region \"서울 마포구\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"서울 마포구"]],"b":406,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"region \"가평군\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"가평군"]],"b":399,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"region \"수원시\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"수원시"]],"b":399,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"region \"Seoul구\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"Seoul구"]],"b":398,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"region \"마포 2구\"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"마포 2구"]],"b":401,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"region \"  마포구  \"","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"  마포구  "]],"b":403,"ok":true,"o":[[["fields","region"],"마포구"],[["faces"],["route","stats"]]]},
{"n":"date 1999-12-31","d":[[["date"],"1999-12-31"]],"b":474,"ok":false,"r":"date"},
{"n":"date 2000-01-01","d":[[["date"],"2000-01-01"]],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"date 2026-12-12","d":[],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"date 2026-12-13","d":[[["date"],"2026-12-13"]],"b":474,"ok":true,"o":[[["faces"],["route","stats"]]]},
{"n":"date 2099-01-01","d":[[["date"],"2099-01-01"]],"b":474,"ok":false,"r":"date"},
{"n":"date 1900-01-01","d":[[["date"],"1900-01-01"]],"b":474,"ok":false,"r":"date"},
{"n":"fields missing","d":[[["fields"]]],"b":367,"ok":true,"o":[[["fields"],{}],[["faces"],["route","stats"]]]},
{"n":"fields null","d":[[["fields"],null]],"b":381,"ok":false,"r":"fields"},
{"n":"total missing","d":[[["total"]]],"b":443,"ok":false,"r":"total"},
{"n":"faces route+stats","d":[[["faces"],["route","stats"]]],"b":500,"ok":true,"o":[]},
{"n":"faces stats+route","d":[[["faces"],["stats","route"]]],"b":500,"ok":true,"o":[[["faces","0"],"route"],[["faces","1"],"stats"]]},
{"n":"faces route only","d":[[["faces"],["route"]]],"b":492,"ok":true,"o":[]},
{"n":"faces stats only no route","d":[[["route"]],[["faces"],["stats"]]],"b":339,"ok":true,"o":[]},
{"n":"faces route+stats indoor","d":[[["route"]],[["faces"],["route","stats"]]],"b":347,"ok":true,"o":[]},
{"n":"faces route only indoor","d":[[["route"]],[["faces"],["route"]]],"b":339,"ok":true,"o":[]},
{"n":"faces stats+route indoor","d":[[["route"]],[["faces"],["stats","route"]]],"b":347,"ok":true,"o":[[["faces","0"],"route"],[["faces","1"],"stats"]]},
{"n":"faces stats with route","d":[[["faces"],["stats"]]],"b":492,"ok":false,"r":"route.face"},
{"n":"faces empty with route","d":[[["faces"],[]]],"b":485,"ok":false,"r":"faces"},
{"n":"faces empty no route","d":[[["route"]],[["faces"],[]]],"b":332,"ok":false,"r":"faces"},
{"n":"faces stats with bad route trim 300","d":[[["route","trim"],300],[["faces"],["stats"]]],"b":492,"ok":false,"r":"route.face"},
{"n":"faces stats with bad route trim 0","d":[[["route","trim"],0],[["faces"],["stats"]]],"b":490,"ok":false,"r":"route.face"},
{"n":"faces stats route {}","d":[[["route","pts"]],[["route","ar"]],[["route","trim"]],[["faces"],["stats"]]],"b":350,"ok":false,"r":"route.face"},
{"n":"faces stats route {\"ar\":1}","d":[[["route","pts"]],[["route","trim"]],[["route","ar"],1],[["faces"],["stats"]]],"b":356,"ok":false,"r":"route.face"},
{"n":"faces stats route {\"trim\":200}","d":[[["route","pts"]],[["route","ar"]],[["faces"],["stats"]]],"b":360,"ok":false,"r":"route.face"},
{"n":"faces stats route {\"pts\":[]}","d":[[["route","ar"]],[["route","trim"]],[["route","pts"],[]],[["faces"],["stats"]]],"b":358,"ok":false,"r":"route.face"},
{"n":"faces stats route null","d":[[["route"],null],[["faces"],["stats"]]],"b":352,"ok":false,"r":"route.face"},
{"n":"faces stats route [1]","d":[[["route"],[1]],[["faces"],["stats"]]],"b":351,"ok":false,"r":"route.face"},
{"n":"faces bad [\"route\",\"route\"]","d":[[["faces"],["route","route"]]],"b":500,"ok":false,"r":"faces"},
{"n":"faces bad [\"route\",\"route\"] no route","d":[[["route"]],[["faces"],["route","route"]]],"b":347,"ok":false,"r":"faces"},
{"n":"faces bad [\"stats\",\"stats\"]","d":[[["faces"],["stats","stats"]]],"b":500,"ok":false,"r":"faces"},
{"n":"faces bad [\"stats\",\"stats\"] no route","d":[[["route"]],[["faces"],["stats","stats"]]],"b":347,"ok":false,"r":"faces"},
{"n":"faces bad [\"route\",\"map\"]","d":[[["faces"],["route","map"]]],"b":498,"ok":false,"r":"faces"},
{"n":"faces bad [\"route\",\"map\"] no route","d":[[["route"]],[["faces"],["route","map"]]],"b":345,"ok":false,"r":"faces"},
{"n":"faces bad [\"photo\"]","d":[[["faces"],["photo"]]],"b":492,"ok":false,"r":"faces"},
{"n":"faces bad [\"photo\"] no route","d":[[["route"]],[["faces"],["photo"]]],"b":339,"ok":false,"r":"faces"},
{"n":"faces bad [\"Route\",\"stats\"]","d":[[["faces"],["Route","stats"]]],"b":500,"ok":false,"r":"faces"},
{"n":"faces bad [\"Route\",\"stats\"] no route","d":[[["route"]],[["faces"],["Route","stats"]]],"b":347,"ok":false,"r":"faces"},
{"n":"faces bad [\"route\",\"stats\",\"stats\"]","d":[[["faces"],["route","stats","stats"]]],"b":508,"ok":false,"r":"faces"},
{"n":"faces bad [\"route\",\"stats\",\"stats\"] no route","d":[[["route"]],[["faces"],["route","stats","stats"]]],"b":355,"ok":false,"r":"faces"},
{"n":"faces bad \"route,stats\"","d":[[["faces"],"route,stats"]],"b":496,"ok":false,"r":"faces"},
{"n":"faces bad \"route,stats\" no route","d":[[["route"]],[["faces"],"route,stats"]],"b":343,"ok":false,"r":"faces"},
{"n":"faces bad {\"route\":true}","d":[[["faces"],{"route":true}]],"b":497,"ok":false,"r":"faces"},
{"n":"faces bad {\"route\":true} no route","d":[[["route"]],[["faces"],{"route":true}]],"b":344,"ok":false,"r":"faces"},
{"n":"faces bad null","d":[[["faces"],null]],"b":487,"ok":false,"r":"faces"},
{"n":"faces bad null no route","d":[[["route"]],[["faces"],null]],"b":334,"ok":false,"r":"faces"},
{"n":"faces bad [1,2]","d":[[["faces"],[1,2]]],"b":488,"ok":false,"r":"faces"},
{"n":"faces bad [1,2] no route","d":[[["route"]],[["faces"],[1,2]]],"b":335,"ok":false,"r":"faces"},
{"n":"faces bad [null]","d":[[["faces"],[null]]],"b":489,"ok":false,"r":"faces"},
{"n":"faces bad [null] no route","d":[[["route"]],[["faces"],[null]]],"b":336,"ok":false,"r":"faces"},
{"n":"faces bad [[\"stats\"]]","d":[[["faces"],[["stats"]]]],"b":494,"ok":false,"r":"faces"},
{"n":"faces bad [[\"stats\"]] no route","d":[[["route"]],[["faces"],[["stats"]]]],"b":341,"ok":false,"r":"faces"},
{"n":"faces bad 1","d":[[["faces"],1]],"b":484,"ok":false,"r":"faces"},
{"n":"faces bad 1 no route","d":[[["route"]],[["faces"],1]],"b":331,"ok":false,"r":"faces"},
{"n":"faces bad with bad items","d":[[["items"],[]],[["faces"],["x"]]],"b":374,"ok":false,"r":"faces"},
{"n":"faces ok with bad items","d":[[["route"]],[["items"],[]],[["faces"],["stats"]]],"b":225,"ok":false,"r":"items"},
{"n":"faces stats with route and bad fields","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","feel"],"great"],[["faces"],["stats"]]],"b":411,"ok":false,"r":"fields.feel"},
{"n":"faces stats with route and bad total","d":[[["total","sec"],4000],[["faces"],["stats"]]],"b":492,"ok":false,"r":"total.sec"},
{"n":"faces bad with bad side","d":[[["side"],"up"],[["faces"],[]]],"b":482,"ok":false,"r":"side"},
{"n":"faces bad with bad date","d":[[["date"],"2099-01-01"],[["faces"],[]]],"b":485,"ok":false,"r":"date"},
{"n":"faces with forbidden key","d":[[["route"]],[["faces"],["stats"]],[["lat"],1]],"b":347,"ok":false,"r":"forbidden:lat"},
{"n":"faces region","d":[[["route"]],[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"서울 마포구"],[["faces"],["stats"]]],"b":271,"ok":true,"o":[]},
{"n":"faces region dong","d":[[["fields","cadence"]],[["fields","laps"]],[["fields","bestKm"]],[["fields","feel"]],[["fields","monthKm"]],[["fields","streak"]],[["fields","region"],"망원동"],[["faces"],["route"]]],"b":417,"ok":false,"r":"fields.region"},
{"n":"indoor faces route+stats","c":{"v":1,"theme":"midnight","items":[{"kind":"strength","label":"근력","sec":1800}],"total":{"sec":1800},"date":"2026-12-12","fields":{},"side":"left","faces":["route","stats"]},"b":177,"ok":true,"o":[]},
{"n":"faces exactly 4096 bytes","d":[[["faces"],["route","stats"]],[["junk"],"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]],"b":4096,"ok":true,"o":[[["junk"]]]},
{"n":"faces 4097 bytes","d":[[["faces"],["route","stats"]],[["junk"],"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"]],"b":4097,"ok":false,"r":"too_big"}
]}
$fx$::jsonb;
  server_only constant jsonb := '{}';
  r jsonb; c jsonb; want_card jsonb; got jsonb; v_name text; v_code text; v_hint text; v_want text; v_want_code text;
  n_ok integer := 0; n_bad integer := 0; n_more integer := 0;
begin
  for r in select x from jsonb_array_elements(fx -> 'rows') x loop
    v_name := r ->> 'n';
    c := case when r ? 'c' then r -> 'c' else pg_temp.fx_apply(fx -> 'good', r -> 'd') end;
    if jsonb_typeof(r -> 'b') = 'number' and runningbom_private.board_json_bytes(c) <> (r ->> 'b')::integer then
      raise exception 'FAIL: 7-2 % 바이트 서버 % · check.ts %', v_name, runningbom_private.board_json_bytes(c), r ->> 'b';
    end if;
    v_code := null; v_hint := null; got := null;
    begin
      got := runningbom_private.board_card_clean(c, pg_temp.uid('1a1'), null);
    exception when others then
      get stacked diagnostics v_code = message_text, v_hint = pg_exception_hint;
    end;
    v_want := coalesce(server_only ->> v_name, r ->> 'r');
    if v_want is null then
      want_card := pg_temp.fx_apply(c, r -> 'o');
      if want_card -> 'fields' ? 'nick' then want_card := jsonb_set(want_card, '{fields,nick}', '"인증에이"'); end if;
      if v_code is not null then raise exception 'FAIL: 7-2 % → check.ts 받음 · 서버 거절 % %', v_name, v_code, v_hint; end if;
      if got is distinct from want_card then raise exception 'FAIL: 7-2 % → 결과 다름 서버 % · check.ts %', v_name, got, want_card; end if;
      n_ok := n_ok + 1;
    else
      v_want_code := case when v_want = 'too_big' then 'CARD_TOO_BIG' when v_want like 'forbidden:%' then 'CARD_BANNED_KEY'
                          when v_want = 'route.trim' then 'ROUTE_TRIM' when v_want = 'route.face' then 'ROUTE_NOT_CHOSEN' when v_want like 'route%' then 'ROUTE_INVALID' else 'CARD_INVALID' end;
      if v_code is distinct from v_want_code or v_hint is distinct from v_want then
        raise exception 'FAIL: 7-2 % → 기대 % (%), 서버 % (%)', v_name, v_want_code, v_want, coalesce(v_code, '받음'), v_hint;
      end if;
      if server_only ? v_name then n_more := n_more + 1; else n_bad := n_bad + 1; end if;
    end if;
  end loop;
  perform pg_temp.ok(n_ok + n_bad + n_more = jsonb_array_length(fx -> 'rows') and n_more = 0,
                     format('7-2 check.ts 고정 카드 %s개 같은 판정(받음 %s · 거절 %s · 서버만 더 막음 %s)', n_ok + n_bad + n_more, n_ok, n_bad, n_more));
end $do$;

-- ===== 8. 만 19세 미만 · 위치 동의 없음 =====
select pg_temp.login(pg_temp.uid('1e1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.cert('12/12 토 · 어린이 길', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.ok(j ->> 'route' = 'age' and pg_temp.route_of(j ->> 'id') is null and pg_temp.card_of(j ->> 'id') ? 'items',
                     '8 만 19세 미만 → 길 빼고 저장(기록 카드는 됨)');
  perform pg_temp.ok((public.board_cert_route_ok() ->> 'reason') = 'age', '8 board_cert_route_ok = age');
  perform pg_temp.put('y1', j ->> 'id');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '동의 없음 길', '', pg_temp.card(pg_temp.route())), 'ROUTE_CONSENT_REQUIRED');
  perform pg_temp.ok((public.board_cert_route_ok() ->> 'reason') = 'consent', '8 board_cert_route_ok = consent');
  perform pg_temp.put('k1', pg_temp.cert('12/12 토 · 동의 없음 기록만', '', pg_temp.card()) ->> 'id');
  perform pg_temp.ok(pg_temp.get('k1') is not null, '8 위치 동의 없어도 기록 카드만은 됨');
end $$;
reset role;
-- 옛 판 동의만 있으면 지금 판이 아님 → 거절
do $$ begin
  update public.consent_requirements set current_version = current_version || '-next' where consent_type = 'LBS';
  perform pg_temp.login(pg_temp.uid('1a1')::text);
  perform pg_temp.ok(not runningbom_private.board_lbs_ok(pg_temp.uid('1a1')), '8 LBS 판이 바뀌면 옛 판 동의로는 길 못 올림');
  update public.consent_requirements set current_version = replace(current_version, '-next', '') where consent_type = 'LBS';
  perform pg_temp.ok(runningbom_private.board_lbs_ok(pg_temp.uid('1a1')), '8 지금 판 동의 = 됨');
end $$;

-- ===== 9. 읽기: 회원은 길 · 손님은 길 없음 =====
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select l.card ? 'route' from public.list_board('러닝인증') l where l.id = pg_temp.get('r1')::uuid), '9 회원 목록(인증) 에 길');
  perform pg_temp.ok((select l.card ? 'route' from public.list_board() l where l.id = pg_temp.get('r1')::uuid), '9 회원 목록(전체) 에 길');
  perform pg_temp.ok((select l.card ? 'route' from public.search_board('길 카드') l where l.id = pg_temp.get('r1')::uuid), '9 회원 찾기에 길');
  perform pg_temp.ok((select g.card ? 'route' and g.card -> 'fields' ->> 'nick' = '인증에이' and g.cat = '러닝인증' and g.body = ''
                        from public.get_board_post(pg_temp.get('r1')::uuid) g), '9 회원 글 읽기에 길 · 닉네임');
  perform pg_temp.ok((select l.card is null from public.list_board('잡담') l limit 1) is not false, '9 다른 말머리 글은 card 빈 값');
  perform pg_temp.ok((select array_agg(cat) from public.board_categories()) = array['질문', '잡담', '훈련', '장비', '대회', '러닝인증', '공지']
                     and (select chip from public.board_categories() where cat = '러닝인증') = '인증', '9 켜짐 = 말머리 목록에 인증(칩 "인증")');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select count(*) > 0 and bool_and(not coalesce(l.card ? 'route', false)) from public.list_board('러닝인증') l), '9 손님 목록(인증) 길 0');
  perform pg_temp.ok((select bool_and(not coalesce(l.card ? 'route', false)) from public.list_board() l), '9 손님 목록(전체) 길 0');
  perform pg_temp.ok((select bool_and(not coalesce(l.card ? 'route', false)) from public.list_board('러닝인증', 'best') l) is not false, '9 손님 베스트 길 0');
  perform pg_temp.ok((select bool_and(not coalesce(l.card ? 'route', false)) from public.search_board('12/12') l), '9 손님 찾기 길 0');
  perform pg_temp.ok((select not (g.card ? 'route') and g.card ? 'items' and g.author_id is null from public.get_board_post(pg_temp.get('r1')::uuid) g),
                     '9 손님 글 읽기: 기록 카드만 · 길 0');
  perform pg_temp.ok((select bool_and(not c.can_write) from public.board_categories() c), '9 손님은 말머리 쓰기 칩 없음');
  perform pg_temp.ok((select count(*) > 0 from public.posts where board_cat = '러닝인증') and not exists (select 1 from public.posts where card ? 'route'),
                     '9 손님이 posts 표를 바로 읽어도(옛 select 권한) 길 0');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '손님', '', pg_temp.card()), '42501');
end $$;
reset role;
-- 길 스위치를 다시 끄면 이미 있는 길도 안 보임(회원도)
update public.feature_flags set enabled = false where key = 'board.cert.route';
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select not (g.card ? 'route') from public.get_board_post(pg_temp.get('r1')::uuid) g), '9 길 스위치 꺼짐 → 회원 읽기에도 길 0');
end $$;
reset role;
update public.feature_flags set enabled = true where key = 'board.cert.route';
-- 베스트 줄에도 같은 규칙(r1 을 베스트로)
update public.posts set best_at = now() where id = pg_temp.get('r1')::uuid;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select not (l.card ? 'route') from public.list_board(null, 'best') l where l.id = pg_temp.get('r1')::uuid), '9 손님 베스트 줄 길 0');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select l.card ? 'route' from public.list_board(null, 'best') l where l.id = pg_temp.get('r1')::uuid), '9 회원 베스트 줄 길');
end $$;
reset role;

-- ===== 10. 차단(어느 쪽이든) = 길 모양을 절대 안 줌 =====
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1b1'), pg_temp.uid('1a1'));   -- B 가 A 를 막음
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1a1'), pg_temp.uid('1c1'));   -- A 가 C 를 막음
do $$ declare v_viewer text; begin
  foreach v_viewer in array array['1b1', '1c1'] loop
    perform pg_temp.login(pg_temp.uid(v_viewer)::text);
    -- 읽는 길이 남아 있더라도(도우미 직접) 길은 빠짐
    perform pg_temp.ok(not (runningbom_private.board_card_view(pg_temp.card_of(pg_temp.get('r1')), '인증에이', pg_temp.uid('1a1'), pg_temp.route_of(pg_temp.get('r1'))) ? 'route'),
                       '10 차단 사이 카드 보기 길 0 (' || v_viewer || ')');
  end loop;
  perform pg_temp.login(pg_temp.uid('1e1')::text);
  perform pg_temp.ok(runningbom_private.board_card_view(pg_temp.card_of(pg_temp.get('r1')), '인증에이', pg_temp.uid('1a1'), pg_temp.route_of(pg_temp.get('r1'))) ? 'route', '10 차단 없는 회원은 길');
end $$;
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.get_board_post(%L)', pg_temp.get('r1')), 'NOT_FOUND');
  perform pg_temp.ok(not exists (select 1 from public.list_board('러닝인증') l where l.id = pg_temp.get('r1')::uuid and l.card ? 'route')
                     and not exists (select 1 from public.list_board(null, 'best') l where l.card ? 'route' and l.author_id = pg_temp.uid('1a1'))
                     and not exists (select 1 from public.search_board('길 카드') l where l.card ? 'route' and l.author_id = pg_temp.uid('1a1')),
                     '10 내가 막은 사람(B → A): 목록 · 베스트 · 찾기 · 글 어디에도 길 0');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.get_board_post(%L)', pg_temp.get('r1')), 'NOT_FOUND');
  perform pg_temp.ok(not exists (select 1 from public.list_board('러닝인증') l where l.card ? 'route' and l.author_id = pg_temp.uid('1a1'))
                     and not exists (select 1 from public.list_board(null, 'best') l where l.card ? 'route' and l.author_id = pg_temp.uid('1a1')),
                     '10 나를 막은 사람(A → C): 목록 · 베스트 · 글 어디에도 길 0');
end $$;
reset role;
delete from public.blocks where blocker_id in (pg_temp.uid('1b1'), pg_temp.uid('1a1'));

-- ===== 11. 인증 글 하루 5개 · 빈 본문 여러 개 =====
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('cc1', pg_temp.cert('12/12 토 · 하나', '', pg_temp.card()) ->> 'id'); end $$;
reset role;
do $$ declare i integer; begin
  for i in 2..5 loop
    perform pg_temp.age(pg_temp.uid('1c1'));
    perform pg_temp.login(pg_temp.uid('1c1')::text);
    set local role authenticated;
    perform pg_temp.cert('12/12 토 · ' || i, '', pg_temp.card());   -- 빈 본문 5개(1시간 안 같은 본문 검사에 안 걸림)
    reset role;
  end loop;
  perform pg_temp.age(pg_temp.uid('1c1'));
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  set local role authenticated;
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '여섯째', '', pg_temp.card()), 'CERT_RATE_LIMIT');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '여섯째', '같은 본문은 막힘', pg_temp.card()), 'CERT_RATE_LIMIT');
  perform pg_temp.ok((select count(*) = 5 from public.posts where author_id = pg_temp.uid('1c1') and board_cat = '러닝인증' and body = ''), '11 빈 본문 인증 글 5개 됨');
  -- 다른 말머리 글은 따로(게시판 하루 10개 안)
  perform pg_temp.ok((public.create_board_post('잡담', '잡담 하나', '인증 한도와 따로') ->> 'id') is not null, '11 인증 한도와 상관없이 잡담은 됨');
  reset role;
end $$;
select pg_temp.aged(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('dup1', pg_temp.cert('12/12 토 · 본문 있음', '같은 말', pg_temp.card()) ->> 'id');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '같은 본문', '같은 말', pg_temp.card()), 'POST_DUPLICATE');
end $$;
reset role;
-- 피드 글 "1시간 안 같은 본문" 막기는 그대로
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform public.create_feed_post('피드 같은 글');
  perform pg_temp.expect_error($q$insert into public.posts(author_id, kind, body, visibility) values (auth.uid(), 'GENERAL', '피드 같은 글', 'PUBLIC')$q$, '같은 글이 이미 올라와 있어요');
end $$;
reset role;

-- ===== 12. 지우기: 글쓴이 = 카드 전부 · 운영 = 길 =====
select pg_temp.aged(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('d1', pg_temp.cert('12/12 토 · 지울 글', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform public.delete_feed_post(pg_temp.get('d1')::uuid);
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'AUTHOR_DELETED' and card is null and body = '' from public.posts where id = pg_temp.get('d1')::uuid)
                     and pg_temp.route_of(pg_temp.get('d1')) is null, '12 글쓴이 지움 → 카드 · 길 바로 0');
  perform pg_temp.ok(pg_temp.log_n(pg_temp.get('d1'), 'posted') = 1 and pg_temp.log_n(pg_temp.get('d1'), 'removed_author_delete') = 1, '12 기록: posted → removed_author_delete');
  update public.posts set status = 'REMOVED' where id = pg_temp.get('r2')::uuid;
  perform pg_temp.ok(pg_temp.route_of(pg_temp.get('r2')) is null and pg_temp.card_of(pg_temp.get('r2')) ? 'items', '12 운영 지움(REMOVED) → 길 0 · 기록 카드 남김');
  perform pg_temp.ok(pg_temp.log_n(pg_temp.get('r2'), 'removed_admin') = 1, '12 기록: removed_admin');
end $$;
-- 신고 가림(QUARANTINED)은 되돌릴 수 있어 남김
select pg_temp.aged(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('q1', pg_temp.cert('12/12 토 · 가릴 글', '', pg_temp.card(pg_temp.route())) ->> 'id'); end $$;
reset role;
update public.posts set status = 'QUARANTINED' where id = pg_temp.get('q1')::uuid;
do $$ begin perform pg_temp.ok(pg_temp.route_of(pg_temp.get('q1')) is not null, '12 신고 가림은 카드 그대로(되돌림 대비 · 읽기에는 글이 안 보임)'); end $$;

-- ===== 13. 위치 동의 거둠 = 올린 길 모양 전부 지움(늘) =====
do $$ declare n integer; v_ver text := (select current_version from public.consent_requirements where consent_type = 'LBS'); begin
  select count(*) into n from runningbom_private.board_cert_routes where user_id = pg_temp.uid('1a1');
  perform pg_temp.ok(n >= 2, '13 거두기 전 A 의 길 글 ' || n || '개');
  insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at) values (pg_temp.uid('1a1'), 'LBS', v_ver, 'REVOKED', now());
  perform pg_temp.ok(not exists (select 1 from runningbom_private.board_cert_routes where user_id = pg_temp.uid('1a1')), '13 LBS 거둠 → A 의 길 모양 0(가린 글 포함)');
  perform pg_temp.ok((select count(*) from runningbom_private.board_route_log where user_id = pg_temp.uid('1a1') and action = 'removed_consent') = n,
                     '13 기록: removed_consent ' || n || '줄');
  perform pg_temp.ok((select count(*) = 0 from public.posts where author_id = pg_temp.uid('1a1') and board_cat = '러닝인증' and card is null and status = 'ACTIVE'),
                     '13 기록 카드는 남음');
  perform pg_temp.ok(not runningbom_private.board_lbs_ok(pg_temp.uid('1a1')), '13 거둔 뒤 board_lbs_ok = false');
end $$;
select pg_temp.aged(pg_temp.uid('1a1'));
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '거둔 뒤 길', '', pg_temp.card(pg_temp.route())), 'ROUTE_CONSENT_REQUIRED');
end $$;
reset role;
-- 새 표(user_consent_events, #233)가 있으면 그 길도: 다시 동의 → 길 → withdraw → 0
do $$ declare v_ver text := (select current_version from public.consent_requirements where consent_type = 'LBS'); j jsonb; begin
  if to_regclass('public.user_consent_events') is null then
    perform pg_temp.ok(not exists (select 1 from pg_trigger where tgname = 'board_lbs_withdrawn' and tgrelid <> 'public.user_consents'::regclass),
                       '13 user_consent_events 없음 → 트리거는 user_consents 에만(#233 뒤 따로 이음)');
    return;
  end if;
  execute 'insert into public.user_consent_events(user_id, consent_type, consent_version, action) values ($1, ''LBS'', $2, ''accept'')' using pg_temp.uid('1b1'), v_ver;
  perform pg_temp.login(pg_temp.uid('1b1')::text);
  j := public.create_board_cert_post('새 표 길', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.ok(j ->> 'route' = 'kept', '13 새 표 accept 뒤 길 됨');
  execute 'insert into public.user_consent_events(user_id, consent_type, consent_version, action) values ($1, ''LBS'', $2, ''withdraw'')' using pg_temp.uid('1b1'), v_ver;
  perform pg_temp.ok(pg_temp.route_of(j ->> 'id') is null, '13 새 표 withdraw → 길 0');
end $$;
-- 읽기도: 동의가 없는 글쓴이의 길은 안 보임(이음이 늦어도)
do $$ begin
  perform pg_temp.login(pg_temp.uid('1b1')::text);
  perform pg_temp.ok(not (runningbom_private.board_card_view(pg_temp.card(), 'x', pg_temp.uid('1d1'), pg_temp.route()) ? 'route'), '13 동의 없는 글쓴이 길은 읽기에서도 0');
  perform pg_temp.ok(runningbom_private.board_card_view(pg_temp.card(), 'x', pg_temp.uid('1c1'), pg_temp.route()) ? 'route', '13 동의 있는 글쓴이 길은 보임');
end $$;

-- ===== 14. 고치기 · 내 길 지우기 =====
select pg_temp.aged(pg_temp.uid('1b1'));
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.put('e1', pg_temp.cert('12/12 토 · 고칠 글', '', pg_temp.card()) ->> 'id');
  j := public.update_board_cert_post(pg_temp.get('e1')::uuid, '12/12 토 · 고친 제목', '한마디 더함');
  perform pg_temp.ok((select title = '12/12 토 · 고친 제목' and body = '한마디 더함' and card ? 'items' and edited_at is not null from public.posts where id = pg_temp.get('e1')::uuid),
                     '14 제목 · 본문 고침(카드 그대로)');
  j := public.update_board_cert_post(pg_temp.get('e1')::uuid, null, '');
  perform pg_temp.ok((select body = '' from public.posts where id = pg_temp.get('e1')::uuid), '14 본문 다시 0자');
  perform pg_temp.expect_error(format('select public.update_board_post(%L, null, %L)', pg_temp.get('e1'), '옛 함수 고치기'), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.update_board_cert_post(%L, %L)', pg_temp.get('r1'), '남의 글'), 'NOT_FOUND');
end $$;
reset role;
-- B 에게 다시 지금 판 동의(옛 표 · 새 시각) → 길 2개 → 하나는 고치기로 빼고 · 나머지는 drop_my_board_routes
do $$ declare v_ver text := (select current_version from public.consent_requirements where consent_type = 'LBS'); begin
  update public.user_consents set occurred_at = now() + interval '1 second' where user_id = pg_temp.uid('1b1') and consent_type = 'LBS' and action = 'ACCEPTED';
  if to_regclass('public.user_consent_events') is not null then
    execute 'insert into public.user_consent_events(user_id, consent_type, consent_version, action, created_at) values ($1, ''LBS'', $2, ''accept'', now() + interval ''2 seconds'')'
      using pg_temp.uid('1b1'), v_ver;
  end if;
  perform pg_temp.ok(runningbom_private.board_lbs_ok(pg_temp.uid('1b1')), '14 B 지금 판 동의');
end $$;
select pg_temp.aged(pg_temp.uid('1b1'));
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('br1', pg_temp.cert('12/12 토 · B 길 하나', '', pg_temp.card(pg_temp.route())) ->> 'id'); end $$;
reset role;
select pg_temp.aged(pg_temp.uid('1b1'));
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.put('br2', pg_temp.cert('12/12 토 · B 길 둘', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform public.update_board_cert_post(pg_temp.get('br1')::uuid, null, null, true);
  perform pg_temp.ok(pg_temp.route_of(pg_temp.get('br1')) is null and pg_temp.card_of(pg_temp.get('br1')) ? 'items', '14 고치기에서 길만 빼기');
  j := public.drop_my_board_routes();
  perform pg_temp.ok((j ->> 'dropped')::integer = 1 and pg_temp.route_of(pg_temp.get('br2')) is null, '14 drop_my_board_routes → 1개');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.log_n(pg_temp.get('br1'), 'removed_by_user') = 1 and pg_temp.log_n(pg_temp.get('br2'), 'removed_by_user') = 1, '14 기록: removed_by_user');
end $$;

-- ===== 15. 피드와 따로 =====
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.list_feed('all', null, null, null, 50) f where f.id in (select id from public.posts where board_cat = '러닝인증')),
                     '15 피드(list_feed)에 인증 글 0');
  perform pg_temp.ok(not exists (select 1 from public.public_posts p where p.id in (select id from public.posts where board_cat = '러닝인증')), '15 public_posts 에 인증 글 0');
end $$;
reset role;

-- ===== 16. 권한 =====
do $$ declare f text; begin
  foreach f in array array['list_board(text,text,timestamptz,uuid,integer)', 'search_board(text,text,timestamptz,uuid,integer)', 'get_board_post(uuid)', 'board_categories()'] loop
    perform pg_temp.ok(has_function_privilege('anon', 'public.' || f, 'execute') and has_function_privilege('authenticated', 'public.' || f, 'execute'), '16 손님도 ' || f);
  end loop;
  foreach f in array array['create_board_cert_post(text,text,jsonb)', 'update_board_cert_post(uuid,text,text,boolean)', 'drop_my_board_routes()', 'board_cert_route_ok()'] loop
    perform pg_temp.ok(not has_function_privilege('anon', 'public.' || f, 'execute') and has_function_privilege('authenticated', 'public.' || f, 'execute'), '16 회원만 ' || f);
  end loop;
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'runningbom_private'::regnamespace
                                   and p.proname in ('board_cert_limit', 'board_cats', 'board_cert_on', 'board_card_key_bad', 'board_card_bad_key', 'board_card_num',
                                                     'board_card_text', 'board_card_clean', 'board_card_noroute', 'board_card_view', 'board_card_rows', 'board_cert_guard', 'board_cert_clear',
                                                     'board_lbs_ok', 'board_strip_routes', 'board_lbs_withdrawn', 'board_route_log_write')
                                   and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))),
                     '16 비공개 도우미는 밖에서 못 부름');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.board_cert_routes', 'select')
                     and not has_table_privilege('anon', 'runningbom_private.board_cert_routes', 'select'), '16 길 모양 표는 API 0');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.board_route_log', 'select')
                     and not has_table_privilege('anon', 'runningbom_private.board_route_log', 'select'), '16 길 기록 표는 운영만');
  perform pg_temp.ok(not has_column_privilege('authenticated', 'public.posts', 'card', 'insert')
                     and not has_column_privilege('authenticated', 'public.posts', 'card', 'update'), '16 card 직접 쓰기 권한 없음');
end $$;

-- ===== 17. 직접 쓰는 길(운영 SQL · 권한 있는 연결)도 같은 검사 =====
do $$ begin
  perform pg_temp.login(pg_temp.uid('1b1')::text);
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card() || '{"lat":1}'::jsonb, pg_temp.get('br1')), 'CARD_BANNED_KEY');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card(pg_temp.route(60, 100)), pg_temp.get('br1')), 'ROUTE_TRIM');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card(),
                                      (select id from public.posts where author_id = pg_temp.uid('1b1') and board_cat is null limit 1)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('update public.posts set board_cat = %L where id = %L', '잡담', pg_temp.get('br1')), 'INVALID_INPUT');
  perform pg_temp.login(pg_temp.uid('1e1')::text);
  update public.posts set card = pg_temp.card(pg_temp.route()) where id = pg_temp.get('y1')::uuid;
  perform pg_temp.ok(pg_temp.route_of(pg_temp.get('y1')) is null and not (pg_temp.card_of(pg_temp.get('y1')) ? 'route'), '17 직접 고쳐도 19세 미만 길은 빠짐');
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  update public.posts set card = pg_temp.card(pg_temp.route()) where id = pg_temp.get('cc1')::uuid;
  perform pg_temp.ok(not (pg_temp.card_of(pg_temp.get('cc1')) ? 'route') and pg_temp.route_of(pg_temp.get('cc1')) is null, '17 직접 쓰기로 온 길은 검사 뒤 버림(길은 함수로만)');
end $$;

-- ===== 18. 인증 스위치 다시 끔 = 인증 글은 어디서나 준비 중(BOARD_OFF · 게시판 꺼짐과 같음) · 댓글 · 추천 막힘 · 자료는 그대로 =====
update public.feature_flags set enabled = true where key = 'board.cert.route';
select pg_temp.aged(pg_temp.uid('1c1'));
-- 켜져 있을 때: C 의 길 있는 인증 글에 K 가 댓글 · 추천 → 됨
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := pg_temp.cert('12/12 토 · 꺼짐 시험', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.put('off1', j ->> 'id');
  perform pg_temp.ok(j ->> 'route' = 'kept', '18 켜짐: C 인증 글 · 길 저장');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ declare c jsonb; begin
  c := public.add_board_comment(pg_temp.get('off1')::uuid, '켜짐 댓글');
  perform pg_temp.put('off1c', c ->> 'id');
  perform public.add_board_comment(pg_temp.get('off1')::uuid, '켜짐 답글', (c ->> 'id')::uuid);
  perform pg_temp.ok((public.recommend_post(pg_temp.get('off1')::uuid) ->> 'up_count')::integer = 1, '18 켜짐: 댓글 · 답글 · 추천 됨');
  perform pg_temp.ok((select count(*) from public.list_board_comments(pg_temp.get('off1')::uuid)) = 2
                     and (select l.card ? 'route' from public.get_board_post(pg_temp.get('off1')::uuid) l), '18 켜짐: 댓글 목록 · 글(카드 · 길) 읽힘');
end $$;
reset role;
create temp table n18 as select (select count(*) from public.comments) as comments, (select count(*) from public.reactions) as reactions,
  coalesce((select count(*) from public.meet_notifications), 0) as notes;
grant select on n18 to authenticated;
update public.feature_flags set enabled = false where key = 'board.cert.enabled';

-- 꺼짐: 회원(K)
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.list_board(null, 'latest', null, null, 50) l where l.cat = '러닝인증')
                     and not exists (select 1 from public.list_board(null, 'best', null, null, 50) l where l.cat = '러닝인증')
                     and not exists (select 1 from public.search_board('12/12') l where l.cat = '러닝인증'), '18 꺼짐 → 목록 · 베스트 · 찾기에 인증 글 0');
  perform pg_temp.expect_error($q$select public.list_board('러닝인증')$q$, 'BOARD_OFF');
  perform pg_temp.expect_error(format('select * from public.get_board_post(%L)', pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select * from public.list_board_comments(%L)', pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('off1'), '꺼짐 댓글'), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L, %L)', pg_temp.get('off1'), '꺼짐 답글', pg_temp.get('off1c')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.recommend_post(%L, true)', pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '꺼짐', '', pg_temp.card()), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.update_board_cert_post(%L, %L)', pg_temp.get('k1'), '새 제목'), 'BOARD_OFF');
  perform pg_temp.ok(not exists (select 1 from public.board_categories() where cat = '러닝인증'), '18 말머리 목록에 인증 0');
  perform pg_temp.ok((public.drop_my_board_routes() ->> 'dropped')::integer = 0, '18 꺼져도 내 길 지우기는 됨');
  -- 게시판 다른 글은 그대로
  perform pg_temp.ok(exists (select 1 from public.list_board(null, 'latest', null, null, 50)), '18 꺼짐: 다른 말머리 목록은 그대로');
end $$;
reset role;
-- 꺼짐: 손님
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.get_board_post(%L)', pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select * from public.list_board_comments(%L)', pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.list_board('러닝인증')$q$, 'BOARD_OFF');
  perform pg_temp.ok(not exists (select 1 from public.list_board(null, 'latest', null, null, 50) l where l.cat = '러닝인증'), '18 꺼짐: 손님 목록에 인증 0');
end $$;
reset role;
-- 꺼짐: 운영은 읽기 미리 보기만 · 댓글 · 추천은 운영도 막힘(알림이 생기지 않게)
select pg_temp.login(pg_temp.uid('1f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.get_board_post(pg_temp.get('off1')::uuid)) = 1, '18 꺼짐: 운영은 주소로 읽기(미리 보기)');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('off1'), '운영 댓글'), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.recommend_post(%L, true)', pg_temp.get('off1')), 'BOARD_OFF');
end $$;
reset role;
-- 꺼짐: 표에 바로 넣는 길(트리거)도 막힘 — 댓글 · 답글 · 추천 · 인증 글
do $$ begin
  perform pg_temp.login(pg_temp.uid('1e1')::text);
  perform pg_temp.expect_error($q$insert into public.posts(author_id, kind, body, visibility, board_cat, title) values (auth.uid(), 'GENERAL', '직접', 'PUBLIC', '러닝인증', '직접 넣기')$q$, 'BOARD_OFF');
  perform pg_temp.expect_error(format($q$insert into public.comments(post_id, author_id, body) values (%L, auth.uid(), '직접 댓글')$q$, pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format($q$insert into public.comments(post_id, author_id, body, parent_id) values (%L, auth.uid(), '직접 답글', %L)$q$, pg_temp.get('off1'), pg_temp.get('off1c')), 'BOARD_OFF');
  perform pg_temp.expect_error(format($q$insert into public.reactions(post_id, user_id, kind) values (%L, auth.uid(), 'CHEER')$q$, pg_temp.get('off1')), 'BOARD_OFF');
  perform pg_temp.login('');
  perform pg_temp.expect_error(format($q$insert into public.comments(post_id, author_id, body) values (%L, %L, '운영 SQL 댓글')$q$, pg_temp.get('off1'), pg_temp.uid('1e1')), 'BOARD_OFF');
  perform pg_temp.expect_error(format($q$update public.comments set body = '고침' where id = %L$q$, pg_temp.get('off1c')), 'BOARD_OFF');
  perform pg_temp.ok((select comments from n18) = (select count(*) from public.comments) and (select reactions from n18) = (select count(*) from public.reactions)
                     and (select notes from n18) = coalesce((select count(*) from public.meet_notifications), 0), '18 꺼짐: 댓글 · 추천 · 알림 줄 0개 늘어남');
  perform pg_temp.ok(pg_temp.card_of(pg_temp.get('off1')) is not null and pg_temp.route_of(pg_temp.get('off1')) is not null, '18 꺼짐: 카드 · 길 자료는 그대로');
end $$;
-- 꺼진 동안 운영이 글을 지우면 댓글 상태 바꾸기(⑲ board_post_gone)는 막히지 않음 — 다른 글로 확인하지 않고 트리거 열만 봄
do $$ begin
  perform pg_temp.ok((select pg_get_triggerdef(t.oid) from pg_trigger t where t.tgname = 'board_cert_lock' and t.tgrelid = 'public.comments'::regclass) !~ 'status',
                     '18 댓글 막기는 status 바꾸기에 안 걸림');
end $$;

-- 다시 켬 = 그대로 다시 보임 · 댓글 · 추천 됨
update public.feature_flags set enabled = true where key = 'board.cert.enabled';
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select l.card ? 'route' and l.comment_count = 2 and l.up_count = 1 from public.get_board_post(pg_temp.get('off1')::uuid) l), '18 다시 켬: 글 · 카드 · 길 · 댓글 수 · 추천 그대로');
  perform pg_temp.ok(exists (select 1 from public.list_board('러닝인증') l where l.id = pg_temp.get('off1')::uuid), '18 다시 켬: 인증 목록에 다시 보임');
  perform public.add_board_comment(pg_temp.get('off1')::uuid, '다시 켬 댓글');
  perform pg_temp.ok((select count(*) from public.list_board_comments(pg_temp.get('off1')::uuid)) = 3, '18 다시 켬: 댓글 됨');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select not (l.card ? 'route') from public.get_board_post(pg_temp.get('off1')::uuid) l), '18 다시 켬: 손님은 읽기 · 길 없음');
end $$;
reset role;

-- ===== 19. 표를 바로 읽기(손님 · 회원 · RESTRICTIVE 정책): 인증 꺼짐 = 러닝인증 줄 0 · 피드 · 다른 말머리는 그대로 =====
select pg_temp.aged(pg_temp.uid('1d1'));
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('q19', public.create_board_post('질문', '표 읽기 시험 질문', '질문 본문') ->> 'id'); end $$;
reset role;
insert into public.posts(author_id, kind, body, visibility) values (pg_temp.uid('1d1'), 'GENERAL', '표 읽기 시험 피드 글', 'PUBLIC');
create function pg_temp.seen19() returns table (cert bigint, board bigint, feed bigint) language sql as $$
  select count(*) filter (where board_cat = '러닝인증'), count(*) filter (where board_cat is not null and board_cat <> '러닝인증'), count(*) filter (where board_cat is null)
    from public.posts $$;
grant execute on function pg_temp.seen19() to anon, authenticated;
-- 켜짐
create temp table s19 as select 'x'::text as who, 0::bigint as cert, 0::bigint as board, 0::bigint as feed limit 0;
grant select, insert on s19 to anon, authenticated;
select pg_temp.login(''); set local role anon;
insert into s19 select 'anon_on', * from pg_temp.seen19();
reset role;
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
insert into s19 select 'member_on', * from pg_temp.seen19();
reset role;
update public.feature_flags set enabled = false where key = 'board.cert.enabled';
select pg_temp.login(''); set local role anon;
insert into s19 select 'anon_off', * from pg_temp.seen19();
reset role;
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
insert into s19 select 'member_off', * from pg_temp.seen19();
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.posts where id = pg_temp.get('k1')::uuid), '19 꺼짐: 내 인증 글도 표로는 안 나옴');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1f9')::text); set local role authenticated;
insert into s19 select 'admin_off', * from pg_temp.seen19();
reset role;
update public.feature_flags set enabled = true where key = 'board.cert.enabled';
-- 게시판 꺼짐(⑲ posts_board_switch_gate)과 함께: 인증 켜짐이어도 게시판 꺼짐이면 0 · 피드는 그대로
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(''); set local role anon;
insert into s19 select 'anon_boardoff', * from pg_temp.seen19();
reset role;
update public.feature_flags set enabled = true where key = 'board.enabled';
select pg_temp.login(''); set local role anon;
insert into s19 select 'anon_on2', * from pg_temp.seen19();
reset role;
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
insert into s19 select 'member_on2', * from pg_temp.seen19();
reset role;
do $$
declare a record; m record; ao record; mo record; ad record; a2 record; m2 record;
begin
  select * into a from s19 where who = 'anon_on'; select * into m from s19 where who = 'member_on';
  select * into ao from s19 where who = 'anon_off'; select * into mo from s19 where who = 'member_off';
  select * into ad from s19 where who = 'admin_off'; select * into a2 from s19 where who = 'anon_on2'; select * into m2 from s19 where who = 'member_on2';
  perform pg_temp.ok(a.cert > 0 and m.cert > 0 and a.board > 0 and a.feed > 0, format('19 둘 다 켜짐: 손님 · 회원 표 읽기에 인증 줄 있음(손님 %s · 회원 %s)', a.cert, m.cert));
  perform pg_temp.ok(ao.cert = 0 and mo.cert = 0, '19 인증 꺼짐 · 게시판 켜짐: 손님 · 회원 표 읽기 인증 줄 0');
  perform pg_temp.ok(ao.board = a.board and mo.board = m.board, format('19 인증 꺼짐: 다른 게시판 줄은 그대로(손님 %s · 회원 %s)', ao.board, mo.board));
  perform pg_temp.ok(ao.feed = a.feed and mo.feed = m.feed, '19 인증 꺼짐: 피드 줄 그대로');
  perform pg_temp.ok(ad.cert > 0, '19 인증 꺼짐: 운영은 미리 보기');
  perform pg_temp.ok((select cert = 0 and board = 0 and feed = a.feed from s19 where who = 'anon_boardoff'), '19 게시판 꺼짐 · 인증 켜짐: 손님 표 읽기 게시판 · 인증 0 · 피드 그대로');
  perform pg_temp.ok(a2 = row(a2.who, a.cert, a.board, a.feed)::s19 and m2 = row(m2.who, m.cert, m.board, m.feed)::s19, '19 다시 켬: 같은 줄 수');
  perform pg_temp.ok((select count(*) from pg_policies where tablename = 'posts' and policyname = 'posts_cert_switch_gate' and permissive = 'RESTRICTIVE' and cmd = 'SELECT'
                        and roles @> array['anon', 'authenticated']::name[]) = 1, '19 RESTRICTIVE 읽기 정책 posts_cert_switch_gate(손님 · 회원)');
end $$;

-- ===== 20. 보일 면(faces): 길 면을 빼면 길 자료는 서버에 0 · 서버가 길을 빼면 faces 에서도 "route" 뺌 =====
create function pg_temp.clean_err(p_card jsonb, p_user text) returns text language plpgsql as $$
declare v_code text; v_hint text;
begin
  perform runningbom_private.board_card_clean(p_card, pg_temp.uid(p_user), null);
  return 'ok';
exception when others then
  get stacked diagnostics v_code = message_text, v_hint = pg_exception_hint;
  return v_code || ' ' || coalesce(v_hint, '');
end $$;
create function pg_temp.faces_of(p_id text) returns jsonb language sql security definer as $$ select card -> 'faces' from public.posts where id = p_id::uuid $$;
-- 20-1 · 20-2 모양 · 거절
do $$ declare v jsonb; f jsonb; v_bad jsonb; begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card() || '{"faces":["stats"]}', pg_temp.uid('1c1')) -> 'faces' = '["stats"]', '20 faces ["stats"] 그대로');
  perform pg_temp.ok(not (runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()) || '{"routeLocked":true}', pg_temp.uid('1c1')) ? 'routeLocked'), '20 보낸 routeLocked 는 모르는 이름으로 버림');
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()) || '{"faces":["stats","route"]}', pg_temp.uid('1c1')) -> 'faces' = '["route","stats"]',
                     '20 faces 순서 뜻 없음 → 저장은 route · stats 순');
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()) || '{"faces":["route"]}', pg_temp.uid('1c1')) -> 'faces' = '["route"]', '20 faces ["route"] 그대로(길 있음)');
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()) || '{"faces":["route","stats"]}', pg_temp.uid('1c1')) -> 'faces' = '["route","stats"]', '20 faces ["route","stats"] + 길');
  -- 길 없이 길 면을 고름(실내) = 받음 · faces 그대로(check.ts 와 같음)
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card() || '{"faces":["route","stats"]}', pg_temp.uid('1c1')) -> 'faces' = '["route","stats"]', '20 실내 faces ["route","stats"] 받음 · 그대로');
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card() || '{"faces":["stats","route"]}', pg_temp.uid('1c1')) -> 'faces' = '["route","stats"]', '20 실내 faces ["stats","route"] → route · stats 순');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || '{"faces":[]}', '1c1') = 'CARD_INVALID faces', '20 빈 faces(길 없음) → CARD_INVALID · faces');
  foreach v_bad in array array['[]', '["stats","stats"]', '["route","route"]', '["map"]', '["stats","map"]', '["route","map"]', '["photo"]', '["Route"]', '["Route","stats"]',
                               '[1]', '[1,2]', '[null]', '[["stats"]]', '"stats"', '"route,stats"', 'null', '{"route":true}', '1', '["route","stats","route"]', '["route","stats","stats"]']::jsonb[] loop
    perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || jsonb_build_object('faces', v_bad), '1c1') = 'CARD_INVALID faces', '20 faces 거절 ' || v_bad::text || ' → CARD_INVALID · faces');
  end loop;
  -- 20-3 옛 카드(faces 없음) = route 있으면 둘 다 · 없으면 stats 만 · 저장은 faces 를 붙여서
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card(), pg_temp.uid('1c1')) -> 'faces' = '["stats"]', '20 옛 카드 길 없음 → faces ["stats"]');
  perform pg_temp.ok(runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()), pg_temp.uid('1c1')) -> 'faces' = '["route","stats"]', '20 옛 카드 길 있음 → faces ["route","stats"]');
  -- 20-4 길 면을 뺐는데 길이 옴 → ROUTE_NOT_CHOSEN · route.face(길 모양이 틀려도 이것 먼저)
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card(pg_temp.route()) || '{"faces":["stats"]}', '1c1') = 'ROUTE_NOT_CHOSEN route.face', '20 faces 에 route 없음 + 길 → ROUTE_NOT_CHOSEN · route.face');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card(pg_temp.route(60, 0)) || '{"faces":["stats"]}', '1c1') = 'ROUTE_NOT_CHOSEN route.face', '20 틀린 길(trim 0)이어도 ROUTE_NOT_CHOSEN 먼저');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card(pg_temp.route(60, 300)) || '{"faces":["stats"]}', '1c1') = 'ROUTE_NOT_CHOSEN route.face', '20 틀린 길(trim 300)이어도 ROUTE_NOT_CHOSEN 먼저');
  foreach v_bad in array array['{}', '{"ar":1.6}', '{"trim":200}', '{"pts":[]}', 'null', '[1]']::jsonb[] loop
    perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || jsonb_build_object('faces', '["stats"]'::jsonb, 'route', v_bad), '1c1') = 'ROUTE_NOT_CHOSEN route.face',
                       '20 faces ["stats"] + route 칸 ' || v_bad::text || ' → ROUTE_NOT_CHOSEN');
  end loop;
  -- 검사 순서: v · theme · date · side · faces · items · total · fields · route.face · route
  perform pg_temp.ok(pg_temp.clean_err(jsonb_set(pg_temp.card() || '{"faces":[]}', '{side}', '"up"'), '1c1') = 'CARD_INVALID side', '20 순서: side 가 faces 앞');
  perform pg_temp.ok(pg_temp.clean_err(jsonb_set(pg_temp.card() || '{"faces":["x"]}', '{items}', '[]'), '1c1') = 'CARD_INVALID faces', '20 순서: faces 가 items 앞');
  perform pg_temp.ok(pg_temp.clean_err(jsonb_set(pg_temp.card(pg_temp.route()) || '{"faces":["stats"]}', '{fields}', '{"feel":"great"}'), '1c1') = 'CARD_INVALID fields.feel', '20 순서: fields 가 route.face 앞');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card(pg_temp.route()) || '{"faces":["stats"]}', '1e1') = 'ROUTE_NOT_CHOSEN route.face', '20 19세 미만도 거절(길은 서버로 안 옴)');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card(pg_temp.route()) || '{"faces":[]}', '1c1') = 'CARD_INVALID faces', '20 빈 faces + 길 → faces 먼저');
  -- 20-5 ar 는 route 안에만 · stats 쪽에 길에서 나온 것 없음 · 지역(fields.region)은 그대로
  v := runningbom_private.board_card_clean(pg_temp.card(pg_temp.route()) || '{"faces":["route"],"ar":1.6}', pg_temp.uid('1c1'));
  perform pg_temp.ok(v -> 'route' ? 'ar' and not ((v - 'route')::text ~ '"(ar|pts|trim)"'), '20 ar · pts · trim 는 route 안에만');
  perform pg_temp.ok(v -> 'fields' ->> 'region' = '서울 마포구', '20 faces ["route"] 여도 fields.region 그대로');
  -- 20-7 크기 · 금지 이름 규칙 그대로 · faces 도 4KB 에 셈
  v := pg_temp.card() || '{"pad":""}';
  v := v || jsonb_build_object('pad', repeat('a', 4090 - runningbom_private.board_json_bytes(v)));
  perform pg_temp.ok(runningbom_private.board_json_bytes(v) = 4090 and pg_temp.clean_err(v, '1c1') = 'ok', '20 4,090 바이트 카드 됨');
  perform pg_temp.ok(pg_temp.clean_err(v || '{"faces":["stats"]}', '1c1') = 'CARD_TOO_BIG too_big', '20 faces 를 더해 4KB 넘음 → CARD_TOO_BIG');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || '{"faces":["stats"],"lat":1}', '1c1') = 'CARD_BANNED_KEY forbidden:lat', '20 금지 이름 그대로');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || '{"faces":["위치"]}', '1c1') = 'CARD_INVALID faces', '20 faces 값은 이름 검사가 아니라 faces 거절');
end $$;
-- 올리기(함수): 저장 faces · ROUTE_NOT_CHOSEN 이면 아무것도 안 남음
do $$ declare j jsonb; n integer := (select count(*) from public.posts); m integer := (select count(*) from runningbom_private.board_cert_routes); begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.aged(pg_temp.uid('1c1'));
  perform pg_temp.expect_error(format('select public.create_board_cert_post(%L, %L, %L::jsonb)', '면 시험', '', pg_temp.card(pg_temp.route()) || '{"faces":["stats"]}'), 'ROUTE_NOT_CHOSEN');
  perform pg_temp.ok((select count(*) from public.posts) = n and (select count(*) from runningbom_private.board_cert_routes) = m, '20 ROUTE_NOT_CHOSEN → 글 · 길 0');
  j := pg_temp.cert('12/12 토 · 면 둘', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.put('f1', j ->> 'id');
  perform pg_temp.ok(j ->> 'route' = 'kept' and pg_temp.faces_of(j ->> 'id') = '["route","stats"]' and pg_temp.route_of(j ->> 'id') is not null
                     and not (pg_temp.card_of(j ->> 'id') ? 'route'), '20 옛 카드 + 길 → 저장 faces ["route","stats"] · 길은 따로');
  perform pg_temp.aged(pg_temp.uid('1c1'));
  j := pg_temp.cert('12/12 토 · 길 면만', '', pg_temp.card(pg_temp.route()) || '{"faces":["route"]}');
  perform pg_temp.put('f2', j ->> 'id');
  perform pg_temp.ok(j ->> 'route' = 'kept' and pg_temp.faces_of(j ->> 'id') = '["route"]', '20 faces ["route"] 저장');
  perform pg_temp.aged(pg_temp.uid('1c1'));
  j := pg_temp.cert('12/12 토 · 실내 두 면', '', pg_temp.card() || '{"faces":["stats","route"]}');
  perform pg_temp.put('f5', j ->> 'id');
  perform pg_temp.ok(j ->> 'route' is null and pg_temp.faces_of(j ->> 'id') = '["route","stats"]' and pg_temp.route_of(j ->> 'id') is null, '20 실내 + faces ["route","stats"] 저장 그대로');
  perform pg_temp.aged(pg_temp.uid('1c1'));
  j := pg_temp.cert('12/12 토 · 기록 면만', '', pg_temp.card() || '{"faces":["stats"],"routeLocked":true}');
  perform pg_temp.put('f3', j ->> 'id');
  perform pg_temp.ok(pg_temp.faces_of(j ->> 'id') = '["stats"]' and pg_temp.route_of(j ->> 'id') is null
                     and (select array_agg(k order by k) from jsonb_object_keys(pg_temp.card_of(j ->> 'id')) k) = array['date', 'faces', 'fields', 'items', 'side', 'theme', 'total', 'v'],
                     '20 faces ["stats"] 저장 · 맨 위 이름(보낸 routeLocked 버림)');
end $$;
-- 읽기: 손님 + 길 스위치 켜짐 + 글쓴이 동의 = 잠긴 길 칸(routeLocked · faces 에 "route" 남김 · 길 자료 0)
--       차단 · 길 꺼짐 · 글쓴이 동의 없음 = faces 에서도 "route" 뺌 · routeLocked 없음 · 회원은 길 그대로(routeLocked 없음)
create function pg_temp.no_route_data(c jsonb) returns boolean language sql immutable as $$
  select not (c ? 'route') and (c::text !~ '"(pts|ar|trim)"') $$;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select g.card -> 'faces' = '["route","stats"]' and g.card -> 'routeLocked' = 'true' and pg_temp.no_route_data(g.card)
                        from public.get_board_post(pg_temp.get('f1')::uuid) g), '20 손님 읽기(조건 다 맞음): routeLocked · faces ["route","stats"] · 길 자료 0');
  perform pg_temp.ok((select g.card -> 'faces' = '["route"]' and g.card -> 'routeLocked' = 'true' and pg_temp.no_route_data(g.card)
                        from public.get_board_post(pg_temp.get('f2')::uuid) g), '20 손님 읽기 faces ["route"] 글: 잠긴 길 칸 · 길 자료 0');
  perform pg_temp.ok((select count(*) = 2 and bool_and(l.card -> 'routeLocked' = 'true' and l.card -> 'faces' ? 'route' and pg_temp.no_route_data(l.card))
                        from public.list_board('러닝인증') l where l.id in (pg_temp.get('f1')::uuid, pg_temp.get('f2')::uuid)), '20 손님 목록: 잠긴 길 칸 · 길 자료 0');
  perform pg_temp.ok((select bool_and(pg_temp.no_route_data(l.card)) from public.list_board('러닝인증') l), '20 손님 목록 전체 길 자료 0');
  perform pg_temp.ok((select bool_and(pg_temp.no_route_data(l.card)) from public.search_board('12/12', '러닝인증') l), '20 손님 찾기 길 자료 0');
  perform pg_temp.ok((select g.card -> 'faces' = '["route","stats"]' and not (g.card ? 'routeLocked') and not (g.card ? 'route') from public.get_board_post(pg_temp.get('f5')::uuid) g),
                     '20 손님 읽기 실내 글(저장된 길 없음): faces 그대로 · routeLocked 없음');
  perform pg_temp.ok((select g.card -> 'faces' = '["stats"]' and not (g.card ? 'routeLocked') from public.get_board_post(pg_temp.get('f3')::uuid) g), '20 손님 읽기 기록 면만: routeLocked 없음');
end $$;
reset role;
-- 손님 + 글쓴이 동의 없음(K) = routeLocked 없음 · route 뺌
do $$ begin
  perform pg_temp.login('');
  perform pg_temp.ok((select not (v ? 'routeLocked') and v -> 'faces' = '["stats"]' and pg_temp.no_route_data(v)
                        from runningbom_private.board_card_view(pg_temp.card() || '{"faces":["route","stats"]}', 'x', pg_temp.uid('1d1'), pg_temp.route()) v),
                     '20 손님 · 글쓴이 동의 없음: routeLocked 없음 · faces ["stats"]');
  perform pg_temp.ok((select v -> 'routeLocked' = 'true' and v -> 'faces' = '["route","stats"]' and pg_temp.no_route_data(v)
                        from runningbom_private.board_card_view(pg_temp.card() || '{"faces":["route","stats"]}', 'x', pg_temp.uid('1c1'), pg_temp.route()) v),
                     '20 손님 · 글쓴이 동의 있음: routeLocked');
end $$;
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select g.card -> 'faces' = '["route","stats"]' and g.card ? 'route' and not (g.card ? 'routeLocked') from public.get_board_post(pg_temp.get('f1')::uuid) g),
                     '20 회원 읽기 faces ["route","stats"] · 길 · routeLocked 없음');
  perform pg_temp.ok((select bool_and(not (l.card ? 'routeLocked')) from public.list_board('러닝인증') l), '20 회원 목록 routeLocked 0');
end $$;
reset role;
-- 차단 사이(A 가 C 를 막음 · 어느 쪽이든): faces 에 route 0 · routeLocked 없음
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1a1'), pg_temp.uid('1c1'));
do $$ declare v jsonb; v_who text; begin
  foreach v_who in array array['1a1', '1c1'] loop
    perform pg_temp.login(pg_temp.uid(v_who)::text);
    v := runningbom_private.board_card_view(pg_temp.card_of(pg_temp.get('f1')), 'x', pg_temp.uid(case when v_who = '1a1' then '1c1' else '1a1' end), pg_temp.route());
    perform pg_temp.ok(v -> 'faces' = '["stats"]' and not (v ? 'routeLocked') and pg_temp.no_route_data(v), '20 차단 사이(' || v_who || ' 가 읽음) faces ["stats"] · routeLocked 없음');
  end loop;
end $$;
delete from public.blocks where blocker_id = pg_temp.uid('1a1');
-- 20-6 서버가 길을 빼는 길마다 저장 faces 도
-- (가) 길 스위치 꺼짐
update public.feature_flags set enabled = false where key = 'board.cert.route';
do $$ declare j jsonb; begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.ok((select g.card -> 'faces' = '["stats"]' from public.get_board_post(pg_temp.get('f1')::uuid) g), '20 길 꺼짐: 회원 읽기도 faces ["stats"]');
  perform pg_temp.login('');
  perform pg_temp.ok((select g.card -> 'faces' = '["stats"]' and not (g.card ? 'routeLocked') and pg_temp.no_route_data(g.card) from public.get_board_post(pg_temp.get('f1')::uuid) g),
                     '20 길 꺼짐: 손님 routeLocked 없음 · faces ["stats"]');
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.aged(pg_temp.uid('1c1'));
  j := pg_temp.cert('12/12 토 · 꺼짐 둘', '', pg_temp.card(pg_temp.route()));
  perform pg_temp.ok(j ->> 'route' = 'off' and pg_temp.faces_of(j ->> 'id') = '["stats"]' and pg_temp.route_of(j ->> 'id') is null, '20 길 꺼짐 올리기 → 저장 faces ["stats"]');
  perform pg_temp.aged(pg_temp.uid('1c1'));
  j := pg_temp.cert('12/12 토 · 꺼짐 길만', '', pg_temp.card(pg_temp.route()) || '{"faces":["route"]}');
  perform pg_temp.ok(j ->> 'route' = 'off' and pg_temp.faces_of(j ->> 'id') = '[]', '20 길 꺼짐 + faces ["route"] → 저장 faces []');
end $$;
update public.feature_flags set enabled = true where key = 'board.cert.route';
-- (나) 만 19세 미만
do $$ declare j jsonb; begin
  perform pg_temp.login(pg_temp.uid('1e1')::text);
  perform pg_temp.aged(pg_temp.uid('1e1'));
  j := pg_temp.cert('12/12 토 · 어린이 길', '', pg_temp.card(pg_temp.route()) || '{"faces":["stats","route"]}');
  perform pg_temp.ok(j ->> 'route' = 'age' and pg_temp.faces_of(j ->> 'id') = '["stats"]' and pg_temp.route_of(j ->> 'id') is null, '20 19세 미만 → 저장 faces ["stats"]');
end $$;
-- (다) 고치기에서 길 빼기 · (라) 내 길 전부 지우기 · 기록은 한 줄씩
do $$ declare j jsonb; begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform public.update_board_cert_post(pg_temp.get('f1')::uuid, null, null, true);
  perform pg_temp.ok(pg_temp.route_of(pg_temp.get('f1')) is null and pg_temp.faces_of(pg_temp.get('f1')) = '["stats"]'
                     and (select title = '12/12 토 · 면 둘' from public.posts where id = pg_temp.get('f1')::uuid), '20 고치기 길 빼기 → faces ["stats"]');
  perform pg_temp.ok(pg_temp.log_n(pg_temp.get('f1'), 'removed_by_user') = 1, '20 고치기 길 빼기 기록 한 줄');
  j := public.drop_my_board_routes();
  perform pg_temp.ok(pg_temp.route_of(pg_temp.get('f2')) is null and pg_temp.faces_of(pg_temp.get('f2')) = '[]'
                     and not exists (select 1 from public.posts where author_id = pg_temp.uid('1c1') and card -> 'faces' ? 'route' and id <> pg_temp.get('f5')::uuid), '20 내 길 전부 지우기 → faces ["route"] 글은 []');
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('f3')) = '["stats"]' and pg_temp.faces_of(pg_temp.get('f5')) = '["route","stats"]', '20 길 없던 글 faces 그대로(실내 두 면 포함)');
end $$;
-- (마) 위치 동의 거둠(B) · (바) 운영 지움 · (사) 글쓴이 지움 · 신고 가림은 그대로 · 길 줄만 지움(줄 삭제)
do $$ declare v_ver text := (select current_version from public.consent_requirements where consent_type = 'LBS'); begin
  perform pg_temp.login(pg_temp.uid('1b1')::text);
  perform pg_temp.aged(pg_temp.uid('1b1'));
  perform pg_temp.put('g1', pg_temp.cert('12/12 토 · B 면 하나', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform pg_temp.aged(pg_temp.uid('1b1'));
  perform pg_temp.put('g2', pg_temp.cert('12/12 토 · B 면 둘', '', pg_temp.card(pg_temp.route()) || '{"faces":["route"]}') ->> 'id');
  perform pg_temp.aged(pg_temp.uid('1b1'));
  perform pg_temp.put('g3', pg_temp.cert('12/12 토 · B 운영 지움', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform pg_temp.aged(pg_temp.uid('1b1'));
  perform pg_temp.put('g4', pg_temp.cert('12/12 토 · B 가림', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform pg_temp.aged(pg_temp.uid('1b1'));
  perform pg_temp.put('g5', pg_temp.cert('12/12 토 · B 줄 삭제', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform pg_temp.ok((select count(*) from runningbom_private.board_cert_routes where post_id in (pg_temp.get('g1')::uuid, pg_temp.get('g2')::uuid, pg_temp.get('g3')::uuid,
                        pg_temp.get('g4')::uuid, pg_temp.get('g5')::uuid)) = 5, '20 B 길 글 5개');
  -- 길 줄만 지움(운영 SQL · 이유 없음 = removed_row)
  delete from runningbom_private.board_cert_routes where post_id = pg_temp.get('g5')::uuid;
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('g5')) = '["stats"]' and pg_temp.log_n(pg_temp.get('g5'), 'removed_row') = 1, '20 길 줄만 지움 → faces ["stats"]');
  update public.posts set status = 'REMOVED' where id = pg_temp.get('g3')::uuid;
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('g3')) = '["stats"]' and pg_temp.route_of(pg_temp.get('g3')) is null and pg_temp.log_n(pg_temp.get('g3'), 'removed_admin') = 1,
                     '20 운영 지움(REMOVED) → faces ["stats"]');
  update public.posts set status = 'QUARANTINED' where id = pg_temp.get('g4')::uuid;
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('g4')) = '["route","stats"]' and pg_temp.route_of(pg_temp.get('g4')) is not null, '20 신고 가림 → faces 그대로');
  insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at) values (pg_temp.uid('1b1'), 'LBS', v_ver, 'REVOKED', now() + interval '1 minute');
  if to_regclass('public.user_consent_events') is not null then
    execute 'insert into public.user_consent_events(user_id, consent_type, consent_version, action, created_at) values ($1, ''LBS'', $2, ''withdraw'', now() + interval ''1 minute'')'
      using pg_temp.uid('1b1'), v_ver;
  end if;
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('g1')) = '["stats"]' and pg_temp.faces_of(pg_temp.get('g2')) = '[]' and pg_temp.faces_of(pg_temp.get('g4')) = '["stats"]'
                     and not exists (select 1 from runningbom_private.board_cert_routes where user_id = pg_temp.uid('1b1'))
                     and not exists (select 1 from public.posts where author_id = pg_temp.uid('1b1') and card -> 'faces' ? 'route'), '20 위치 동의 거둠 → faces 에서 route 0(가린 글 포함)');
  perform pg_temp.ok(pg_temp.log_n(pg_temp.get('g1'), 'removed_consent') = 1 and pg_temp.log_n(pg_temp.get('g2'), 'removed_consent') = 1, '20 거둠 기록 한 줄씩');
  perform pg_temp.login('');
  perform pg_temp.ok((select g.card -> 'faces' = '["stats"]' and not (g.card ? 'routeLocked') and pg_temp.no_route_data(g.card) from public.get_board_post(pg_temp.get('g1')::uuid) g)
                     and (select g.card -> 'faces' = '[]' and not (g.card ? 'routeLocked') from public.get_board_post(pg_temp.get('g2')::uuid) g),
                     '20 글쓴이 동의 거둔 뒤 손님: routeLocked 없음 · route 없음');
end $$;
-- (사) 글쓴이 지움 = 카드 통째 0
do $$ begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.aged(pg_temp.uid('1c1'));
  perform pg_temp.put('f4', pg_temp.cert('12/12 토 · 지울 면', '', pg_temp.card(pg_temp.route())) ->> 'id');
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('f4')) = '["route","stats"]', '20 지우기 전 faces 둘');
  perform public.delete_feed_post(pg_temp.get('f4')::uuid);
  perform pg_temp.ok(pg_temp.card_of(pg_temp.get('f4')) is null and pg_temp.route_of(pg_temp.get('f4')) is null, '20 글쓴이 지움 → 카드(faces 포함) · 길 0');
end $$;
-- 직접 쓰기(운영 SQL): 길 줄이 있으면 faces 의 route 유지 · 없으면 뺌 · 글 줄을 지워도(길 줄 따라 지움) 막히지 않음
do $$ declare v_id text; begin
  perform pg_temp.login(pg_temp.uid('1c1')::text);
  perform pg_temp.aged(pg_temp.uid('1c1'));
  v_id := pg_temp.cert('12/12 토 · 직접 면', '', pg_temp.card(pg_temp.route())) ->> 'id';
  update public.posts set card = pg_temp.card() || '{"faces":["stats","route"]}' where id = v_id::uuid;
  perform pg_temp.ok(pg_temp.faces_of(v_id) = '["route","stats"]' and pg_temp.route_of(v_id) is not null, '20 직접 쓰기: 길 줄 있음 → faces route 유지');
  update public.posts set card = pg_temp.card() where id = v_id::uuid;
  perform pg_temp.ok(pg_temp.faces_of(v_id) = '["stats"]', '20 직접 쓰기: 옛 카드(길 없음) → faces ["stats"]');
  update public.posts set card = pg_temp.card(pg_temp.route()) where id = pg_temp.get('f3')::uuid;
  perform pg_temp.ok(pg_temp.faces_of(pg_temp.get('f3')) = '["stats"]' and pg_temp.route_of(pg_temp.get('f3')) is null, '20 직접 쓰기로 온 길은 버림 → faces ["stats"]');
  perform pg_temp.ok(pg_temp.clean_err(pg_temp.card() || '{"faces":["stats"]}', '1c1') = 'ok', '20 (확인) 직접 쓰기 카드 검사 됨');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card(pg_temp.route()) || '{"faces":["stats"]}', v_id), 'ROUTE_NOT_CHOSEN');
  perform pg_temp.expect_error(format('update public.posts set card = %L::jsonb where id = %L', pg_temp.card() || '{"faces":[]}', v_id), 'CARD_INVALID');
  delete from public.posts where id = v_id::uuid;
  perform pg_temp.ok(pg_temp.route_of(v_id) is null and pg_temp.card_of(v_id) is null, '20 글 줄 지움 → 길 줄 따라 지움(막힘 없음)');
end $$;

do $$ begin raise notice 'ALL PASS — v2s_board_cert'; end $$;
rollback;
