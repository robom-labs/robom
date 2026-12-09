-- =====================================================================================
-- v24_meet_safety 시험 — 스테이징에서만. 한 덩어리로 실행(SQL 편집기 또는 psql -v ON_ERROR_STOP=1 -f).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 그 줄에서 'FAIL: …' 로 멈춰요. 끝까지 가면 'ALL PASS'.
-- 앞에 적용돼 있어야 하는 것: source-v57 사슬 → 20261207090000_v24_web_signup.sql → 20261207100000_v24_meet_safety.sql.
-- 사람(시험 계정, auth.users 에 잠깐 넣고 rollback):
--   A …a1 방장·정모 연 사람 · B …b1 · C …c1 · D …d1 · E …e1 (어른, 가입 30일)
--   M …f1 만 17세 · Y …f2 올해 만 19세가 되는 해(생일 확인 전) · N …f3 가입 3일 · S …f4 제재 받을 사람 · K …f5 오래 쉰 사람 · X …f9 관리자
--   W …f6 웹 가입자(앱의 "소통 이용 규칙" 동의 없음)
-- 규칙 번호는 요청서 1~9(나이·1:1·크루방·한도·정모·가림·온도·제재·RLS)와 같아요.
-- =====================================================================================
begin;

-- 도우미(pg_temp, rollback 과 함께 사라짐) ------------------------------------------------------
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
-- p_sql 이 p_code 를 담은 오류로 끝나야 통과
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
-- 도배 막기(30초 6개·5분 같은 말)를 피하려고 시험 메시지를 10분 앞으로 미는 것(관리자 역할에서만)
create function pg_temp.age_messages() returns void language sql as $$
  update public.chat_messages set created_at = created_at - interval '10 minutes' where created_at > now() - interval '1 day' $$;
create function pg_temp.kst_at(p_days integer, p_time time) returns timestamptz language sql as $$
  select ((((now() at time zone 'Asia/Seoul')::date + p_days) + p_time) at time zone 'Asia/Seoul') $$;

-- 준비 --------------------------------------------------------------------------------------------
do $$
declare y integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer; r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, '시험러너A', 1990, 30),
      ('00000000-0000-4000-8000-0000000000b1'::uuid, '시험러너B', 1991, 30),
      ('00000000-0000-4000-8000-0000000000c1'::uuid, '시험러너C', 1992, 30),
      ('00000000-0000-4000-8000-0000000000d1'::uuid, '시험러너D', 1993, 30),
      ('00000000-0000-4000-8000-0000000000e1'::uuid, '시험러너E', 1994, 30),
      ('00000000-0000-4000-8000-0000000000f1'::uuid, '시험러너M', y - 17, 30),
      ('00000000-0000-4000-8000-0000000000f2'::uuid, '시험러너Y', y - 19, 30),
      ('00000000-0000-4000-8000-0000000000f3'::uuid, '시험러너N', 1995, 3),
      ('00000000-0000-4000-8000-0000000000f4'::uuid, '시험러너S', 1996, 30),
      ('00000000-0000-4000-8000-0000000000f5'::uuid, '시험러너K', 1980, 200),
      ('00000000-0000-4000-8000-0000000000f6'::uuid, '시험러너W', 1989, 30),
      ('00000000-0000-4000-8000-0000000000f9'::uuid, '시험관리자X', 1985, 30)) t(id, nick, byear, days) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'meet-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(),
            now() - make_interval(days => r.days), now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_meet_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname) values (r.id, r.nick);
    insert into public.profile_private(user_id, birth_year) values (r.id, r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    if r.nick <> '시험러너W' then   -- W 는 웹 가입자처럼 이 동의가 없음
      insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
    end if;
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values ('00000000-0000-4000-8000-0000000000f9', 'owner');
  -- 정모 장소: 쓰는 공원 1곳 + 숨긴 곳 1곳
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-00000000aa01', 'admin', 'qa-park', '시험 근린공원', 'park', 37.55, 126.91, '서울 마포구', 'admin'),
    ('00000000-0000-4000-8000-00000000aa02', 'admin', 'qa-hidden', '시험 숨긴 곳', 'park', 37.56, 126.92, '서울 마포구', 'admin');
  update public.meet_places set status = 'HIDDEN' where id = '00000000-0000-4000-8000-00000000aa02';
  -- 이모티콘: 정모 인사 세트를 켜고 4개
  update public.sticker_sets set status = 'ACTIVE' where id = 'meetup-hello';
  insert into public.stickers(id, set_id, label, asset_path) values
    ('qa-hi', 'meetup-hello', '안녕', 'stickers/qa/hi.svg'), ('qa-go', 'meetup-hello', '출발!', 'stickers/qa/go.svg'),
    ('qa-done', 'meetup-hello', '도착', 'stickers/qa/done.svg'), ('qa-thx', 'meetup-hello', '수고', 'stickers/qa/thx.svg'),
    ('qa-coach', 'coach-bom', '봄', 'stickers/qa/coach.svg');
  -- 스위치는 기본 꺼짐인지부터
  perform pg_temp.ok(not runningbom_private.flag_on('crew.create_conditions') and not runningbom_private.flag_on('meet.create_min_temp'),
                     '스위치 crew.create_conditions · meet.create_min_temp 기본 꺼짐');
end $$;

-- ===== 1. 만 19세 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000f1');   -- M 만 17세
set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.create_crew_room('미성년 방', '', '', null, true)$q$, 'MEET_AGE_REQUIRED');
  perform pg_temp.expect_error($q$select public.join_room('o-seoul', true)$q$, 'MEET_AGE_REQUIRED');
  perform pg_temp.expect_error($q$select public.join_meetup('00000000-0000-4000-8000-000000000000')$q$, 'MEET_AGE_REQUIRED');
  perform pg_temp.ok((select count(*) from public.chat_rooms where kind = 'official') = 0, '1 만 19세 미만은 공식방 목록도 안 보임');
  perform pg_temp.ok(not (public.get_meet_eligibility()->>'meet_age_ok')::boolean, '1 eligibility: 만 19세 아님');
  perform pg_temp.expect_error($q$select public.set_birth_year_once(1990)$q$, 'BIRTH_YEAR_LOCKED');
end $$;
reset role;
do $$ begin   -- 서버 함수 길로 출생연도를 바꾸려 해도(= complete_signup 다시 부르기) 잠김
  perform pg_temp.expect_error($q$update public.profile_private set birth_year = 1990 where user_id = '00000000-0000-4000-8000-0000000000f1'$q$, 'BIRTH_YEAR_LOCKED');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000f2');   -- Y 경계 해
set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.get_meet_eligibility()->>'needs_birthday_check')::boolean, '1 경계 해는 생일 확인 필요');
  perform pg_temp.expect_error($q$select public.join_room('o-seoul', true)$q$, 'MEET_AGE_REQUIRED');
  perform public.confirm_meet_birthday(false);
  perform pg_temp.expect_error($q$select public.join_room('o-seoul', true)$q$, 'MEET_AGE_REQUIRED');
  perform public.confirm_meet_birthday(true);
  perform pg_temp.expect_error($q$select public.join_room('o-seoul', false)$q$, 'RULES_REQUIRED');
  perform pg_temp.ok((public.join_room('o-seoul', true)->>'room_id') = 'o-seoul', '1 생일 지남 확인 뒤 공식방 들어감(규칙 동의)');
  -- 2. 1명뿐인 공식방(열림)이라도 글은 못 씀
  perform pg_temp.ok((select status from public.chat_rooms where id = 'o-seoul') = 'paused', '2 공식방도 3명 전에는 대화 멈춤');
  perform pg_temp.expect_error($q$select public.send_chat('o-seoul', '안녕하세요')$q$, 'ROOM_NOT_OPEN');
end $$;
reset role;

