-- =====================================================================================
-- v2s_meet_pin_hint 시험(⑲ 19-S2) — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s pin_hint'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212140000 까지).
-- 사람: A …a1 · B …b1(어른, 가입 30일) · E …e1(만 19세 미만) · X …f9 관리자
-- 번호: 0 칸 · 제약 · 인자에 위도 · 경도 없음 · 1 옛 동작(hint 없음) · 핀 넷째 자리 · 2 hint 저장 · 3 hint 경계값 · 오류
--       4 장소 고르기 + hint · 제약 · 5 여러 동네 목록 · 6 만 19세 미만 · 숨김 · 7 권한 · 8 핀 반올림 트리거 · 있던 줄 그대로
--       9 손님용 정모 수(동네마다 7일 합 한 줄 · 1~2개는 수 없이 "있어요" · 기간 고정 · 손님은 여전히 정모 못 읽음)
-- =====================================================================================
begin;

begin;
alter table public.meetups disable trigger meetups_vz_rules;   -- 인원과 장소의 새 규칙은 20261228090000 시험에서. 여기서는 앞 단계의 함수만 봄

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
    raise notice 'PASS: % → %', left(p_sql, 70), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
create function pg_temp.age_messages() returns void language sql as $$
  update public.chat_messages set created_at = created_at - interval '10 minutes' where created_at > now() - interval '1 day' $$;
create function pg_temp.kst_at(p_days integer, p_time time) returns timestamptz language sql as $$
  select ((((now() at time zone 'Asia/Seoul')::date + p_days) + p_time) at time zone 'Asia/Seoul') $$;
-- 정모 열기 JSON(기본값 + 바꿀 칸)
create function pg_temp.mj(p_extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('pin', jsonb_build_object('lat', 37.550123, 'lon', 126.910187, 'label', '망원 유수지 입구'),
    'region_code', '서울 마포구', 'starts_at', pg_temp.kst_at(3, '07:00'), 'title', '망원 새벽 10K', 'capacity', 10) || p_extra $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, '핀시험A', 1990),
      ('00000000-0000-4000-8000-0000000000b1'::uuid, '핀시험B', 1991),
      ('00000000-0000-4000-8000-0000000000e1'::uuid, '핀시험E', 2012),
      ('00000000-0000-4000-8000-0000000000f9'::uuid, '핀시험관리자', 1985)) t(id, nick, byear) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'v2s-pin-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_pin_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname, region_code) values (r.id, r.nick, '서울 마포구');
    insert into public.profile_private(user_id, birth_year) values (r.id, r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values ('00000000-0000-4000-8000-0000000000f9', 'owner');
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-00000000ab01', 'admin', 'qa-pin-park', '핀시험 근린공원', 'park', 37.55, 126.91, '서울 마포구', 'admin');
  update public.plan_limits set free_limit = 10 where key = 'meetups_hosting';   -- 시험 안에서만(rollback)

  -- 0. 칸 · 제약 · 인자
  perform pg_temp.ok((select data_type = 'text' and is_nullable = 'YES' from information_schema.columns
                      where table_schema = 'public' and table_name = 'meetups' and column_name = 'pin_hint'), '0 meetups.pin_hint text · 빈 값 허용');
  perform pg_temp.ok(exists (select 1 from pg_constraint where conname = 'meetups_v2s_pin_hint_check'), '0 제약 meetups_v2s_pin_hint_check');
  perform pg_temp.ok((select count(*) from public.meetups where pin_hint is not null) = 0, '0 옛 정모는 pin_hint 빈 값');
  perform pg_temp.ok((select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('create_meetup_at', 'list_meetups_in', 'meetup_counts_in')) = 3
                     and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('create_meetup_at', 'list_meetups_in', 'meetup_counts_in')
                                       and pg_get_function_identity_arguments(p.oid) ~* '(lat|lon|lng|coord|geo)'),
                     '0 함수 인자(들어가는 것)에 위도 · 경도 0');
  perform pg_temp.ok((select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'create_meetup_at') = 1
                     and (select pg_get_function_identity_arguments(oid) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'create_meetup_at') = 'p jsonb',
                     '0 create_meetup_at 같은 이름 · 같은 인자 하나');
