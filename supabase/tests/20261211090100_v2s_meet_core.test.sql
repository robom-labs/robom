-- =====================================================================================
-- v2s_meet_core · v2s_race_rooms_seed · v2s_room_channel_retention 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261211090300 까지).
-- 사람: A …a1 · B …b1 · C …c1 · D …d1(어른, 가입 30일) · X …f9 관리자
-- 번호: 0 스위치 기본값 · 1 옛 동작(꺼짐) · 2 1명부터(켜짐) · 3 정모 새 칸 · 4 정모 방 · 5 동네·대회·주제 방 · 6 목록 4묶음
--       7 닫히는 때 · 8 방 채널 · 9 톡 정리(꺼진 채로) · 10 권한
-- =====================================================================================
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
  select jsonb_build_object('pin', jsonb_build_object('lat', 37.5501, 'lon', 126.9101, 'label', '망원 유수지 입구'),
    'region_code', '서울 마포구', 'starts_at', pg_temp.kst_at(3, '07:00'), 'title', '망원 새벽 10K', 'capacity', 10) || p_extra $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, '시험러너A', 1990),
      ('00000000-0000-4000-8000-0000000000b1'::uuid, '시험러너B', 1991),
      ('00000000-0000-4000-8000-0000000000c1'::uuid, '시험러너C', 1992),
      ('00000000-0000-4000-8000-0000000000d1'::uuid, '시험러너D', 1993),
      ('00000000-0000-4000-8000-0000000000f9'::uuid, '시험관리자X', 1985)) t(id, nick, byear) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'v2s-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_v2s_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname, region_code) values (r.id, r.nick, '서울 마포구');
    insert into public.profile_private(user_id, birth_year) values (r.id, r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values ('00000000-0000-4000-8000-0000000000f9', 'owner');
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-00000000aa01', 'admin', 'qa-park', '시험 근린공원', 'park', 37.55, 126.91, '서울 마포구', 'admin'),
    ('00000000-0000-4000-8000-00000000aa02', 'admin', 'qa-hidden', '시험 숨긴 곳', 'park', 37.5502, 126.9102, '서울 마포구', 'admin');
  update public.meet_places set status = 'HIDDEN' where id = '00000000-0000-4000-8000-00000000aa02';

  -- 0. 스위치 기본값 · 씨앗
  perform pg_temp.ok(not runningbom_private.flag_on('meet.room_min_members') and not runningbom_private.flag_on('meet.crew_quiet_close')
                     and not runningbom_private.flag_on('meet.chat_retention') and not runningbom_private.flag_on('meet.room_broadcast'),
                     '0 새 스위치 4개 기본 꺼짐');
  perform pg_temp.ok(runningbom_private.room_min_members() = 3, '0 꺼짐 = 옛 3명');
  perform pg_temp.ok((select payload->>'meetup_days' is null and payload->>'default_days' is null from public.feature_flags where key = 'meet.chat_retention'),
                     '0 톡 보관 기간 값 비어 있음');
  perform pg_temp.ok((select count(*) from public.meet_places where source = 'robom' and verified_by = 'site_data') = 601, '0 정모 장소 씨앗 601곳(258 + 343)');
  perform pg_temp.ok((select count(*) from public.meet_place_categories where category in ('stream', 'fortress') and allowed) = 2
                     and (select count(*) from public.meet_places where category = 'stream') > 0 and (select count(*) from public.meet_places where category = 'fortress') > 0
                     and (select category from public.meet_places where source_ref = 'bulgwangcheon') = 'riverside',
                     '0 새 종류 하천 · 성곽길(있던 줄은 옛 종류 그대로)');
  perform pg_temp.ok((select count(*) from public.chat_rooms where room_type = 'race') = 111
                     and (select count(*) from public.chat_rooms where room_type = 'race' and (kind <> 'official' or status <> 'paused' or race_date is null)) = 0,
                     '0 대회 방 씨앗 111곳(운영 방 · 멈춤 · 날짜 있음)');
  perform pg_temp.ok((select count(*) from public.chat_rooms where room_type is null) = 19, '0 옛 방 19개는 room_type 빈 값 그대로(옛 3 + 공식 16)');
end $$;

-- ===== 1. 스위치 꺼짐 = 옛 동작 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_crew_room('망원 새벽런', '', '', '서울 마포구', true);
  perform pg_temp.put('R1', j->>'room_id');
  perform pg_temp.ok(j->>'status' = 'recruiting', '1 꺼짐: 크루 방 1명 = 모집 중(옛 동작)');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', j->>'room_id', '혼자 첫말'), 'ROOM_NOT_OPEN');
  begin
    perform public.send_chat(j->>'room_id', '혼자 둘째말');
  exception when others then
    perform pg_temp.ok(sqlerrm = 'ROOM_NOT_OPEN', '1 꺼짐: 오류 코드 그대로');
  end;
  perform pg_temp.ok((select room_type from public.chat_rooms where id = j->>'room_id') = 'crew', '1 새 크루 방은 room_type crew');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R1'), true); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('R1')) = 'recruiting', '1 꺼짐: 2명도 모집 중');
end $$;
reset role;

-- ===== 2. 1명부터(켜짐) · 혼자일 때 1분 3개 =====
update public.feature_flags set enabled = true where key = 'meet.room_min_members';
do $$ declare j jsonb; begin
  perform pg_temp.ok(runningbom_private.room_min_members() = 1, '2 켜짐 = 1명');
  j := runningbom_private.meet_sweep();
  perform pg_temp.ok((j->>'rooms_opened')::integer >= 1 and (select status from public.chat_rooms where id = pg_temp.get('R1')) = 'open',
                     '2 켜면 5분 일이 인원 찬 방을 엶');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ declare j jsonb; i integer; begin
  j := public.create_crew_room('홍제천 저녁런', '', '', '서울 서대문구', true);
  perform pg_temp.put('R2', j->>'room_id');
  perform pg_temp.ok(j->>'status' = 'open', '2 켜짐: 크루 방 만들자마자 열림(1명)');
  for i in 1..3 loop perform public.send_chat(j->>'room_id', '혼자 말 ' || i); end loop;
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', j->>'room_id', '혼자 말 4'), 'SOLO_RATE_LIMIT');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', j->>'room_id', '혼자 말 1'), '같은 내용');   -- 옛 5분 같은 말 그대로
  perform pg_temp.ok((public.join_room('o-seoul', true)->>'status') = 'open', '2 켜짐: 공식 시·도 방도 1명이면 열림');
  perform public.send_chat('o-seoul', '서울 첫 인사');