-- ===== 2·3. 1:1 없음 · 크루방 3명 · 조건 스위치 · 7일 닫힘 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.expect_error($q$select public.create_crew_room('망원 새벽런', '', '', '서울 마포구', false)$q$, 'RULES_REQUIRED');
  j := public.create_crew_room('망원 새벽런', '토요일 아침 7시', '서로 존중 · 연락처 금지 · 광고 금지', '서울 마포구', true);
  perform pg_temp.ok(j->>'status' = 'recruiting', '3 만들면 모집 중');
  perform pg_temp.put('RA', j->>'room_id');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', j->>'room_id', '혼자 말'), 'ROOM_NOT_OPEN');
  perform pg_temp.expect_error($q$select public.create_crew_room('두번째 방', '', '', null, true)$q$, 'LIMIT_CREW_ROOMS_OWNED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.join_room(pg_temp.get('RA'), true)->>'status') = 'recruiting', '2 2명은 아직 모집 중');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RA'), '둘이 대화?'), 'ROOM_NOT_OPEN');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.join_room(pg_temp.get('RA'), true)->>'status') = 'open', '3 만든 사람 포함 3명 → 열림');
  perform pg_temp.ok((public.send_chat(pg_temp.get('RA'), '반가워요')->>'masked') = 'false', '2 3명 방에서는 대화됨');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.leave_room(pg_temp.get('RA'))->>'status') = 'paused', '2 3명 미만이 되면 멈춤');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RA'), '나간 방'), 'NOT_ROOM_MEMBER');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin   -- 남은 2명(A·C)만으로는 대화 안 됨 = 사실상 1:1 막기
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RA'), '둘만 남음'), 'ROOM_NOT_OPEN');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.join_room(pg_temp.get('RA'), true)->>'status') = 'open', '2 다시 3명 → 열림');
end $$;
reset role;
-- 조건 스위치 꺼짐: 가입 3일 N 도 만들 수 있음(§15-5 "처음엔 조건 없음")
select pg_temp.login('00000000-0000-4000-8000-0000000000f3');
set local role authenticated;
do $$ begin
  perform pg_temp.put('RN', public.create_crew_room('N 방', '', '', null, true)->>'room_id');
  perform pg_temp.ok(pg_temp.get('RN') is not null, '3 스위치 꺼짐: 가입 3일도 크루방 만들기 됨');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin perform pg_temp.put('RC', public.create_crew_room('C 방', '', '', null, true)->>'room_id'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin perform pg_temp.put('RD', public.create_crew_room('D 방', '', '', null, true)->>'room_id'); end $$;
reset role;
-- 조건 스위치 켬
update public.feature_flags set enabled = true where key = 'crew.create_conditions';
insert into public.sanctions(user_id, stage, reason, created_at, starts_at, ends_at)
  values ('00000000-0000-4000-8000-0000000000e1', 0, '시험 경고', now() - interval '10 days', now() - interval '10 days', now() - interval '10 days');
insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, distance_km, source, completed_at, client_created_at)
  select gen_random_uuid(), u, gen_random_uuid(), 'run', 30, 5, 'COACH_COMPLETED', now() - make_interval(days => g), now()
  from unnest(array['00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000e1']::uuid[]) u, generate_series(1, 10) g
  where to_regclass('public.workouts') is null;   -- v23 workouts 가 있으면 이 시험 대신 workouts 에 10줄 넣기(NOTES)
select pg_temp.login('00000000-0000-4000-8000-0000000000f3'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.create_crew_room('N 둘째', '', '', null, true)$q$, 'ACCOUNT_TOO_NEW');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin   -- D: 가입 30일, 기록 0, Lv.1
  perform pg_temp.expect_error($q$select public.create_crew_room('D 둘째', '', '', null, true)$q$, 'LEVEL_OR_RUNS');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin   -- B: 기록 10번, 36.5°
  perform pg_temp.expect_error($q$select public.create_crew_room('B 방', '', '', null, true)$q$, 'TEMP_TOO_LOW');
end $$;
reset role;
select runningbom_private.temp_add('00000000-0000-4000-8000-0000000000b1', 1.0, 'admin_adjust', 'qa-b', null, '시험');
select runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 1.0, 'admin_adjust', 'qa-e', null, '시험');
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.put('RB', public.create_crew_room('B 방', '', '', null, true)->>'room_id');
  perform pg_temp.ok(pg_temp.get('RB') is not null, '3 조건 켬: 14일 · 기록 10 · 37.5° · 제재 없음 → 만들기 됨');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin   -- E: 조건 다 되지만 10일 전 경고
  perform pg_temp.expect_error($q$select public.create_crew_room('E 방', '', '', null, true)$q$, 'RECENT_SANCTION');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'crew.create_conditions';

-- ===== 4. 한도: 참여 무료 3(크루방만) · 공식방은 한도 밖 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform public.join_room(pg_temp.get('RA'), true);
  perform public.join_room(pg_temp.get('RB'), true);
  perform public.join_room(pg_temp.get('RC'), true);
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('RD')), 'LIMIT_CHAT_ROOMS');
  perform pg_temp.ok((public.join_room('o-busan', true)->>'room_id') = 'o-busan', '4 공식방은 한도 밖(만 19세만)');
  perform pg_temp.ok((public.get_meet_eligibility()#>>'{limits,chat_rooms,used}')::integer = 3, '4 eligibility 한도 막대 3/3');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('RA'), true); end $$;
reset role;
-- 웹 가입자(W): 방 규칙 3줄 동의로 들어가면 "소통 이용 규칙" 동의도 서버가 남김 → 톡 보내기 됨
select pg_temp.login('00000000-0000-4000-8000-0000000000f6'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$insert into public.chat_messages(room_id, sender_id, body) values ('daily', auth.uid(), '동의 전 옛 방')$q$, '소통 이용 규칙');
  perform public.join_room(pg_temp.get('RA'), true);
  perform pg_temp.ok(exists (select 1 from public.user_consents where user_id = auth.uid() and consent_type = 'COMMUNITY_RULES'
                     and consent_version = '2026-10-18' and action = 'ACCEPTED'), '규칙 3줄 동의 → 소통 이용 규칙 동의 기록');
  perform pg_temp.ok((public.send_chat(pg_temp.get('RA'), '웹에서 왔어요')->>'id') is not null, '웹 가입자도 방에 들어간 뒤 톡 보냄');
  perform pg_temp.ok((public.join_room(pg_temp.get('RA'), true)->>'already')::boolean, '다시 들어가도 그대로(동의 줄 중복 없음)');
  perform pg_temp.ok((select count(*) from public.user_consents where user_id = auth.uid() and consent_type = 'COMMUNITY_RULES') = 1, '동의 줄 1개');
end $$;
reset role;
-- 7일 안에 3명 안 되면 닫힘(시간을 8일 뒤로 놓고 정리 작업)
do $$ declare j jsonb; begin
  j := runningbom_private.meet_sweep(now() + interval '8 days');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('RN')) = 'closed', '3 모집 7일 지나 3명 미만 → 닫힘');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('RA')) = 'open', '3 열린 방은 그대로');
  perform pg_temp.ok(exists (select 1 from public.meet_notifications where user_id = '00000000-0000-4000-8000-0000000000f3' and kind = 'room_closed'), '3 닫힘 알림 줄');
  perform pg_temp.age_messages();
end $$;

-- ===== 6. 연락처 가림 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; room text := pg_temp.get('RA'); begin
  j := public.send_chat(room, '제 번호 010-1234-5678 로 연락 주세요');
  perform pg_temp.ok((j->>'masked')::boolean and j->>'body' not like '%5678%' and j->'mask_kinds' ? 'phone' and j->>'warning' is not null, '6 휴대폰 가림 + 경고 한 줄');
  j := public.send_chat(room, '메일은 runner.kim@example.com 이에요');
  perform pg_temp.ok(j->'mask_kinds' ? 'email' and j->>'body' not like '%@%', '6 이메일 가림');
  j := public.send_chat(room, '오픈채팅 https://open.kakao.com/o/sAbCdEf 로 와요');
  perform pg_temp.ok(j->'mask_kinds' ? 'link' and j->>'body' not like '%kakao%', '6 오픈채팅 링크 가림');
  j := public.send_chat(room, '텔레그램 id: runner_kim_77 · 카톡 아이디 abc123');
  perform pg_temp.ok(j->'mask_kinds' ? 'messenger' and j->>'body' not like '%runner_kim%' and j->>'body' not like '%abc123%', '6 텔레그램·카톡 아이디 가림');
end $$;
reset role;
select pg_temp.age_messages();
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; room text := pg_temp.get('RA'); begin
  j := public.send_chat(room, '신한 110 123 456789 · 우리집 101동 1203호');
  perform pg_temp.ok(j->'mask_kinds' ? 'account' and j->'mask_kinds' ? 'address' and j->>'body' not like '%456789%' and j->>'body' not like '%1203%', '6 계좌·동호수 가림');
  j := public.send_chat(room, '12월 14일 2026-12-14 07:00 출발 · 페이스 5:30 · 10km');
  perform pg_temp.ok(not (j->>'masked')::boolean, '6 날짜·시각·페이스·거리는 그대로');
  j := public.send_chat(room, '이번 달 회비 2만원 입금해 주세요');
  perform pg_temp.put('MONEY_MSG', j->>'id');