end $$;

-- ===== 1. 옛 동작: hint 없음 · null · 빈 글 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; m public.meetups%rowtype; begin
  j := public.create_meetup_at(pg_temp.mj());
  perform pg_temp.put('M0', j->>'meetup_id');
  select * into m from public.meetups where id = (j->>'meetup_id')::uuid;
  perform pg_temp.ok(m.pin_hint is null and m.pin_lat = 37.5501 and m.pin_lon = 126.9102 and m.pin_label = '망원 유수지 입구',
                     '1 hint 없음: pin_hint 빈 값 · 새 핀은 소수 넷째 자리로 저장');
  perform pg_temp.ok((j->'pin'->>'lat')::numeric = 37.5501 and (j->'pin'->>'lon')::numeric = 126.9102, '1 돌려주는 핀도 넷째 자리');
  perform pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(j->'pin') k) = array['label','lat','lon'],
                     '1 hint 없음: 돌려주는 pin 키 = lat · lon · label(옛 모양)');
  perform pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(j) k)
                     = array['mask_kinds','masked','meet_place_id','meetup_id','pin','region_code','room_id','status'],
                     '1 돌려주는 키 옛 그대로');
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(3, '08:00'),
         'pin', jsonb_build_object('lat', 37.5502, 'lon', 126.9102, 'label', '망원 유수지 입구', 'hint', null))));
  perform pg_temp.ok((select pin_hint is null from public.meetups where id = (j->>'meetup_id')::uuid) and not (j->'pin' ? 'hint'), '1 hint null = 옛 동작');
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(3, '09:00'),
         'pin', jsonb_build_object('lat', 37.5502, 'lon', 126.9102, 'label', '망원 유수지 입구', 'hint', '   '))));
  perform pg_temp.ok((select pin_hint is null from public.meetups where id = (j->>'meetup_id')::uuid) and not (j->'pin' ? 'hint'), '1 hint 빈칸만 = 빈 값');
end $$;
reset role;

-- ===== 2. hint 저장 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(4, '07:00'), 'title', '망원 힌트 정모',
         'pin', jsonb_build_object('lat', 37.550123, 'lon', 126.910187, 'label', '망원나들목 앞', 'hint', '  편의점 앞   ·  2번 출구 '))));
  perform pg_temp.put('M1', j->>'meetup_id');
  perform pg_temp.ok((select pin_hint from public.meetups where id = (j->>'meetup_id')::uuid) = '편의점 앞 · 2번 출구', '2 빈칸 줄여 저장');
  perform pg_temp.ok(j->'pin'->>'hint' = '편의점 앞 · 2번 출구' and j->'pin'->>'label' = '망원나들목 앞', '2 돌려주는 pin.hint');
end $$;
reset role;