end $$;
reset role;
select pg_temp.age_messages();
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ declare i integer; begin
  perform public.join_room(pg_temp.get('R2'), true);
  for i in 1..5 loop perform public.send_chat(pg_temp.get('R2'), '둘이면 말 ' || i); end loop;   -- 2명이면 혼자 규칙 없음(옛 30초 6개만)
  perform pg_temp.ok(true, '2 2명 방은 1분 3개 규칙 밖');
end $$;
reset role;

-- ===== 3. 정모 새 칸 · create_meetup_at =====
select pg_temp.age_messages();
update public.plan_limits set free_limit = 3 where key = 'meetups_hosting';   -- 시험 안에서만(rollback): A 가 정모 3개
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; m public.meetups%rowtype; begin
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"capacity":1}'))$q$, 'MEETUP_CAPACITY');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"capacity":101}'))$q$, 'MEETUP_CAPACITY');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"capacity":"10"}'))$q$, 'MEETUP_CAPACITY');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"min_members":1}'))$q$, 'MEETUP_MIN_MEMBERS');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"min_members":11,"capacity":50}'))$q$, 'MEETUP_MIN_MEMBERS');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"min_members":5,"capacity":4}'))$q$, 'MEETUP_MIN_MEMBERS');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"distance_m":499}'))$q$, 'MEETUP_DISTANCE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"distance_m":100001}'))$q$, 'MEETUP_DISTANCE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pace_groups":["2:29"]}'))$q$, 'MEETUP_PACE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pace_groups":["13:00"]}'))$q$, 'MEETUP_PACE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pace_groups":["5:30","5:30"]}'))$q$, 'MEETUP_PACE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pace_groups":["4:00","4:30","5:00","5:30","6:00","6:30","7:00"]}'))$q$, 'MEETUP_PACE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pace_groups":[530]}'))$q$, 'MEETUP_PACE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"home":"x"}'))$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000aa01"}'))$q$, 'MEETUP_PLACE_REQUIRED');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj() - 'pin')$q$, 'MEETUP_PLACE_REQUIRED');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":40.1,"lon":126.9,"label":"북쪽"}}'))$q$, 'PIN_OUT_OF_AREA');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.9,"label":"010-1234-5678 앞"}}'))$q$, 'PIN_LABEL_PRIVATE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.9,"label":"망원아파트 101동 202호"}}'))$q$, 'PIN_LABEL_PRIVATE');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"pin":{"lat":37.55,"lon":126.9,"label":"가"}}'))$q$, 'PIN_LABEL');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"title":"x"}'))$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"starts_at":"내일"}'))$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.create_meetup_at(pg_temp.mj(%L))', jsonb_build_object('starts_at', pg_temp.kst_at(3, '23:30'))), 'MEETUP_TIME_WINDOW');   -- 옛 검사 그대로
  perform pg_temp.expect_error(format('select public.create_meetup_at(pg_temp.mj(%L))', jsonb_build_object('starts_at', now() + interval '1 hour')), 'MEETUP_TOO_SOON');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000aa02"}') - 'pin')$q$, 'MEETUP_PLACE_NOT_PUBLIC');

  -- 경계값 그대로 받음: 인원 2 · 최소 2 · 거리 500m · 페이스 2:30 · 12:59 · 걷뛰
  j := public.create_meetup_at(pg_temp.mj('{"capacity":2,"min_members":2,"distance_m":500,"pace_groups":["2:30","12:59","walkrun","5:30"],"with_room":true}'));
  perform pg_temp.put('M1', j->>'meetup_id');
  perform pg_temp.put('MR1', j->>'room_id');
  select * into m from public.meetups where id = (j->>'meetup_id')::uuid;
  perform pg_temp.ok(m.pin_lat = 37.5501 and m.pin_lon = 126.9101 and m.pin_label = '망원 유수지 입구' and m.region_code = '서울 마포구',
                     '3 핀 · 동네 저장');
  perform pg_temp.ok(m.capacity2 = 2 and m.capacity = 4 and m.min_members2 = 2 and m.min_members = 3 and m.going_count2 = 1 and m.going_count = 1,
                     '3 새 칸 인원 2 · 옛 칸은 옛 제약 안(4 · 3)');
  perform pg_temp.ok(m.pace_groups = array['2:30','12:59','walkrun','5:30'] and m.pace_label = '5:30', '3 페이스 조 4개 · 옛 칸 = 3:00~9:59 안의 첫 조');
  perform pg_temp.ok(m.distance_m2 = 500 and m.distance_m is null, '3 거리 500m · 옛 칸(1~50km) 밖이면 비움');
  perform pg_temp.ok(m.meet_place_id = '00000000-0000-4000-8000-00000000aa01'::uuid, '3 기준 장소 = 같은 동네 가장 가까운 쓰는 곳(숨긴 곳 제외)');
  perform pg_temp.ok(j->'pin'->>'label' = '망원 유수지 입구' and j->>'room_id' like 'm-%', '3 돌려줌: pin · 정모 방 id');

  -- 거리 100km · 인원 100 · 최소 10 · 동네 틀리면 가장 가까운 동네
  j := public.create_meetup_at(pg_temp.mj('{"capacity":100,"min_members":10,"distance_m":100000,"region_code":"없는 동네","pin":{"lat":35.1532,"lon":129.1186,"label":"광안리 해변 중앙"}}'));
  perform pg_temp.put('M2', j->>'meetup_id');
  select * into m from public.meetups where id = (j->>'meetup_id')::uuid;
  perform pg_temp.ok(m.capacity2 = 100 and m.capacity = 30 and m.min_members2 = 10 and m.distance_m2 = 100000 and m.distance_m is null
                     and m.region_code like '부산 %' and m.pace_groups is null and m.pace_label is null, '3 인원 100(옛 칸 30) · 최소 10 · 100km · 부산 동네');
  -- 정모 장소 고르기(옛 길도 새 함수로)
  j := public.create_meetup_at(pg_temp.mj('{"place_id":"00000000-0000-4000-8000-00000000aa01","capacity":30}') - 'pin');
  perform pg_temp.ok((select pin_lat is null and capacity2 = 30 and meet_place_id = '00000000-0000-4000-8000-00000000aa01' from public.meetups where id = (j->>'meetup_id')::uuid),
                     '3 장소 고르기: 핀 없음 · 새 칸 채움');
  perform pg_temp.expect_error($q$select public.create_meetup_at(pg_temp.mj())$q$, 'MEETUP_HOST_LIMIT');   -- 옛 한도 검사 그대로(시험 한도 3)