end $$;
-- 원문은 운영자 전용 표에만, 일반 회원은 못 읽음
do $$ begin
  perform pg_temp.expect_error($q$select count(*) from runningbom_private.masked_originals$q$, '42501');
  perform pg_temp.expect_error($q$select * from public.admin_masked_originals(10)$q$, 'ADMIN_REQUIRED');
end $$;
-- 직접 insert 길도 똑같이 가림
insert into public.chat_messages(room_id, sender_id, body)
  values (pg_temp.get('RA'), '00000000-0000-4000-8000-0000000000b1', '직접 넣기 www.example.com 보세요');
do $$ begin
  perform pg_temp.ok((select masked from public.chat_messages where body like '직접 넣기%' order by created_at desc limit 1), '6 직접 insert 도 가림(트리거)');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select priority from runningbom_private.review_queue where target_type = 'CHAT' and target_id = pg_temp.get('MONEY_MSG')::uuid) = 10,
                     '6 회비·입금 요구 → 신고함 우선순위 10');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.admin_masked_originals(50) o where o.original_text like '%010-1234-5678%'), '6 관리자는 원문 봄');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.audit_logs where action = 'MASKED_ORIGINALS_READ'), '6 원문 열람은 audit_logs 에 남음');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.update_room_info(pg_temp.get('RA'), '망원 새벽런', '문의 010 9876 5432', '서로 존중');
  perform pg_temp.ok((j->>'masked')::boolean and (select description from public.chat_rooms where id = pg_temp.get('RA')) not like '%5432%', '6 방 소개 가림');
end $$;
reset role;
select pg_temp.age_messages();

-- ===== 이모티콘(§15-14): 씨앗 192개 · 연속 3개까지 =====
do $$ begin
  perform pg_temp.ok((select count(*) from public.stickers where id not like 'qa-%') = 192, '이모티콘 192개');
  perform pg_temp.ok((select count(*) from public.sticker_sets where status = 'ACTIVE') = 12, '쓰는 세트 12개(코치 4세트는 숨김)');
  perform pg_temp.ok((select count(distinct label) from public.stickers where id not like 'qa-%') = 192, '이모티콘 이름 192개 모두 다름(5분 같은 말 막기에 안 걸림)');
end $$;
-- 한 시험 묶음(트랜잭션) 안에서는 now() 가 같아 순서가 안 갈려서, 보낼 때마다 앞 메시지를 10분씩 뒤로 밀어요(실제로는 보낼 때마다 시각이 다름).
select pg_temp.login('00000000-0000-4000-8000-0000000000c1');
set local role authenticated; select public.send_sticker(pg_temp.get('RA'), 'qa-hi'); reset role; select pg_temp.age_messages();
set local role authenticated; select public.send_sticker(pg_temp.get('RA'), 'qa-go'); reset role; select pg_temp.age_messages();
set local role authenticated; select public.send_sticker(pg_temp.get('RA'), 'qa-done'); reset role; select pg_temp.age_messages();
set local role authenticated;
do $$ declare room text := pg_temp.get('RA'); begin
  perform pg_temp.expect_error(format('select public.send_sticker(%L, %L)', room, 'qa-thx'), 'STICKER_LIMIT');
  perform public.send_chat(room, '글 하나 쓰고');
end $$;
reset role; select pg_temp.age_messages();
set local role authenticated;
do $$ declare room text := pg_temp.get('RA'); begin
  perform pg_temp.ok((public.send_sticker(room, 'qa-thx')->>'sticker_id') = 'qa-thx', '스티커 글 사이에 끼면 다시 됨');
  perform pg_temp.expect_error(format('select public.send_sticker(%L, %L)', room, 'qa-coach'), 'STICKER_NOT_AVAILABLE');
  perform pg_temp.expect_error(format($q$insert into public.chat_messages(room_id, sender_id, body, sticker_id) values (%L, auth.uid(), 'x', 'qa-hi')$q$, room), '42501');
end $$;
reset role;
select pg_temp.age_messages();

-- ===== 5-0. 정모 장소: 로봄 장소 목록 + 장소 추가 요청(관리자 승인) =====
select pg_temp.login('00000000-0000-4000-8000-0000000000f6'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.request_meet_place('우리 아파트', 'apartment', 37.55, 126.91)$q$, 'PLACE_CATEGORY_NOT_ALLOWED');
  perform pg_temp.expect_error($q$select public.request_meet_place('공원 010-1234-5678', 'park', 37.55, 126.91)$q$, 'PLACE_REQUEST_CONTACT');
  perform pg_temp.expect_error($q$select public.request_meet_place('망원 근린공원', 'park', 37.55, 126.91, '서울 마포구', '카톡 아이디 abc123')$q$, 'PLACE_REQUEST_CONTACT');
  perform pg_temp.put('PREQ', public.request_meet_place('망원 근린공원', 'park', 37.556, 126.905, '서울 마포구', '아침에 밝음',
                                                        'https://www.mapo.go.kr/site/main/home')::text);
  perform pg_temp.ok((select status from public.meet_place_requests where id = pg_temp.get('PREQ')::uuid) = 'PENDING', '장소 요청 = 기다림');
  perform pg_temp.expect_error($q$insert into public.meet_places(source, source_ref, name, category, lat, lon, verified_by) values ('admin', 'x', '내 집', 'park', 37.5, 126.9, 'admin')$q$, '42501');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.meet_place_requests) = 0, '남의 장소 요청은 안 보임');
  perform pg_temp.expect_error(format('select public.admin_decide_place_request(%L, true)', pg_temp.get('PREQ')), 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ declare v uuid; begin
  v := public.admin_decide_place_request(pg_temp.get('PREQ')::uuid, true, '공원 확인');
  perform pg_temp.ok((select source || ':' || status || ':' || coalesce(sido, '') from public.meet_places where id = v) = 'request:ACTIVE:서울', '승인 → 정모 장소 생김');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.meet_notifications where user_id = '00000000-0000-4000-8000-0000000000f6' and kind = 'place_request_result'), '요청 결과 알림');
end $$;

-- ===== 5. 정모 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; p uuid := '00000000-0000-4000-8000-00000000aa01'; begin
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 3, %L)', p, pg_temp.kst_at(3, '07:00'), '셋이 뛰기'), 'MEETUP_CAPACITY');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 31, %L)', p, pg_temp.kst_at(3, '07:00'), '많이 뛰기'), 'MEETUP_CAPACITY');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(3, '23:00'), '밤 뛰기'), 'MEETUP_TIME_WINDOW');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(3, '04:30'), '새벽 뛰기'), 'MEETUP_TIME_WINDOW');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', '00000000-0000-4000-8000-00000000aa02', pg_temp.kst_at(3, '07:00'), '숨긴 곳'), 'MEETUP_PLACE_NOT_PUBLIC');
  j := public.create_meetup(p, pg_temp.kst_at(3, '07:00'), 8, '토요 5K', '문의 runner@example.com', 5000, '6:30', true);
  perform pg_temp.ok((j->>'masked')::boolean and j->'mask_kinds' ? 'email', '6 정모 설명 가림');
  perform pg_temp.put('M1', j->>'meetup_id');
  perform pg_temp.put('M2', public.create_meetup(p, pg_temp.kst_at(3, '07:00'), 4, '토요 10K', '', 10000, '5:30', false, pg_temp.get('RA'))->>'meetup_id');