-- ===== 3. hint 경계값 · 오류 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.expect_error(format('select public.create_meetup_at(pg_temp.mj(%L))', jsonb_build_object('pin',
    jsonb_build_object('lat', 37.55, 'lon', 126.91, 'label', '망원 유수지 입구', 'hint', repeat('가', 41)))), 'PIN_HINT');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.91,"label":"망원 유수지 입구","hint":2}}'))$q$, 'PIN_HINT');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.91,"label":"망원 유수지 입구","hint":["앞"]}}'))$q$, 'PIN_HINT');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.91,"label":"망원 유수지 입구","hint":"010-1234-5678 로 연락"}}'))$q$, 'PIN_HINT_PRIVATE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.91,"label":"망원 유수지 입구","hint":"망원아파트 101동 202호 앞"}}'))$q$, 'PIN_HINT_PRIVATE');
  -- 40자 · 1자는 받음
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(4, '08:00'),
         'pin', jsonb_build_object('lat', 37.5503, 'lon', 126.9103, 'label', '망원 유수지 입구', 'hint', repeat('나', 40)))));
  perform pg_temp.ok((select char_length(pin_hint) = 40 from public.meetups where id = (j->>'meetup_id')::uuid), '3 40자 받음');
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(4, '09:00'),
         'pin', jsonb_build_object('lat', 37.5503, 'lon', 126.9103, 'label', '망원 유수지 입구', 'hint', '앞'))));
  perform pg_temp.ok((select pin_hint = '앞' from public.meetups where id = (j->>'meetup_id')::uuid), '3 1자 받음');
  -- 옛 검사 그대로(hint 가 있어도)
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.91,"label":"가","hint":"편의점 앞"}}'))$q$, 'PIN_LABEL');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":40.1,"lon":126.9,"label":"북쪽","hint":"편의점 앞"}}'))$q$, 'PIN_OUT_OF_AREA');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"hint":"편의점 앞","pin":{"lat":37.55,"lon":126.91,"label":"망원 유수지 입구","hint":"앞"}}'))$q$, 'INVALID_INPUT');   -- 두 칸에 다 보내면
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"hint":12}'))$q$, 'PIN_HINT');
end $$;
reset role;

-- ===== 4. 장소 고르기 · 제약 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000ab01","title":"공원 정모"}') - 'pin');
  perform pg_temp.put('MB', j->>'meetup_id');
  perform pg_temp.ok((select pin_hint is null and pin_lat is null from public.meetups where id = (j->>'meetup_id')::uuid) and j->'pin' = 'null'::jsonb,
                     '4 장소 고르기: 핀 · hint 없음(옛 동작)');
  perform pg_temp.ok(not (j ? 'hint'), '4 hint 없음: 돌려주는 값에 hint 키 없음(옛 모양)');
  -- 장소 고르기 + 눈에 띄는 것(맨 위 hint)
  j := public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000ab01","title":"공원 남문 정모","hint":"  남문   앞 "}') - 'pin'
         || jsonb_build_object('starts_at', pg_temp.kst_at(6, '07:00')));
  perform pg_temp.put('MBH', j->>'meetup_id');
  perform pg_temp.ok((select pin_hint = '남문 앞' and pin_lat is null from public.meetups where id = (j->>'meetup_id')::uuid)
                     and j->>'hint' = '남문 앞' and j->'pin' = 'null'::jsonb, '4 장소 고르기 + hint: 저장 · 돌려줌(맨 위 hint)');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000ab01","hint":"010-1234-5678 로 연락"}') - 'pin')$q$, 'PIN_HINT_PRIVATE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000ab01","hint":"입금 3만원 먼저"}') - 'pin')$q$, 'PIN_HINT_PRIVATE');
  perform pg_temp.expect_error(format('select public.create_meetup_at(pg_temp.mj(%L) - %L)',
    jsonb_build_object('place_id', '00000000-0000-4000-8000-00000000ab01', 'hint', repeat('라', 41)), 'pin'), 'PIN_HINT');
end $$;
reset role;
do $$ begin
  perform pg_temp.expect_error(format('update public.meetups set pin_hint = %L where id = %L', repeat('다', 41), pg_temp.get('M1')), '23514');
  perform pg_temp.expect_error(format('update public.meetups set pin_hint = %L where id = %L', '', pg_temp.get('MB')), '23514');
  perform pg_temp.ok(true, '4 제약: 41자 · 빈 글 막음(핀 없는 정모도 hint 됨)');
end $$;

-- 다른 동네 정모(목록 거르기용): 부산 · 서대문
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(2, '07:00'), 'title', '광안리 새벽', 'region_code', null,
         'pin', jsonb_build_object('lat', 35.1532, 'lon', 129.1186, 'label', '광안리 해변 중앙', 'hint', '해변 계단 앞'))) - 'region_code');
  perform pg_temp.put('MP', j->>'meetup_id');
  perform pg_temp.put('RP', j->>'region_code');
  perform pg_temp.ok(j->>'region_code' like '부산 %', '4 부산 정모 동네');
  j := public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(5, '07:00'), 'title', '홍제천 저녁', 'region_code', '서울 서대문구',
         'pin', jsonb_build_object('lat', 37.5790, 'lon', 126.9368, 'label', '홍제천 폭포마당'))));
  perform pg_temp.put('MS', j->>'meetup_id');