end $$;
reset role;

-- ===== 4. 정모 방 · 참석 · 자리 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('MR1')), 'MEETUP_ROOM_ONLY');
  perform pg_temp.ok((public.join_meetup(pg_temp.get('M1')::uuid)->>'going_count')::integer = 2, '4 참석 → 2명');
  perform pg_temp.ok(exists (select 1 from public.chat_members where room_id = pg_temp.get('MR1') and user_id = auth.uid()), '4 참석하면 정모 방에 저절로');
  perform public.send_chat(pg_temp.get('MR1'), '정모 방 첫 말');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_meetup(%L)', pg_temp.get('M1')), 'MEETUP_FULL');   -- 새 칸 인원 2
  perform pg_temp.ok((public.join_meetup(pg_temp.get('M2')::uuid)->>'going_count')::integer = 2, '4 100명 정모 참석');
end $$;
reset role;
-- 100명 정모: 옛 칸은 30에서 자름
do $$ declare i integer; u uuid; n integer; begin
  for i in 1..40 loop
    u := ('00000000-0000-4000-8000-0000000' || lpad(to_hex(4096 + i), 5, '0'))::uuid;
    insert into auth.users(id, email, aud, role, created_at) values (u, 'v2s-many-' || i || '@example.invalid', 'authenticated', 'authenticated', now() - interval '30 days');
    insert into public.meetup_members(meetup_id, user_id, status) values (pg_temp.get('M2')::uuid, u, 'going');
  end loop;
  n := runningbom_private.recount_meetup(pg_temp.get('M2')::uuid);
  perform pg_temp.ok(n = 42 and (select going_count = 30 and going_count2 = 42 from public.meetups where id = pg_temp.get('M2')::uuid), '4 42명: 옛 칸 30 · 새 칸 42');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.leave_meetup(pg_temp.get('M1')::uuid)->>'going_count')::integer = 1, '4 취소 → 1명');
  perform pg_temp.ok(not exists (select 1 from public.chat_members where room_id = pg_temp.get('MR1') and user_id = auth.uid()), '4 취소하면 정모 방에서 나감');
  perform pg_temp.ok((select count(*) from public.list_room_groups()) >= 0, '4 목록 부름');