end $$;
reset role;
-- 38° 스위치 켬 → 36.5° 인 D 는 못 엶
update public.feature_flags set enabled = true where key = 'meet.create_min_temp';
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', '00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(3, '07:00'), 'D 정모'), 'TEMP_TOO_LOW');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L, %L, null, null, false, %L)', '00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(3, '07:00'), 'D 방 정모', '', pg_temp.get('RA')), 'TEMP_TOO_LOW');
end $$;
reset role;
update public.feature_flags set enabled = false where key = 'meet.create_min_temp';
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L, %L, null, null, false, %L)', '00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(3, '07:00'), 'D 방 정모', '', pg_temp.get('RA')), 'ROOM_MANAGER_REQUIRED');
  perform public.join_meetup(pg_temp.get('M2')::uuid);
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin perform public.join_meetup(pg_temp.get('M1')::uuid); perform public.join_meetup(pg_temp.get('M2')::uuid); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin perform public.join_meetup(pg_temp.get('M2')::uuid); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_meetup(%L)', pg_temp.get('M2')), 'MEETUP_FULL');
  perform pg_temp.ok((select going_count from public.meetups where id = pg_temp.get('M2')::uuid) = 4, '5 정모 인원 4/4');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'meetups'
                     and column_name ~ '(address|addr|주소)'), '5 정모 표에 주소 적는 칸 없음(장소는 meet_places 참조만)');
  -- 출발 2시간 전 정리: M1(2명) 취소 + 알림, M2(4명) 확정
  perform runningbom_private.meet_sweep(pg_temp.kst_at(3, '07:00') - interval '119 minutes');
  perform pg_temp.ok((select status || ':' || cancel_reason from public.meetups where id = pg_temp.get('M1')::uuid) = 'cancelled:not_enough', '5 2시간 전 3명 미만 → 자동 취소');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'meetup_cancelled' and ref_id = pg_temp.get('M1')) = 2, '5 취소 알림 2줄(연 사람·참석자)');
  perform pg_temp.ok((select status from public.meetups where id = pg_temp.get('M2')::uuid) = 'confirmed', '5 3명 이상 → 확정');
end $$;

-- ===== 7. 러닝 온도 =====
alter table public.meetups disable trigger meetups_validate;   -- 2시간 전에 뛴 것으로(시험 때만 시각 범위 검사 잠깐 끔)
update public.meetups set starts_at = now() - interval '2 hours' where id = pg_temp.get('M2')::uuid;
alter table public.meetups enable trigger meetups_validate;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.expect_error(format('select public.confirm_meetup_attendance(%L, array[%L]::uuid[], null)', pg_temp.get('M2'),
    '00000000-0000-4000-8000-0000000000b1'), 'ATTENDANCE_INCOMPLETE');
  j := public.confirm_meetup_attendance(pg_temp.get('M2')::uuid,
    array['00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000d1']::uuid[],
    array['00000000-0000-4000-8000-0000000000c1']::uuid[]);
  perform pg_temp.ok((j->>'temp_counted')::boolean, '7 3명 참석 → 온도 반영');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select delta from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000a1' and reason = 'meetup_host_success') = 0.3, '7 정모 잘 끝냄 +0.3');
  perform pg_temp.ok((select delta from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000d1' and reason = 'meetup_attend') = 0.2, '7 참석 +0.2');
  perform pg_temp.ok((select delta from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000c1' and reason = 'meetup_noshow') = -1.0, '7 노쇼 −1.0');
  perform pg_temp.ok(runningbom_private.temp_for('00000000-0000-4000-8000-0000000000d1') = 36.7, '7 36.5 에서 시작 → 36.7');
  -- 같은 사람(B→D) 칭찬이 30일 안에 이미 셈 → 이번엔 안 셈
  insert into public.meetup_praises(meetup_id, giver_id, receiver_id, categories, counted, created_at)
  values (pg_temp.get('M1')::uuid, '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000d1', '{kind}', true, now() - interval '10 days');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not (public.praise_runner(pg_temp.get('M2')::uuid, '00000000-0000-4000-8000-0000000000d1', '{on_time,pace}')->>'temp_counted')::boolean,
                     '7 같은 사람 칭찬은 30일에 1번만 셈');
  perform pg_temp.expect_error(format('select public.praise_runner(%L, %L, %L)', pg_temp.get('M2'), '00000000-0000-4000-8000-0000000000d1', '{kind}'), 'ALREADY_PRAISED');
  perform pg_temp.expect_error(format('select public.praise_runner(%L, %L, %L)', pg_temp.get('M2'), '00000000-0000-4000-8000-0000000000a1', '{money}'), '22023');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.praise_runner(pg_temp.get('M2')::uuid, '00000000-0000-4000-8000-0000000000d1', '{guide,beginner_care}')->>'temp_counted')::boolean, '7 칭찬 +0.1(항목 저장)');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin   -- 노쇼한 사람은 칭찬 못 함
  perform pg_temp.expect_error(format('select public.praise_runner(%L, %L, %L)', pg_temp.get('M2'), '00000000-0000-4000-8000-0000000000a1', '{kind}'), 'PRAISE_NOT_ALLOWED');
end $$;
reset role;
-- 늦은 취소 −0.3
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin perform pg_temp.put('M3', public.create_meetup('00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(3, '07:00'), 6, '늦은 취소 시험')->>'meetup_id'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin perform public.join_meetup(pg_temp.get('M3')::uuid); end $$;
reset role;
alter table public.meetups disable trigger meetups_validate;   -- 출발 1시간 전으로 옮기는 시험 때만(시각 범위 검사 잠깐 끔)
update public.meetups set starts_at = now() + interval '1 hour' where id = pg_temp.get('M3')::uuid;
alter table public.meetups enable trigger meetups_validate;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.leave_meetup(pg_temp.get('M3')::uuid)->>'late')::boolean, '7 출발 2시간 안 취소 = 늦은 취소');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select delta from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000e1' and reason = 'meetup_late_cancel') = -0.3, '7 늦은 취소 −0.3');
  -- 노쇼 2번 → 30일 정모 막힘
  perform runningbom_private.temp_add('00000000-0000-4000-8000-0000000000c1', -1.0, 'meetup_noshow', 'qa-noshow-2');
  perform pg_temp.ok(runningbom_private.apply_noshow_ban('00000000-0000-4000-8000-0000000000c1'), '8 노쇼 2번 → 막힘 생김');
  -- 하루 +0.6 한도(E 오늘 오른 것 0 에서): 0.2 + 0.3 + (0.2→0.1) + (0.1→0)
  perform pg_temp.ok(runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 0.2, 'meetup_attend', 'qa-cap1') = 0.2
                 and runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 0.3, 'meetup_host_success', 'qa-cap2') = 0.3
                 and runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 0.2, 'meetup_attend', 'qa-cap3') = 0.1
                 and runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 0.1, 'praise', 'qa-cap4') = 0, '7 하루 오름 +0.6 까지');
  perform pg_temp.ok(runningbom_private.temp_add('00000000-0000-4000-8000-0000000000e1', 0.2, 'meetup_attend', 'qa-cap1') = 0, '7 같은 사유·ref 는 한 번만');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_meetup(%L)', pg_temp.get('M1')), 'MEETUP_JOIN_BANNED');
  perform pg_temp.ok(public.get_meet_eligibility()->>'meetup_join_banned_until' is not null, '8 eligibility 에 막힘 끝 날짜');
end $$;
reset role;
-- 0~99 자르기(줄마다): −50 → 0.0, +0.5 → 0.5(단순 합이면 −13), +99.9 두 번 → 99.0
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ begin
  perform public.admin_adjust_temp('00000000-0000-4000-8000-0000000000f3', -50.0, '시험 내림');
  perform public.admin_adjust_temp('00000000-0000-4000-8000-0000000000f3', 0.5, '시험 올림');
  perform pg_temp.ok((select t.temp from public.get_running_temps(array['00000000-0000-4000-8000-0000000000f3']::uuid[]) t) = 0.5, '7 0° 밑으로 안 감, 줄마다 자름');
  perform public.admin_adjust_temp('00000000-0000-4000-8000-0000000000f3', 99.9, '시험 올림2');
  perform public.admin_adjust_temp('00000000-0000-4000-8000-0000000000f3', 99.9, '시험 올림3');
  perform pg_temp.ok((select t.temp from public.get_running_temps(array['00000000-0000-4000-8000-0000000000f3']::uuid[]) t) = 99.0, '7 99° 위로 안 감');
end $$;
reset role;
-- 한 달 일: 크루방 4일 이상 활동(B) +0.1 · 3개월 쉼(K) 36.5 쪽으로 0.1
select pg_temp.login('00000000-0000-4000-8000-0000000000b1');
insert into public.chat_messages(room_id, sender_id, body, created_at)
  select pg_temp.get('RA'), '00000000-0000-4000-8000-0000000000b1', '지난달 이야기 ' || d,
         ((date_trunc('month', (now() at time zone 'Asia/Seoul')) - interval '1 month' + make_interval(days => d)) at time zone 'Asia/Seoul') + interval '9 hours'
  from unnest(array[2, 5, 9, 14]) d;