end $$;
reset role;

-- ===== 5. 여러 동네 목록 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare r record; n integer; v_ids uuid[]; begin
  select count(*), array_agg(x.id order by x.starts_at, x.id) into n, v_ids
  from public.list_meetups_in(array['서울 마포구', pg_temp.get('RP')]) x;
  perform pg_temp.ok(n = 9 and pg_temp.get('MP')::uuid = any(v_ids) and not (pg_temp.get('MS')::uuid = any(v_ids)),
                     '5 마포 8 + 부산 1 = 9 · 서대문 빠짐');
  perform pg_temp.ok(v_ids[1] = pg_temp.get('MP')::uuid, '5 날짜순(부산 정모가 가장 이름)');
  select * into r from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('M1')::uuid;
  perform pg_temp.ok(r.pin_lat = 37.5501 and r.pin_lon = 126.9102, '5 핀은 소수 넷째 자리로 줄여 내줌');
  perform pg_temp.ok(r.pin_label = '망원나들목 앞' and r.pin_hint = '편의점 앞 · 2번 출구' and r.title = '망원 힌트 정모', '5 장소 이름 · 눈에 띄는 것');
  perform pg_temp.ok(r.capacity2 = 10 and r.going_count2 = 1 and r.status = 'recruiting' and r.my_status is null, '5 새 칸 · 내 참석(안 함 = 빈 값)');
  perform pg_temp.ok(r.place_name is not null and r.place_lat is not null, '5 기준 장소 이름 · 좌표');
  select * into r from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('MB')::uuid;
  perform pg_temp.ok(r.pin_lat is null and r.pin_hint is null and r.place_name = '핀시험 근린공원' and r.my_status = 'going',
                     '5 장소 고르기 정모: 기준 장소 · 내가 연 정모 = going');
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['서울 마포구'], null, 2)) = 2, '5 p_limit 2');
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['서울 마포구'], null, 999)) = 8, '5 p_limit 큰 값 = 200까지');
  perform pg_temp.ok((select pin_hint = '남문 앞' and pin_lat is null from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('MBH')::uuid),
                     '5 장소 고르기 정모의 눈에 띄는 것도 내줌');
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['서울 마포구'], pg_temp.kst_at(4, '00:00'))) = 4, '5 p_from 이후만');
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['없는 동네'])) = 0, '5 없는 동네 = 0줄');
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(array[]::text[])$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(null)$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(array[null]::text[])$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(array(select '서울 ' || g from generate_series(1, 31) g))$q$, 'INVALID_INPUT');
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array(select '서울 ' || g from generate_series(1, 29) g) || array['서울 마포구'])) = 8, '5 30곳까지 받음');
  -- 옛 표 읽기 길도 새 칸을 봄(같은 RLS)
  perform pg_temp.ok((select pin_hint from public.meetups where id = pg_temp.get('M1')::uuid) = '편의점 앞 · 2번 출구', '5 옛 표 읽기도 그대로');
  perform public.join_meetup(pg_temp.get('M1')::uuid);
  perform pg_temp.ok((select my_status from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('M1')::uuid) = 'going', '5 참석하면 my_status going');
end $$;
reset role;

-- ===== 6. 만 19세 미만 · 숨김 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['서울 마포구', pg_temp.get('RP')])) = 0, '6 만 19세 미만 = 0줄(RLS)');
end $$;
reset role;
update public.meetups set status = 'hidden' where id = pg_temp.get('M0')::uuid;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('M0')::uuid) = 0, '6 숨긴 정모 빠짐');
end $$;
reset role;