end $$;
reset role;
-- 5분 일: 새 정모는 최소 인원 = min_members2 · 옛 정모는 3
do $$ declare j jsonb; v_old uuid; begin
  update public.meetup_members set status = 'going' where meetup_id = pg_temp.get('M1')::uuid and user_id = '00000000-0000-4000-8000-0000000000b1';
  perform runningbom_private.recount_meetup(pg_temp.get('M1')::uuid);   -- 2명(최소 2)
  insert into public.meetups(host_id, meet_place_id, region_code, title, starts_at, capacity, going_count)
  values ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-00000000aa01', '서울 마포구', '옛 정모 2명', (select starts_at from public.meetups where id = pg_temp.get('M1')::uuid), 8, 2)
  returning id into v_old;
  insert into public.meetup_members(meetup_id, user_id, is_host, status) values (v_old, '00000000-0000-4000-8000-0000000000d1', true, 'going'), (v_old, '00000000-0000-4000-8000-0000000000c1', false, 'going');
  j := runningbom_private.meet_sweep((select starts_at - interval '1 hour' from public.meetups where id = pg_temp.get('M1')::uuid));
  perform pg_temp.ok((select status from public.meetups where id = pg_temp.get('M1')::uuid) = 'confirmed', '4 새 정모 2명 · 최소 2 → 확정');
  perform pg_temp.ok((select status = 'cancelled' and cancel_reason = 'not_enough' from public.meetups where id = v_old), '4 옛 정모 2명 → 옛 규칙(3명) 취소');
end $$;