select pg_temp.login('');
insert into public.temp_ledger(user_id, delta, reason, ref_id, day_key, created_at)
  values ('00000000-0000-4000-8000-0000000000f5', 1.0, 'admin_adjust', 'qa-old', (now() - interval '120 days')::date, now() - interval '120 days');
do $$ declare j jsonb; begin
  j := runningbom_private.temp_monthly_jobs(now(), true);
  perform pg_temp.ok(exists (select 1 from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000b1' and reason = 'crew_clean_month' and delta = 0.1), '7 크루방 한 달 매너 +0.1');
  perform pg_temp.ok(runningbom_private.temp_for('00000000-0000-4000-8000-0000000000f5') = 37.4, '7 3개월 쉼 → 37.5 에서 37.4');
  j := runningbom_private.temp_monthly_jobs(now(), true);
  perform pg_temp.ok(runningbom_private.temp_for('00000000-0000-4000-8000-0000000000f5') = 37.4, '7 같은 달 두 번 돌아도 한 번만');
  perform pg_temp.expect_error($q$update public.temp_ledger set delta = 9 where user_id = '00000000-0000-4000-8000-0000000000f5'$q$, 'TEMP_LEDGER_APPEND_ONLY');
  perform pg_temp.expect_error($q$delete from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000f5'$q$, 'TEMP_LEDGER_APPEND_ONLY');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.get_my_temp_history(50)) >= 2, '7 본인 "왜 바뀌었나" 목록');
  perform pg_temp.ok((select count(*) from public.my_temp_history) >= 2, '7 본인 원장 보기(view)');
  perform pg_temp.expect_error($q$select actor_id from public.temp_ledger$q$, '42501');
  perform pg_temp.expect_error($q$insert into public.temp_ledger(user_id, delta, reason, ref_id, day_key) values (auth.uid(), 5, 'admin_adjust', 'x', current_date)$q$, '42501');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000d1') = 0, '7 남의 원장은 안 보임');
end $$;
reset role;
select pg_temp.age_messages();

-- ===== 8. 제재 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ declare s0 uuid; s1 uuid; begin
  s0 := public.admin_issue_sanction('00000000-0000-4000-8000-0000000000f4', '시험 욕설');
  s1 := public.admin_issue_sanction('00000000-0000-4000-8000-0000000000f4', '시험 욕설 반복');
  perform pg_temp.ok((select stage from public.sanctions where id = s0) = 0 and (select stage from public.sanctions where id = s1) = 1, '8 경고 → 1일');
  perform pg_temp.ok((select ends_at - starts_at from public.sanctions where id = s1) = interval '1 day', '8 1일 기간');
  perform pg_temp.put('S1', s1::text);
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000f4'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.join_room('o-jeju', true)$q$, 'SANCTIONED');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', '00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(3, '07:00'), '제재 중'), 'SANCTIONED');
  perform pg_temp.expect_error($q$insert into public.chat_messages(room_id, sender_id, body) values ('daily', auth.uid(), '제재 중 옛 방')$q$, 'SANCTIONED');
  perform pg_temp.expect_error($q$insert into public.posts(author_id, kind, visibility, body) values (auth.uid(), 'GENERAL', 'PUBLIC', '제재 중 글')$q$, 'SANCTIONED');
  perform pg_temp.expect_error(format('select public.join_meetup(%L)', pg_temp.get('M3')), 'SANCTIONED');
  perform pg_temp.put('APPEAL', public.appeal_sanction(pg_temp.get('S1')::uuid, '시험 이의 신청 내용입니다')::text);
  perform pg_temp.expect_error(format('select public.appeal_sanction(%L, %L)', pg_temp.get('S1'), '두 번째 이의 신청입니다'), 'APPEAL_ALREADY_USED');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(runningbom_private.temp_add('00000000-0000-4000-8000-0000000000f4', 0.2, 'meetup_attend', 'qa-sanc') = 0, '7 제재 중 온도 안 오름');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ declare i integer; v uuid; begin
  for i in 1..4 loop v := public.admin_issue_sanction('00000000-0000-4000-8000-0000000000f4', '시험 사다리 ' || i); end loop;
  perform pg_temp.ok((select stage from public.sanctions where id = v) = 5 and (select ends_at from public.sanctions where id = v) is null, '8 사다리 3일 → 7일 → 30일 → 영구');
  perform public.admin_decide_appeal(pg_temp.get('APPEAL')::uuid, true, '시험');
  perform pg_temp.ok((select lift_reason from public.sanctions where id = pg_temp.get('S1')::uuid) = 'appeal_accepted', '8 이의 신청 받아들이면 풀림');
  -- 신고 확정: 무거움 −2.0(C), 아주 무거움 −5.0 + 바로 제재(N)
  perform public.admin_confirm_report('00000000-0000-4000-8000-0000000000c1', 'chat:qa-heavy', 'heavy', '연락처 요구');
  perform public.admin_confirm_report('00000000-0000-4000-8000-0000000000f3', 'chat:qa-severe', 'severe', '위협');
  perform pg_temp.ok((select delta from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000c1' and reason = 'report_heavy') = -2.0, '7 신고 확정 무거움 −2.0');
  perform pg_temp.ok((select stage from public.sanctions where user_id = '00000000-0000-4000-8000-0000000000f3' and report_ref = 'chat:qa-severe') = 3, '8 아주 무거움 −5.0 → 바로 제재(최소 7일)');
  perform pg_temp.ok(exists (select 1 from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000f3' and reason = 'report_severe' and delta = -5.0), '7 아주 무거움 −5.0');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ declare lid bigint; begin
  select id into lid from public.temp_ledger where reason = 'report_heavy';
  perform public.appeal_temp_change(lid, '온도 이의 신청 시험입니다');
  perform pg_temp.expect_error(format('select public.appeal_temp_change(%s, %L)', lid, '두 번째 온도 이의 신청'), 'APPEAL_ALREADY_USED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ begin
  perform public.admin_decide_temp_appeal((select id from public.temp_appeals limit 1), true);
  perform pg_temp.ok(exists (select 1 from public.temp_ledger where user_id = '00000000-0000-4000-8000-0000000000c1' and reason = 'appeal_reversal' and delta = 2.0), '7 온도 이의 받아들임 → 되돌림 +2.0');
end $$;
reset role;
-- 3명 신고 → 메시지 자동 가림(기존 트리거)
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin perform pg_temp.put('BAD_MSG', public.send_chat(pg_temp.get('RA'), '[시험] 신고 대상 메시지')->>'id'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values (auth.uid(), pg_temp.get('BAD_MSG')::uuid, '시험 신고');
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values (auth.uid(), pg_temp.get('BAD_MSG')::uuid, '시험 신고');
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values (auth.uid(), pg_temp.get('BAD_MSG')::uuid, '시험 신고');
reset role;
do $$ begin
  perform pg_temp.ok((select status from public.chat_messages where id = pg_temp.get('BAD_MSG')::uuid) = 'QUARANTINED', '8 서로 다른 3명 신고 → 자동 가림');
end $$;
select pg_temp.age_messages();

-- ===== 방장 권한(§15-13) =====
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare room text := pg_temp.get('RA'); begin
  perform public.set_room_co_leader(room, '00000000-0000-4000-8000-0000000000b1', true);
  perform public.set_room_co_leader(room, '00000000-0000-4000-8000-0000000000c1', true);
  perform pg_temp.expect_error(format('select public.set_room_co_leader(%L, %L, true)', room, '00000000-0000-4000-8000-0000000000d1'), 'CO_LEADER_LIMIT');
  perform public.pin_room_notice(room, (select id from public.chat_messages where room_id = room and body = '반가워요'));
  perform pg_temp.ok((select pinned_message_id from public.chat_rooms where id = room) is not null, '방장 공지 고정');
  perform pg_temp.expect_error(format('select public.kick_room_member(%L, %L, null)', room, '00000000-0000-4000-8000-0000000000d1'), 'KICK_REASON_REQUIRED');
  perform pg_temp.expect_error(format('select public.kick_room_member(%L, %L, %L)', room, '00000000-0000-4000-8000-0000000000d1', 'bad'), 'KICK_REASON_REQUIRED');
  perform pg_temp.put('KICK', public.kick_room_member(room, '00000000-0000-4000-8000-0000000000d1', 'ad', '홍보 글')::text);
  perform public.mute_room_member(room, '00000000-0000-4000-8000-0000000000e1', '1h', '도배');
  perform pg_temp.ok((select count(*) from public.get_room_events(room) where action = 'kick' and reason = 'ad') = 1, '방장은 내보낸 사유 봄');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('RA')), 'ROOM_BANNED');
  perform pg_temp.expect_error(format('select public.pin_room_notice(%L, null)', pg_temp.get('RA')), 'ROOM_MANAGER_REQUIRED');
  perform pg_temp.ok(public.report_room_action(pg_temp.get('KICK')::uuid, 'unfair_kick', '억울해요') is not null, '방장 행동 신고(당한 사람)');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select priority from runningbom_private.review_queue where target_type = 'ROOM_ACTION' and target_id = pg_temp.get('KICK')::uuid) = 5, '방장 남용 신고 → 신고함');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin perform public.lift_room_ban(pg_temp.get('RA'), '00000000-0000-4000-8000-0000000000d1'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.join_room(pg_temp.get('RA'), true)->>'room_id') is not null, '방장이 풀면 다시 들어옴');
  perform pg_temp.ok((select count(*) from public.get_room_events(pg_temp.get('RA')) where action = 'kick' and reason is null) = 1, '멤버에겐 "내보냈어요" 한 줄만(사유 없음)');
  perform pg_temp.ok((select count(*) from public.chat_room_actions where room_id = pg_temp.get('RA')) = 0, '멤버는 남의 방 기록 표 직접 못 읽음(사유 숨김)');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RA'), '말 막힘 중'), 'MUTED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin   -- 부방장은 방장을 못 내보냄
  perform pg_temp.expect_error(format('select public.kick_room_member(%L, %L, %L)', pg_temp.get('RA'), '00000000-0000-4000-8000-0000000000a1', 'other'), 'ROOM_LEADER_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform public.transfer_room_leader(pg_temp.get('RA'), '00000000-0000-4000-8000-0000000000b1');
  perform pg_temp.ok((select owner_id from public.chat_rooms where id = pg_temp.get('RA')) = '00000000-0000-4000-8000-0000000000b1', '방장 넘기기');
end $$;
reset role;
-- 방장 30일 안 들어옴 → 부방장(C)에게 자동으로
update public.chat_members set last_active_at = now() - interval '40 days'
  where room_id = pg_temp.get('RA') and user_id = '00000000-0000-4000-8000-0000000000b1';
do $$ begin
  perform runningbom_private.meet_sweep(now());
  perform pg_temp.ok((select owner_id from public.chat_rooms where id = pg_temp.get('RA')) = '00000000-0000-4000-8000-0000000000c1', '방장 30일 → 부방장에게 자동 넘김');
  perform pg_temp.ok(exists (select 1 from public.chat_room_actions where room_id = pg_temp.get('RA') and action = 'auto_transfer'), '자동 넘김 기록');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.schedule_room_close(pg_temp.get('RA')) > now() + interval '6 days', '방 닫기 7일 예고');
end $$;
reset role;
do $$ begin
  perform runningbom_private.meet_sweep(now() + interval '8 days');
  perform pg_temp.ok((select status from public.chat_rooms where id = pg_temp.get('RA')) = 'closed', '예고 7일 뒤 닫힘');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RA'), '닫힌 방'), 'ROOM_NOT_OPEN');
end $$;
reset role;

-- ===== 2·9. 1:1 없음 · RLS · 함수 잠금 =====
do $$ begin
  perform pg_temp.ok(not exists (select 1 from information_schema.tables where table_schema in ('public', 'runningbom_private')
                     and table_name ~ '(^|_)(dm|dms|direct|private_chat|whisper|one_on_one)(_|$)'), '2 개인 메시지 표 없음');
  perform pg_temp.ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname in ('public', 'runningbom_private') and p.proname ~ '(^|_)(dm|direct|whisper|private_message)(_|$)'), '2 개인 메시지 함수 없음');
  perform pg_temp.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                     where c.relkind = 'r' and not c.relrowsecurity and (n.nspname, c.relname) in (
                       ('public', 'chat_members'), ('public', 'chat_room_bans'), ('public', 'chat_room_actions'), ('public', 'chat_room_action_reports'),
                       ('public', 'sticker_sets'), ('public', 'stickers'), ('public', 'meet_place_categories'), ('public', 'meet_places'), ('public', 'meet_place_requests'),
                       ('public', 'meetups'), ('public', 'meetup_members'), ('public', 'meetup_praises'), ('public', 'temp_ledger'),
                       ('public', 'temp_appeals'), ('public', 'sanctions'), ('public', 'meet_restrictions'), ('public', 'meet_notifications'),
                       ('public', 'plan_limits'), ('runningbom_private', 'admin_users'), ('runningbom_private', 'masked_originals'))),
                     '9 새 표 전부 RLS 켜짐');
  perform pg_temp.ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname in ('public', 'runningbom_private') and p.prosecdef
                       and not coalesce(p.proconfig @> array['search_path=""'], false)), '9 SECURITY DEFINER 함수 전부 search_path 고정');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.create_crew_room(text,text,text,text,boolean)', 'execute'), '9 손님은 모임 RPC 못 부름');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.temp_add(uuid,numeric,text,text,uuid,text)', 'execute'), '9 회원은 온도 직접 못 더함');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.sync_meet_places_from_places()', 'execute'), '9 장소 옮기기는 서버 열쇠만');
  perform pg_temp.ok(not exists (select 1 from pg_proc where proname in ('register_naver_meet_place', 'classify_naver_category')), '9 네이버 장소 검색 길 없음(§16-2)');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$insert into public.meetups(host_id, meet_place_id, title, starts_at, capacity) values (auth.uid(), '00000000-0000-4000-8000-00000000aa01', 'x', now() + interval '1 day', 5)$q$, '42501');
  perform pg_temp.expect_error($q$insert into public.chat_members(room_id, user_id) values ('o-seoul', auth.uid())$q$, '42501');
  perform pg_temp.expect_error($q$update public.chat_rooms set status = 'open'$q$, '42501');
  perform pg_temp.expect_error($q$insert into public.sanctions(user_id, stage, reason) values (auth.uid(), 0, 'x')$q$, '42501');
  perform pg_temp.expect_error($q$delete from public.temp_ledger$q$, '42501');
  perform pg_temp.expect_error($q$select public.admin_issue_sanction(auth.uid(), '셀프')$q$, 'ADMIN_REQUIRED');
  perform pg_temp.expect_error($q$select public.admin_set_flag('meet.create_min_temp', true)$q$, 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('');
set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select count(*) from public.meetups$q$, '42501');
  perform pg_temp.expect_error($q$select count(*) from public.chat_members$q$, '42501');