-- ===== 7. 권한 =====
do $$ declare f text; begin
  foreach f in array array['public.create_meetup_at(jsonb)', 'public.list_meetups_in(text[],timestamptz,integer)'] loop
    perform pg_temp.ok(not has_function_privilege('anon', f, 'execute') and has_function_privilege('authenticated', f, 'execute'), '7 회원만 ' || f);
  end loop;
  perform pg_temp.ok(has_function_privilege('anon', 'public.meetup_counts_in(text[])', 'execute')
                     and has_function_privilege('authenticated', 'public.meetup_counts_in(text[])', 'execute'), '7 정모 수는 손님도');
  perform pg_temp.ok(not has_function_privilege('anon', 'runningbom_private.v2s_meetup_pin_round()', 'execute')
                     and not has_function_privilege('authenticated', 'runningbom_private.v2s_meetup_pin_round()', 'execute'), '7 밖에서 못 부름 v2s_meetup_pin_round');
  perform pg_temp.ok((select not prosecdef from pg_proc where oid = 'public.list_meetups_in(text[],timestamptz,integer)'::regprocedure), '7 list_meetups_in = security invoker(RLS 그대로)');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'public.meetups', 'update'), '7 정모 표 직접 쓰기 없음(그대로)');
end $$;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(array['서울 마포구'])$q$, '42501');
end $$;
reset role;

-- ===== 8. 핀 반올림 트리거 · 있던 줄 그대로 =====
do $$ begin
  update public.meetups set pin_lat = 37.5512345, pin_lon = 126.9198765 where id = pg_temp.get('M1')::uuid;
  perform pg_temp.ok((select pin_lat = 37.5512 and pin_lon = 126.9199 from public.meetups where id = pg_temp.get('M1')::uuid), '8 다른 길로 핀을 써도 넷째 자리');
  -- 적용 전에 여섯째 자리로 적힌 줄 흉내(트리거를 잠시 끔): 핀이 아닌 칸을 바꿔도 그대로 · 목록은 넷째 자리로 내줌
  alter table public.meetups disable trigger meetups_v2s_pin_round;
  update public.meetups set pin_lat = 37.556789, pin_lon = 126.912345 where id = pg_temp.get('M1')::uuid;
  alter table public.meetups enable trigger meetups_v2s_pin_round;
  update public.meetups set description = '있던 줄 설명 고침' where id = pg_temp.get('M1')::uuid;
  perform pg_temp.ok((select pin_lat = 37.556789 and pin_lon = 126.912345 from public.meetups where id = pg_temp.get('M1')::uuid), '8 있던 줄은 안 건드림(핀 아닌 칸 고침)');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select pin_lat = 37.5568 and pin_lon = 126.9123 from public.list_meetups_in(array['서울 마포구']) x where x.id = pg_temp.get('M1')::uuid),
                     '8 있던 여섯째 자리 줄도 목록은 넷째 자리');
end $$;
reset role;

-- ===== 9. 손님용 정모 수 =====
do $$ begin
  perform pg_temp.ok(pg_get_function_identity_arguments('public.meetup_counts_in(text[])'::regprocedure) = 'p_region_codes text[]'
                     and (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'meetup_counts_in') = 1,
                     '9 인자는 동네 목록 하나뿐(기간을 못 옮김)');
  perform pg_temp.ok(pg_get_function_result('public.meetup_counts_in(text[])'::regprocedure)
                     = 'TABLE(region_code text, meetups integer, few boolean)', '9 내주는 칸 = 동네 · 수 · 적음뿐(날짜 · 요일 없음)');
  perform pg_temp.ok((select prosecdef from pg_proc where oid = 'public.meetup_counts_in(text[])'::regprocedure), '9 security definer(수만 셈)');