-- ===== 5. 동네 · 대회 · 주제 방 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; v_race text; begin
  perform pg_temp.expect_error($q$select public.join_dong_room('서울 마포구', false)$q$, 'RULES_REQUIRED');
  perform pg_temp.expect_error($q$select public.join_dong_room('없는 동네', true)$q$, 'INVALID_REGION');
  j := public.join_dong_room('서울 마포구', true);
  perform pg_temp.put('D1', j->>'room_id');
  perform pg_temp.ok(j->>'room_id' like 'd-%' and j->>'status' = 'open'
                     and (select room_type = 'dong' and kind = 'official' and region_code = '서울 마포구' and title = '서울 마포구 러너' from public.chat_rooms where id = j->>'room_id'),
                     '5 동네 방: 처음 들어갈 때 생김 · 1명 열림');
  perform public.send_chat(j->>'room_id', '마포 첫 인사');
  v_race := (select race_id from public.chat_rooms where room_type = 'race' order by race_date desc, race_id limit 1);
  perform pg_temp.put('RACE', v_race);
  j := public.join_race_room(v_race, true);
  perform pg_temp.put('RR', j->>'room_id');
  perform pg_temp.ok(j->>'status' = 'open', '5 대회 방 들어감');
  perform pg_temp.expect_error($q$select public.join_race_room('no-such-race', true)$q$, 'ROOM_NOT_FOUND');
  perform pg_temp.expect_error($q$select public.admin_upsert_race_room('fake-race', '가짜 대회', current_date)$q$, 'ADMIN_REQUIRED');
  perform pg_temp.expect_error($q$select public.admin_create_topic_room('러닝화 수다')$q$, 'ADMIN_REQUIRED');
  perform public.save_my_race(v_race, '{"status":"registered"}'::jsonb);
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.join_dong_room('서울 마포구', true)->>'room_id') = pg_temp.get('D1'), '5 같은 동네 = 같은 방');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ declare v text; begin
  v := public.admin_create_topic_room('러닝화 수다', '신발 이야기');
  perform pg_temp.put('T1', v);
  perform pg_temp.ok(v like 't-%' and (select room_type = 'topic' and kind = 'official' from public.chat_rooms where id = v), '5 주제 방(운영자)');
  v := public.admin_upsert_race_room(pg_temp.get('RACE'), '이름 바꾼 대회', current_date + 30);
  perform pg_temp.ok(v = pg_temp.get('RR') and (select title from public.chat_rooms where id = v) = '이름 바꾼 대회', '5 같은 대회 = 같은 방(제목 고쳐 씀)');
end $$;
reset role;

-- ===== 6. 목록 4묶음 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare n integer; r record; begin
  perform pg_temp.ok((select count(*) from public.list_room_groups() where grp = 'mine') = (select count(*) from public.chat_members where user_id = auth.uid()),
                     '6 내 방 = 들어간 방 전부');
  select * into r from public.list_room_groups() where grp = 'mine' and room_id = pg_temp.get('D1');
  perform pg_temp.ok(r.joined and r.last_body = '마포 첫 인사' and r.last_sender = '시험러너A' and r.unread = 0 and r.room_type = 'dong', '6 내 방: 마지막 말 · 보낸 사람 · 안 읽은 수');
  perform pg_temp.ok((select count(*) from public.list_room_groups() where grp = 'dong' and room_id = pg_temp.get('D1')) = 1
                     and (select count(*) from public.list_room_groups() where grp = 'dong' and room_id = 'o-seoul') = 1
                     and (select count(*) from public.list_room_groups() where grp = 'dong' and room_id = pg_temp.get('R1')) = 1,
                     '6 우리 동네: 동네 방 + 시·도 방 + 같은 시·도 크루 방');
  select * into r from public.list_room_groups() where grp = 'dong' and room_id = 'o-seoul';
  perform pg_temp.ok(not r.joined and r.last_body is null and r.unread is null and r.member_count = 1, '6 안 들어간 방은 글 내용 없음(사람 수만)');
  perform pg_temp.ok((select count(*) from public.list_room_groups() where grp = 'meetup_race' and room_id = pg_temp.get('MR1')) = 1
                     and (select count(*) from public.list_room_groups() where grp = 'meetup_race' and room_id = pg_temp.get('RR')) = 1,
                     '6 정모·대회: 내 정모 방 + 내 대회 방');
  perform pg_temp.ok((select count(*) from public.list_room_groups() where grp = 'topic' and room_id in ('daily', 'races', 'shoes', pg_temp.get('T1'))) = 4,
                     '6 주제: 옛 앱 방 3 + 새 주제 방');
  perform pg_temp.ok((select count(*) from public.list_room_groups('부산 해운대구') where grp = 'dong' and room_id is null and title = '부산 해운대구 러너') = 1,
                     '6 동네 방이 아직 없으면 빈 줄(들어가기 = join_dong_room)');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare r record; begin
  select * into r from public.list_room_groups() where grp = 'mine' and room_id = pg_temp.get('D1');
  perform pg_temp.ok(r.unread = 1, '6 B: 동네 방 안 읽은 1');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin perform pg_temp.expect_error($q$select public.list_room_groups()$q$, 'permission denied'); end $$;