end $$;
reset role;

-- ===== 4b. 프리미엄 한도(§15-20): 무료 3·1·2·2·플랜 1 / 프리미엄 30·5·7·5·플랜 5 · 표에서 null = 무제한 · 안전·도배 막기는 프리미엄도 같음 =====
-- 사람: P …c9 프리미엄 어른 · F …ca 무료 어른 · G …cb · H …cc 무료 어른(P 방 3명 채우기) · M …f1 만 17세를 잠깐 프리미엄으로.
-- 프리미엄 흉내: public.has_pass(uuid) 를 이 거래 안에서만 시험용으로 둠(v23 진짜 함수가 있으면 이름을 잠깐 바꿔 두고, 끝 rollback 으로 원래대로).
do $$
declare r record; P uuid := '00000000-0000-4000-8000-0000000000c9'; F uuid := '00000000-0000-4000-8000-0000000000ca';
begin
  update public.feature_flags set enabled = false where key in ('crew.create_conditions', 'meet.create_min_temp');
  if to_regprocedure('public.has_pass(uuid)') is not null then
    alter function public.has_pass(uuid) rename to has_pass_qa_saved;
  end if;
  create function public.has_pass(p uuid) returns boolean language sql stable set search_path = '' as
    $f$ select p in ('00000000-0000-4000-8000-0000000000c9'::uuid, '00000000-0000-4000-8000-0000000000f1'::uuid) $f$;
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000000c9'::uuid, '시험프리미엄P', 1988),
      ('00000000-0000-4000-8000-0000000000ca'::uuid, '시험무료F', 1987),
      ('00000000-0000-4000-8000-0000000000cb'::uuid, '시험무료G', 1986),
      ('00000000-0000-4000-8000-0000000000cc'::uuid, '시험무료H', 1985)) t(id, nick, byear) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'meet-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_meet_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname) values (r.id, r.nick);
    insert into public.profile_private(user_id, birth_year) values (r.id, r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  perform pg_temp.ok(runningbom_private.is_premium(P) and runningbom_private.is_premium('00000000-0000-4000-8000-0000000000f1')
                     and not runningbom_private.is_premium(F), '4b 시험 프리미엄 P · 만 17세 M · 무료 F');
  perform pg_temp.ok((select string_agg(key || '=' || free_limit || '/' || pass_limit, ' ' order by key) from public.plan_limits
                      where key in ('active_plans', 'chat_rooms', 'crew_rooms_owned', 'meetups_hosting', 'place_requests_pending', 'race_alerts', 'saved_routines', 'saved_workouts'))
                     = 'active_plans=1/5 chat_rooms=3/30 crew_rooms_owned=1/5 meetups_hosting=2/7 place_requests_pending=2/5 race_alerts=3/30 saved_routines=3/100 saved_workouts=3/100',
                     '4b 한도표 §15-20: 무료 / 프리미엄 숫자 8줄');
  perform pg_temp.ok(runningbom_private.limit_for(P, 'chat_rooms') = 30 and runningbom_private.limit_for(P, 'crew_rooms_owned') = 5
                     and runningbom_private.limit_for(P, 'meetups_hosting') = 7 and runningbom_private.limit_for(P, 'place_requests_pending') = 5
                     and runningbom_private.limit_for(P, 'active_plans') = 5, '4b 프리미엄 limit_for = 30 · 5 · 7 · 5 · 5');
  perform pg_temp.ok(runningbom_private.limit_for(F, 'chat_rooms') = 3 and runningbom_private.limit_for(F, 'crew_rooms_owned') = 1
                     and runningbom_private.limit_for(F, 'meetups_hosting') = 2 and runningbom_private.limit_for(F, 'place_requests_pending') = 2
                     and runningbom_private.limit_for(F, 'active_plans') = 1, '4b 무료 limit_for = 3 · 1 · 2 · 2 · 1');
  perform pg_temp.ok(runningbom_private.limit_for(P, 'qa_unknown_key') = 0 and runningbom_private.limit_for(F, 'qa_unknown_key') = 0,
                     '4b 모르는 한도 키는 프리미엄도 0(닫힘)');
end $$;

-- F(무료): 크루방 운영 1 · 정모 2 · 장소 요청 대기 2 · 진행 중 플랜 1 에서 막힘
select pg_temp.login('00000000-0000-4000-8000-0000000000ca'); set local role authenticated;
do $$ declare i integer; j jsonb; p uuid := '00000000-0000-4000-8000-00000000aa01'; begin
  perform pg_temp.put('RF', public.create_crew_room('무료 F 방', '', '', null, true)->>'room_id');
  perform pg_temp.expect_error($q$select public.create_crew_room('무료 F 둘째', '', '', null, true)$q$, 'LIMIT_CREW_ROOMS_OWNED');
  for i in 2..3 loop perform public.create_meetup(p, pg_temp.kst_at(i, '07:00'), 8, '무료 정모 ' || i); end loop;
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(5, '07:00'), '무료 셋째'), 'MEETUP_HOST_LIMIT');
  perform public.request_meet_place('무료 가 공원', 'park', 37.551, 126.901);
  perform public.request_meet_place('무료 나 공원', 'park', 37.552, 126.902);
  perform pg_temp.expect_error($q$select public.request_meet_place('무료 다 공원', 'park', 37.553, 126.903)$q$, 'PLACE_REQUEST_LIMIT');
  j := public.get_meet_eligibility();
  perform pg_temp.ok((j#>>'{limits,chat_rooms,limit}')::integer = 3 and (j#>>'{limits,crew_rooms_owned,limit}')::integer = 1
                     and (j#>>'{limits,meetups_hosting,limit}')::integer = 2 and (j#>>'{limits,meetups_hosting,used}')::integer = 2
                     and (j#>>'{limits,place_requests_pending,limit}')::integer = 2 and (j#>>'{limits,place_requests_pending,used}')::integer = 2,
                     '4b eligibility 무료: 한도 3 · 1 · 2 · 2');
  perform pg_temp.ok(not (j->>'can_create_room')::boolean and j->'room_blockers' ? 'LIMIT_CREW_ROOMS_OWNED'
                     and not (j->>'can_open_meetup')::boolean and j->'meetup_blockers' ? 'MEETUP_HOST_LIMIT', '4b eligibility 무료: 크루방·정모 한도 막힘 표시');
  insert into public.plans(user_id, kind, origin, title, start_on, end_on, engine_version, plan_json)
  values (auth.uid(), 'run', 'custom', '무료 플랜 하나', current_date, current_date + 30, 1, '{}');
  perform pg_temp.expect_error($q$insert into public.plans(user_id, kind, origin, title, start_on, end_on, engine_version, plan_json)
    values (auth.uid(), 'run', 'race', '무료 플랜 둘', current_date, current_date + 30, 1, '{}')$q$, 'PASS_REQUIRED');
end $$;
reset role;
-- G·H 가 방 하나씩(뒤에서 P·F 가 들어감)
select pg_temp.login('00000000-0000-4000-8000-0000000000cb'); set local role authenticated;
do $$ begin perform pg_temp.put('RG', public.create_crew_room('무료 G 방', '', '', null, true)->>'room_id'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000cc'); set local role authenticated;
do $$ begin perform pg_temp.put('RH', public.create_crew_room('무료 H 방', '', '', null, true)->>'room_id'); end $$;
reset role;

-- P(프리미엄): 무료 한도는 넘고 프리미엄 한도(운영 5 · 정모 7 · 장소 대기 5 · 플랜 5)에서 막힘
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ declare i integer; j jsonb; p uuid := '00000000-0000-4000-8000-00000000aa01'; begin
  for i in 1..5 loop
    perform pg_temp.put('RP' || i, public.create_crew_room('프리미엄 방 ' || chr(44032 + (i - 1) * 588), '', '', null, true)->>'room_id');
  end loop;
  perform pg_temp.ok((select count(*) from public.chat_rooms where owner_id = auth.uid() and kind = 'crew') = 5, '4b 프리미엄 크루방 운영 5개(무료 1 넘음)');
  perform pg_temp.expect_error($q$select public.create_crew_room('프리미엄 여섯째', '', '', null, true)$q$, 'LIMIT_CREW_ROOMS_OWNED');
  perform pg_temp.ok((public.join_room(pg_temp.get('RG'), true)->>'room_id') = pg_temp.get('RG'), '4b 프리미엄 톡방 6번째 들어감(무료 3 넘음)');
  -- 정모 안전 규칙은 프리미엄도 같음(한도에 닿기 전에 확인)
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(3, '23:00'), '프리미엄 밤'), 'MEETUP_TIME_WINDOW');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, now() + interval '1 hour', '프리미엄 곧'), 'MEETUP_TOO_SOON');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(20, '07:00'), '프리미엄 멀리'), 'MEETUP_TOO_FAR');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', '00000000-0000-4000-8000-00000000aa02', pg_temp.kst_at(3, '07:00'), '프리미엄 숨긴 곳'), 'MEETUP_PLACE_NOT_PUBLIC');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 31, %L)', p, pg_temp.kst_at(3, '07:00'), '프리미엄 많이'), 'MEETUP_CAPACITY');
  for i in 2..8 loop perform public.create_meetup(p, pg_temp.kst_at(i, '07:00'), 8, '프리미엄 정모 ' || i); end loop;
  perform pg_temp.ok((select count(*) from public.meetups where host_id = auth.uid() and status in ('recruiting', 'confirmed')) = 7, '4b 프리미엄 정모 7개 동시에 엶(무료 2 넘음)');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', p, pg_temp.kst_at(9, '07:00'), '프리미엄 여덟째'), 'MEETUP_HOST_LIMIT');
  for i in 1..5 loop perform public.request_meet_place('프리미엄 공원 ' || chr(44032 + (i - 1) * 588), 'park', 37.56 + i * 0.001, 126.91); end loop;
  perform pg_temp.ok((select count(*) from public.meet_place_requests where user_id = auth.uid() and status = 'PENDING') = 5, '4b 프리미엄 장소 요청 대기 5개(무료 2 넘음)');
  j := public.get_meet_eligibility();
  perform pg_temp.ok((j->>'is_premium')::boolean and (j#>>'{limits,chat_rooms,limit}')::integer = 30 and (j#>>'{limits,chat_rooms,used}')::integer = 6
                     and (j#>>'{limits,crew_rooms_owned,limit}')::integer = 5 and (j#>>'{limits,crew_rooms_owned,used}')::integer = 5
                     and (j#>>'{limits,meetups_hosting,limit}')::integer = 7 and (j#>>'{limits,meetups_hosting,used}')::integer = 7
                     and (j#>>'{limits,place_requests_pending,limit}')::integer = 5 and (j#>>'{limits,place_requests_pending,used}')::integer = 5,
                     '4b eligibility 프리미엄: 한도 30 · 5 · 7 · 5 · 쓴 개수');
  perform pg_temp.ok(j->'room_blockers' ? 'LIMIT_CREW_ROOMS_OWNED' and not (j->'room_blockers' ? 'LIMIT_CHAT_ROOMS') and j->'meetup_blockers' ? 'MEETUP_HOST_LIMIT',
                     '4b eligibility 프리미엄: 운영 5/5 · 정모 7/7 막힘, 톡방 6/30 은 안 막힘');
  for i in 1..5 loop
    insert into public.plans(user_id, kind, origin, title, start_on, end_on, engine_version, plan_json)
    values (auth.uid(), 'run', case when i % 2 = 0 then 'race' else 'custom' end, '프리미엄 플랜 ' || i, current_date, current_date + 30, 1, '{}');
  end loop;
  perform pg_temp.ok((select count(*) from public.plans where user_id = auth.uid() and status = 'active') = 5, '4b 프리미엄 진행 중 플랜 5개(대회 플랜 포함, 무료 1 넘음)');
  perform pg_temp.expect_error($q$insert into public.plans(user_id, kind, origin, title, start_on, end_on, engine_version, plan_json)
    values (auth.uid(), 'run', 'race', '프리미엄 플랜 여섯', current_date, current_date + 30, 1, '{}')$q$, 'PASS_REQUIRED');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RP1'), '혼자 방'), 'ROOM_NOT_OPEN');
end $$;
reset role;

-- 운영이 표 한 줄을 바꾸면 바로 적용: 톡방 프리미엄 칸 6 → P(6/6) 막힘, null(무제한) → 들어감 · eligibility limit = JSON null
update public.plan_limits set pass_limit = 6 where key = 'chat_rooms';
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('RH')), 'LIMIT_CHAT_ROOMS');
  perform pg_temp.ok(public.get_meet_eligibility()->'room_blockers' ? 'LIMIT_CHAT_ROOMS', '4b 프리미엄도 자기 톡방 한도(6/6)에서 막힘 표시');
end $$;
reset role;
update public.plan_limits set pass_limit = null where key = 'chat_rooms';
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.ok((public.join_room(pg_temp.get('RH'), true)->>'room_id') = pg_temp.get('RH'), '4b 표에서 null → 무제한: 7번째 들어감');
  j := public.get_meet_eligibility();
  perform pg_temp.ok(j#>'{limits,chat_rooms,limit}' = 'null'::jsonb and (j#>>'{limits,chat_rooms,used}')::integer = 7, '4b eligibility: limit JSON null = 무제한');
end $$;
reset role;
update public.plan_limits set pass_limit = 30 where key = 'chat_rooms';
-- 장소 요청: 대기 5개 한도(하루 5개와 따로 보려고 요청 시각을 이틀 앞으로) → null 이면 대기는 무제한이어도 하루 5개(도배 막기)는 그대로
update public.meet_place_requests set created_at = created_at - interval '2 days' where user_id = '00000000-0000-4000-8000-0000000000c9';
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.request_meet_place('프리미엄 여섯째 공원', 'park', 37.571, 126.921)$q$, 'PLACE_REQUEST_LIMIT');
end $$;
reset role;
update public.plan_limits set pass_limit = null where key = 'place_requests_pending';
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ declare i integer; begin
  for i in 1..5 loop perform public.request_meet_place('무제한 공원 ' || chr(44032 + (i - 1) * 588), 'park', 37.58 + i * 0.001, 126.93); end loop;
  perform pg_temp.ok((select count(*) from public.meet_place_requests where user_id = auth.uid() and status = 'PENDING') = 10, '4b 대기 null → 10개까지 됨');
  perform pg_temp.expect_error($q$select public.request_meet_place('하루 여섯째 공원', 'park', 37.591, 126.941)$q$, 'PLACE_REQUEST_LIMIT');
end $$;
reset role;
update public.plan_limits set pass_limit = 5 where key = 'place_requests_pending';
-- 무료 F 는 크루방 참여 3개(내 방 + G·H 방)에서 막힘 — P 와 같은 순간에도 무료 한도는 그대로
select pg_temp.login('00000000-0000-4000-8000-0000000000ca'); set local role authenticated;
do $$ begin
  perform public.join_room(pg_temp.get('RG'), true);
  perform public.join_room(pg_temp.get('RH'), true);
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('RP2')), 'LIMIT_CHAT_ROOMS');
  perform pg_temp.ok((public.get_meet_eligibility()->'room_blockers') ? 'LIMIT_CHAT_ROOMS', '4b eligibility 무료: 톡방 3/3 막힘 표시');