end $$;
-- 수 맞추기: 부산 2개(7일 안) · 서대문 1개(7일 안) + 9일 뒤 1개(기간 밖)
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(5, '08:00'), 'title', '광안리 저녁', 'region_code', pg_temp.get('RP'),
         'pin', jsonb_build_object('lat', 35.1533, 'lon', 129.1187, 'label', '광안리 해변 중앙'))));
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(9, '07:00'), 'title', '홍제천 먼 정모', 'region_code', '서울 서대문구',
         'pin', jsonb_build_object('lat', 37.5791, 'lon', 126.9369, 'label', '홍제천 폭포마당'))));
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ declare r record; n integer; begin
  select count(*) into n from public.meetup_counts_in(array['서울 마포구', pg_temp.get('RP'), '서울 서대문구', '없는 동네']);
  perform pg_temp.ok(n = 3, '9 손님: 동네마다 한 줄 · 0개 동네는 줄 없음');
  select * into r from public.meetup_counts_in(array['서울 마포구']) x;
  perform pg_temp.ok(r.region_code = '서울 마포구' and r.meetups = 7 and not r.few, '9 마포 7개(숨김 1 빠짐) = 정확한 수 · few false');
  select * into r from public.meetup_counts_in(array[pg_temp.get('RP')]) x;
  perform pg_temp.ok(r.meetups is null and r.few, '9 부산 2개 = 수 없이 few(있어요)');
  select * into r from public.meetup_counts_in(array['서울 서대문구']) x;
  perform pg_temp.ok(r.meetups is null and r.few, '9 서대문 1개(9일 뒤 정모는 기간 밖) = 수 없이 few');
  perform pg_temp.ok(not exists (select 1 from public.meetup_counts_in(array['서울 마포구', pg_temp.get('RP'), '서울 서대문구']) x
                                 where (x.few and x.meetups is not null) or (not x.few and (x.meetups is null or x.meetups < 3)) or x.meetups in (1, 2)),
                     '9 1~2 는 어떤 줄에도 숫자로 안 나옴');
  -- 기간을 못 옮김: 날짜 인자를 주면 함수가 없음
  perform pg_temp.expect_error(format('select * from public.meetup_counts_in(array[%L], current_date + 1)', '서울 마포구'), '42883');
  perform pg_temp.expect_error(format('select * from public.meetup_counts_in(array[%L], current_date, 1)', '서울 마포구'), '42883');
  perform pg_temp.expect_error($q$select * from public.meetup_counts_in(array[]::text[])$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select * from public.meetup_counts_in(null)$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select * from public.meetup_counts_in(array(select '서울 ' || g from generate_series(1, 31) g))$q$, 'INVALID_INPUT');
  -- 손님은 여전히 정모 내용을 못 읽음
  perform pg_temp.expect_error($q$select * from public.list_meetups_in(array['서울 마포구'])$q$, '42501');
  begin
    select count(*) into n from public.meetups;
    perform pg_temp.ok(n = 0, '9 손님: 정모 표 0줄');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, '9 손님: 정모 표 못 읽음(권한 없음)');
  end;
end $$;
reset role;
-- 경계 3: 서대문에 7일 안 정모 2개 더 → 3개 = 정확한 수
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(4, '19:00'), 'title', '홍제천 저녁 둘', 'region_code', '서울 서대문구',
         'pin', jsonb_build_object('lat', 37.5792, 'lon', 126.9370, 'label', '홍제천 폭포마당'))));
  perform public.create_meetup_at(pg_temp.mj(jsonb_build_object('starts_at', pg_temp.kst_at(6, '19:00'), 'title', '홍제천 저녁 셋', 'region_code', '서울 서대문구',
         'pin', jsonb_build_object('lat', 37.5793, 'lon', 126.9371, 'label', '홍제천 폭포마당'))));
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ declare r record; begin
  select * into r from public.meetup_counts_in(array['서울 서대문구']) x;
  perform pg_temp.ok(r.meetups = 3 and not r.few, '9 서대문 3개 = 정확한 수(경계)');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select x.meetups from public.meetup_counts_in(array['서울 마포구']) x) = 7, '9 만 19세 미만 회원도 수는 봄(내용은 0줄 그대로)');
end $$;
reset role;

do $$ begin raise notice 'ALL PASS — v2s pin_hint'; end $$;
rollback;