reset role;

-- ===== 7. 닫히는 때 =====
do $$ declare j jsonb; v_starts timestamptz; begin
  v_starts := (select starts_at from public.meetups where id = pg_temp.get('M1')::uuid);
  j := runningbom_private.meet_sweep(v_starts + interval '2 days');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('MR1')) <> 'closed', '7 정모 2일 뒤: 정모 방 그대로');
  j := runningbom_private.meet_sweep(v_starts + interval '3 days 1 minute');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('MR1')) = 'closed', '7 정모 3일 뒤: 정모 방 닫힘');
  j := runningbom_private.meet_sweep((((current_date + 30) + 15)::timestamp at time zone 'Asia/Seoul'));
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('RR')) = 'closed', '7 대회 14일 뒤: 대회 방 닫힘');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('D1')) = 'open'
                     and (select status from public.chat_rooms where id = pg_temp.get('T1')) <> 'closed', '7 동네 · 주제 방은 안 닫힘');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('R2')) = 'open', '7 조용함 스위치 꺼짐: 크루 방 그대로');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.chat_messages where room_id = pg_temp.get('MR1')) = 1, '7 닫힌 정모 방도 읽기는 됨');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('MR1'), '닫힌 뒤 말'), 'ROOM_NOT_OPEN');
end $$;
reset role;
-- 크루 방 조용함(스위치 켬): 30일 조용 → 7일 예고 → 새 말이 오면 거둠 → 다시 조용 → 닫힘
update public.feature_flags set enabled = true where key = 'meet.crew_quiet_close';
do $$ declare j jsonb; begin
  update public.chat_rooms set created_at = now() - interval '60 days' where id = pg_temp.get('R2');
  update public.chat_messages set created_at = now() - interval '40 days' where room_id = pg_temp.get('R2');
  j := runningbom_private.meet_sweep();
  perform pg_temp.ok((j->>'rooms_quiet_notice')::integer >= 1 and (select close_at > now() + interval '6 days' and quiet_notice_at is not null from public.chat_rooms where id = pg_temp.get('R2')),
                     '7 크루 방 30일 조용 → 7일 예고');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin perform public.send_chat(pg_temp.get('R2'), '아직 있어요'); end $$;
reset role;
do $$ declare j jsonb; begin
  perform pg_temp.ok((select close_at is null and quiet_notice_at is null from public.chat_rooms where id = pg_temp.get('R2')), '7 새 말 → 예고 거둠');
  update public.chat_messages set created_at = now() - interval '40 days' where room_id = pg_temp.get('R2');
  j := runningbom_private.meet_sweep();
  j := runningbom_private.meet_sweep(now() + interval '8 days');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('R2')) = 'closed'
                     and exists (select 1 from public.chat_room_actions where room_id = pg_temp.get('R2') and action = 'close' and reason = 'quiet'), '7 예고 7일 뒤 닫힘(까닭 quiet)');
end $$;

-- ===== 8. 방 채널(방 정보) =====
do $$ declare n integer; begin
  n := (select count(*) from realtime.messages where topic = 'room:' || pg_temp.get('D1'));
  update public.chat_rooms set title = '마포 러너 (꺼짐)' where id = pg_temp.get('D1');
  perform pg_temp.ok((select count(*) from realtime.messages where topic = 'room:' || pg_temp.get('D1')) = n, '8 스위치 꺼짐: 방 채널 안 보냄');
  update public.feature_flags set enabled = true where key = 'meet.room_broadcast';
  update public.chat_rooms set title = '마포 러너' where id = pg_temp.get('D1');
  perform pg_temp.ok((select count(*) from realtime.messages where topic = 'room:' || pg_temp.get('D1') and event = 'ROOM') = 1, '8 켜짐: 방 정보 바뀜 → ROOM 이벤트');
  update public.chat_rooms set created_at = created_at where id = pg_temp.get('D1');
  perform pg_temp.ok((select count(*) from realtime.messages where topic = 'room:' || pg_temp.get('D1') and event = 'ROOM') = 1, '8 화면에 안 보이는 칸만 바뀌면 안 보냄');
  update public.feature_flags set enabled = false where key = 'meet.room_broadcast';