end $$;
reset role;
-- P 방에 G·H 가 들어와 3명 → 열림. 2명일 때는 프리미엄 방장도 대화 못 함(1:1 막기).
select pg_temp.login('00000000-0000-4000-8000-0000000000cb'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('RP1'), true); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RP1'), '둘이 방'), 'ROOM_NOT_OPEN'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000cc'); set local role authenticated;
do $$ begin perform pg_temp.ok((public.join_room(pg_temp.get('RP1'), true)->>'status') = 'open', '4b 프리미엄 방도 3명 모여야 열림'); end $$;
reset role;
select pg_temp.age_messages();
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ declare room text := pg_temp.get('RP1'); begin
  perform public.send_sticker(room, 'qa-hi');
  perform public.send_sticker(room, 'qa-go');
  perform public.send_sticker(room, 'qa-done');
  perform pg_temp.expect_error(format('select public.send_sticker(%L, %L)', room, 'qa-thx'), 'STICKER_LIMIT');
  perform public.send_chat(room, '프리미엄 하나');
  perform public.send_chat(room, '프리미엄 둘');
  perform public.send_chat(room, '프리미엄 셋');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', room, '프리미엄 넷'), '잠시 쉬었다');
end $$;
reset role;
-- 만 17세는 프리미엄이어도 모임 잠김
select pg_temp.login('00000000-0000-4000-8000-0000000000f1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.join_room('o-seoul', true)$q$, 'MEET_AGE_REQUIRED');
  perform pg_temp.expect_error($q$select public.create_crew_room('미성년 프리미엄 방', '', '', null, true)$q$, 'MEET_AGE_REQUIRED');
end $$;
reset role;
-- 제재 중이면 프리미엄도 막힘
select pg_temp.login('00000000-0000-4000-8000-0000000000f9'); set local role authenticated;
do $$ declare v uuid; begin
  v := public.admin_issue_sanction('00000000-0000-4000-8000-0000000000c9', '시험 프리미엄 경고');
  v := public.admin_issue_sanction('00000000-0000-4000-8000-0000000000c9', '시험 프리미엄 1일');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000c9'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.create_crew_room('제재 중 프리미엄', '', '', null, true)$q$, 'SANCTIONED');
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('RA')), 'SANCTIONED');
  perform pg_temp.expect_error(format('select public.create_meetup(%L, %L, 8, %L)', '00000000-0000-4000-8000-00000000aa01', pg_temp.kst_at(7, '07:00'), '제재 중'), 'SANCTIONED');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('RP1'), '제재 중 말'), 'SANCTIONED');
  perform pg_temp.ok(not (public.get_meet_eligibility()->>'can_create_room')::boolean, '4b 제재 중 프리미엄: 만들기 막힘 표시');
end $$;
reset role;

do $$ begin raise notice 'ALL PASS — v24_meet_safety'; end $$;
rollback;