end $$;

-- ===== 9. 톡 정리 작업(꺼진 채로) =====
do $$ declare j jsonb; n integer; v_pin uuid; v_rep uuid; begin
  n := (select count(*) from public.chat_messages);
  perform pg_temp.ok(runningbom_private.chat_retention_sweep(now(), false)->>'skipped' = 'flag_off', '9 꺼짐: 지우지 않음');
  update public.feature_flags set enabled = true where key = 'meet.chat_retention';
  perform pg_temp.ok(runningbom_private.chat_retention_sweep(now(), false)->>'skipped' = 'days_unset', '9 켜도 기간이 비면 지우지 않음');
  update public.feature_flags set payload = payload || '{"default_days":7}' where key = 'meet.chat_retention';
  perform pg_temp.ok(runningbom_private.chat_retention_sweep(now(), false)->>'skipped' = 'days_unset', '9 30일보다 짧은 기간은 무시');
  perform pg_temp.ok((select count(*) from public.chat_messages) = n, '9 여기까지 톡 수 그대로');
  -- (시험 자료로만) 기간을 넣고 시험 돌리기 → 셀 뿐 · 진짜 돌리기 → 고정 공지 · 신고된 말은 남김
  update public.feature_flags set payload = payload || '{"default_days":30,"meetup_days":30}' where key = 'meet.chat_retention';
  v_pin := (select id from public.chat_messages where room_id = pg_temp.get('R2') order by created_at limit 1);
  update public.chat_rooms set pinned_message_id = v_pin where id = pg_temp.get('R2');
  v_rep := (select id from public.chat_messages where room_id = pg_temp.get('R2') and id <> v_pin order by created_at limit 1);
  insert into public.chat_reports(reporter_id, message_id, reason) values ('00000000-0000-4000-8000-0000000000a1', v_rep, '시험 신고');
  j := runningbom_private.chat_retention_sweep(now(), true);
  perform pg_temp.ok((j->>'dry_run')::boolean and (j->>'default')::integer > 0 and (select count(*) from public.chat_messages) = n, '9 시험 돌리기: 셀 뿐');
  j := runningbom_private.chat_retention_sweep(now(), false);
  perform pg_temp.ok((select count(*) from public.chat_messages) = n - (j->>'default')::integer - (j->>'meetup')::integer
                     and exists (select 1 from public.chat_messages where id = v_pin) and exists (select 1 from public.chat_messages where id = v_rep)
                     and exists (select 1 from public.audit_logs where action = 'CHAT_RETENTION'), '9 지움 · 고정 공지 · 신고된 말 남김 · 기록');
end $$;

-- ===== 10. 권한 =====
do $$ declare f text; begin
  foreach f in array array['public.create_meetup_at(jsonb)', 'public.join_dong_room(text,boolean)', 'public.join_race_room(text,boolean)',
                           'public.list_room_groups(text)', 'public.admin_upsert_race_room(text,text,date,text,text)', 'public.admin_create_topic_room(text,text)'] loop
    perform pg_temp.ok(not has_function_privilege('anon', f, 'execute') and has_function_privilege('authenticated', f, 'execute'), '10 회원만 ' || f);
  end loop;
  foreach f in array array['runningbom_private.chat_retention_sweep(timestamptz,boolean)', 'runningbom_private.v2s_sync_meetup_room(uuid,uuid,boolean)',
                           'runningbom_private.room_min_members()', 'runningbom_private.v2s_new_room_id(text)'] loop
    perform pg_temp.ok(not has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute'), '10 밖에서 못 부름 ' || f);
  end loop;
  perform pg_temp.ok(not has_table_privilege('authenticated', 'public.meetups', 'update') and not has_table_privilege('authenticated', 'public.chat_rooms', 'insert'),
                     '10 정모 · 방 표 직접 쓰기 없음(그대로)');
end $$;

do $$ begin raise notice 'ALL PASS — v2s'; end $$;
rollback;
