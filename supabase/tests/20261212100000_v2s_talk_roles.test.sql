-- =====================================================================================
-- v2s_talk_roles(⑱ 톡 — 방장 · 부방장 · 정모 리더 · 왕관 · 관리 기록 · 가림 · 여러 창 숫자) 시험 — 한 덩어리(psql -v ON_ERROR_STOP=1 -f · PGlite exec).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s talk'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212100000 까지).
-- 사람: L …a1 방장 · B …b1 부방장 · C …c1 · D …d1 · O …e1(다른 회원) · G …11 · H …12 · N …71(가입 1일) · X …f9 운영
-- 번호: 0 스위치 기본값 · 1 옛 동작 · 2 숫자(접힌 창) · 3 왕관 · 4 가리기 · 5 말 막기 · 6 내보내기 · 막기 · 7 들어오는 방식 ·
--       8 부방장 3/5 · 9 공지 3 · 10 천천히 · 11 딱지 · 12 알림 · 13 정모 리더 · 14 다시 봐 주세요 · 15 방장 30일 · 16 방 만들기 · 17 권한
-- 되돌리기 확인(이 파일 밖): 적용 → supabase/rollback/20261212100000_v2s_talk_roles_down.sql → 함수 · 트리거 · 정책 모양이 바탕과 같음 → 다시 적용 2번.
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
    raise notice 'PASS: % → %', left(p_sql, 80), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
create function pg_temp.age_messages() returns void language sql as $$
  update public.chat_messages set created_at = created_at - interval '10 minutes' where created_at > now() - interval '1 day' $$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || p)::uuid $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('a1', '시험방장L', 1990, 40), ('b1', '시험부방장B', 1991, 40), ('c1', '시험러너C', 1992, 40),
      ('d1', '시험러너D', 1993, 40), ('e1', '시험러너O', 1994, 40), ('11', '시험러너G', 1988, 40), ('12', '시험러너H', 1987, 40),
      ('71', '시험새회원N', 1995, 1), ('f9', '시험관리자X', 1985, 40)) t(tail, nick, byear, days) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.u(r.tail), 'talk-qa-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - make_interval(days => r.days), now());
    insert into public.member_handles(user_id, handle) values (pg_temp.u(r.tail), 'qa_tk_' || r.tail);
    insert into public.profiles(user_id, nickname, region_code) values (pg_temp.u(r.tail), r.nick, '서울 마포구');
    insert into public.profile_private(user_id, birth_year) values (pg_temp.u(r.tail), r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (pg_temp.u(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.u('f9'), 'owner');
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-00000000bb01', 'admin', 'qa-talk-park', '시험 톡 공원', 'park', 37.55, 126.91, '서울 마포구', 'admin');
end $$;

-- ===== 0. 스위치 기본값 · 새 칸 빈 값 =====
do $$ begin
  perform pg_temp.ok(not runningbom_private.flag_on('talk.create_rules') and not runningbom_private.flag_on('talk.leader_succession')
                     and not runningbom_private.flag_on('talk.limits'), '0 새 스위치 꺼짐(talk.create_rules · talk.leader_succession · 값 줄)');
  perform pg_temp.ok(runningbom_private.talk_limit('co_leader', 0) = 3 and runningbom_private.talk_limit('co_leader_big', 0) = 5
                     and runningbom_private.talk_limit('big_room', 0) = 100 and runningbom_private.talk_limit('notices', 0) = 3
                     and runningbom_private.talk_limit('meetup_leaders', 0) = 2, '0 서버 값 3 · 5 · 100 · 3 · 2');
  perform pg_temp.ok((select count(*) from public.chat_rooms where join_mode <> 'open' or slow_mode_sec <> 0 or tags <> '{}' or notice_ids <> '{}') = 0,
                     '0 있던 방 전부 새 칸 빈 값(누구나 · 천천히 끔 · 딱지 없음 · 공지 없음)');
  perform pg_temp.ok((select count(*) from public.chat_messages where hidden_at is not null) = 0, '0 가려진 글 0');
end $$;

-- ===== 1. 옛 동작 그대로 =====
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_crew_room('톡 시험 크루', '', '', '서울 마포구', true);
  perform pg_temp.put('R', j->>'room_id');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.join_room(pg_temp.get('R'), true);
  perform pg_temp.ok(j->>'status' = 'open' and (j->>'member_count')::integer = 4, '1 옛 join_room: 누구나 방은 그대로 들어감 · 3명 넘어 열림');
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform public.set_room_co_leader(pg_temp.get('R'), pg_temp.u('b1'), true);
  perform public.set_room_co_leader(pg_temp.get('R'), pg_temp.u('c1'), true);
  perform pg_temp.expect_error(format('select public.set_room_co_leader(%L, %L, true)', pg_temp.get('R'), pg_temp.u('d1')), 'CO_LEADER_LIMIT');
  perform public.set_room_co_leader(pg_temp.get('R'), pg_temp.u('c1'), false);
  perform pg_temp.ok(true, '1 옛 set_room_co_leader 는 2명 한도 그대로');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(runningbom_private.pick_successor(pg_temp.get('R'), pg_temp.u('a1')) = (
      select m.user_id from public.chat_members m where m.room_id = pg_temp.get('R') and m.user_id <> pg_temp.u('a1')
        and not runningbom_private.is_sanctioned(m.user_id)
      order by (m.role = 'co_leader') desc, case when m.role = 'co_leader' then m.last_active_at end desc nulls last,
               runningbom_private.temp_for(m.user_id) desc, m.joined_at limit 1), '1 꺼짐: pick_successor = 옛 SQL 답(부방장 B)');
end $$;

-- ===== 2. 접힌 창 숫자(talk_unread_counts) =====
select pg_temp.age_messages();
update public.chat_members set last_read_at = now() - interval '1 minute' where user_id = pg_temp.u('c1');
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform public.send_chat(pg_temp.get('R'), '안녕하세요 @시험러너C 내일 뛰어요');
  perform public.send_chat(pg_temp.get('R'), 'B 두 번째 말');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ declare x record; begin
  select * into x from public.talk_unread_counts(array[pg_temp.get('R')]);
  perform pg_temp.ok(x.unread = 2 and x.mentioned and x.notify_mode = 'all' and x.status = 'open' and x.last_at is not null,
                     '2 안 읽은 2 · @내 이름 불림 · 알림 전부 · 열림(한 번에)');
  perform pg_temp.ok((select count(*) from public.talk_unread_counts(array['daily'])) = 0, '2 내가 안 들어간 방은 줄 없음');
  perform pg_temp.ok((select count(*) from public.talk_unread_counts()) >= 1, '2 빈 인자 = 내 방 전부');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select mentioned from public.talk_unread_counts(array[pg_temp.get('R')])) = false, '2 D 는 불리지 않음');
end $$;
reset role;
select pg_temp.login(pg_temp.u('e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.talk_unread_counts(array[pg_temp.get('R')])) = 0, '2 다른 회원은 남의 방 숫자 0줄');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin perform pg_temp.expect_error('select * from public.talk_unread_counts()', '42501'); end $$;
reset role;

-- ===== 3. 왕관 · 깃발 한 곳(talk_badges) =====
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select badge = 'gold' and role = 'leader' and not flag from public.talk_badges(pg_temp.get('R')) where user_id = pg_temp.u('a1'))
                     and (select badge = 'silver' from public.talk_badges(pg_temp.get('R')) where user_id = pg_temp.u('b1'))
                     and (select badge is null and role = 'member' from public.talk_badges(pg_temp.get('R')) where user_id = pg_temp.u('c1')),
                     '3 방장 금 · 부방장 은 · 멤버 없음');
  perform pg_temp.ok((select count(*) from public.talk_badges(pg_temp.get('R'), null, array[pg_temp.u('a1')])) = 1, '3 고른 사람만');
  perform pg_temp.ok((select user_id from public.talk_badges(pg_temp.get('R')) limit 1) = pg_temp.u('a1'), '3 멤버 목록 맨 위 = 방장');
  perform pg_temp.expect_error('select * from public.talk_badges()', '22023');
end $$;
reset role;
select pg_temp.login(pg_temp.u('e1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select * from public.talk_badges(%L)', pg_temp.get('R')), 'NOT_ROOM_MEMBER'); end $$;
reset role;

-- ===== 4. 글 가리기(지우지 않음) =====
select pg_temp.age_messages();
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('MC', (public.send_chat(pg_temp.get('R'), 'C 의 원래 글')->>'id')); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('ML', (public.send_chat(pg_temp.get('R'), 'L 의 원래 글')->>'id')); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ declare n integer; j jsonb; begin
  perform pg_temp.put('MB', (public.send_chat(pg_temp.get('R'), 'B 의 원래 글')->>'id'));
  n := (select count(*) from public.chat_messages where room_id = pg_temp.get('R'));
  j := public.talk_hide_message(pg_temp.get('MC')::uuid, true, '광고');
  perform pg_temp.ok((j->>'hidden')::boolean and (select body = '가려진 글' and hidden_at is not null and hidden_by = pg_temp.u('b1') and status = 'ACTIVE'
                      from public.chat_messages where id = pg_temp.get('MC')::uuid), '4 부방장이 멤버 글 가림 → "가려진 글"로 남음');
  perform pg_temp.ok((select count(*) from public.chat_messages where room_id = pg_temp.get('R')) = n, '4 글 수 그대로(지우지 않음)');
  perform pg_temp.ok((public.talk_hide_message(pg_temp.get('MC')::uuid)->>'hidden')::boolean, '4 두 번 가려도 그대로');
  perform pg_temp.expect_error(format('select public.talk_hide_message(%L)', pg_temp.get('ML')), 'ROOM_LEADER_REQUIRED');
  perform pg_temp.expect_error('select public.talk_hide_message(''00000000-0000-4000-8000-000000000000'')', 'MESSAGE_NOT_FOUND');
  perform pg_temp.expect_error('select * from runningbom_private.talk_hidden_originals', '42501');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_hide_message(%L)', pg_temp.get('MB')), 'ROOM_MANAGER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform public.talk_hide_message(pg_temp.get('MB')::uuid);
  perform pg_temp.ok((select body from public.chat_messages where id = pg_temp.get('MB')::uuid) = '가려진 글', '4 방장은 부방장 글도 가림');
  perform pg_temp.ok(not (public.talk_hide_message(pg_temp.get('MB')::uuid, false)->>'hidden')::boolean, '4 되살림');
  perform pg_temp.ok((select body = 'B 의 원래 글' and hidden_at is null from public.chat_messages where id = pg_temp.get('MB')::uuid), '4 되살리면 원문 그대로');
  perform pg_temp.ok((select count(*) from public.talk_mod_log(pg_temp.get('R')) where action in ('hide', 'unhide') and source = 'talk') = 3,
                     '4 관리 기록에 가리기 2 · 되살림 1');
  perform pg_temp.ok((select count(*) from public.talk_mod_log(pg_temp.get('R')) where source = 'room' and action = 'co_leader_add') >= 1, '4 관리 기록 = 옛 기록도 함께');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select body from runningbom_private.talk_hidden_originals where message_id = pg_temp.get('MC')::uuid) = 'C 의 원래 글', '4 원문은 운영만 보는 표에');
  perform pg_temp.put('HIDE_C', (select id::text from runningbom_private.talk_mod_actions where action = 'hide' and message_id = pg_temp.get('MC')::uuid));
end $$;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.talk_mod_log(%L)', pg_temp.get('R')), 'ROOM_MANAGER_REQUIRED');
  perform pg_temp.ok((select count(*) from public.talk_unread_counts(array[pg_temp.get('R')])) = 1, '4 멤버도 숫자는 받음');
end $$;
reset role;

-- ===== 5. 잠깐 말 못 하게 10분 · 1시간 · 1일 =====
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_mute(%L, %L, 10)', pg_temp.get('R'), pg_temp.u('d1')), 'ROOM_MANAGER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ declare v timestamptz; begin
  perform pg_temp.expect_error(format('select public.talk_mute(%L, %L, 10)', pg_temp.get('R'), pg_temp.u('a1')), 'ROOM_LEADER_REQUIRED');
  perform pg_temp.expect_error(format('select public.talk_mute(%L, %L, 5)', pg_temp.get('R'), pg_temp.u('d1')), '22023');
  perform pg_temp.expect_error(format('select public.talk_mute(%L, %L, 30)', pg_temp.get('R'), pg_temp.u('d1')), '22023');
  perform pg_temp.expect_error(format('select public.talk_mute(%L, %L, 10)', pg_temp.get('R'), pg_temp.u('e1')), 'NOT_ROOM_MEMBER');
  v := public.talk_mute(pg_temp.get('R'), pg_temp.u('d1'), 10, '도배');
  perform pg_temp.ok(v = now() + interval '10 minutes', '5 10분');
  perform pg_temp.ok(public.talk_mute(pg_temp.get('R'), pg_temp.u('d1'), 1440) = now() + interval '1 day', '5 1일');
  perform pg_temp.ok(public.talk_mute(pg_temp.get('R'), pg_temp.u('d1'), 60) = now() + interval '1 hour', '5 1시간');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('R'), 'D 막힌 말'), 'MUTED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(public.talk_mute(pg_temp.get('R'), pg_temp.u('d1'), 0) is null, '5 0 = 풀기'); end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform public.send_chat(pg_temp.get('R'), 'D 풀린 말'); perform pg_temp.ok(true, '5 풀리면 다시 말함'); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) from public.chat_room_actions where room_id = pg_temp.get('R') and action = 'mute' and note in ('10m', '60m', '1440m')) = 3
                     and exists (select 1 from public.chat_room_actions where room_id = pg_temp.get('R') and action = 'unmute'), '5 말 막기 · 풀기 기록(옛 기록 표)');
end $$;

-- ===== 6. 내보내기(다시 들어올 수 있음) · 다시 못 들어오게(방장만) =====
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_kick(%L, %L, %L)', pg_temp.get('R'), pg_temp.u('d1'), 'spam'), 'KICK_REASON_REQUIRED');
  perform pg_temp.put('KICK_D', public.talk_kick(pg_temp.get('R'), pg_temp.u('d1'), 'other', '시험')::text);
  perform pg_temp.ok(not exists (select 1 from public.chat_members where room_id = pg_temp.get('R') and user_id = pg_temp.u('d1')), '6 부방장 내보내기');
  perform pg_temp.expect_error(format('select public.talk_ban(%L, %L, %L)', pg_temp.get('R'), pg_temp.u('d1'), 'other'), 'ROOM_LEADER_REQUIRED');
  perform pg_temp.expect_error(format('select public.talk_kick(%L, %L, %L)', pg_temp.get('R'), pg_temp.u('a1'), 'other'), 'ROOM_LEADER_REQUIRED');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.chat_room_bans where room_id = pg_temp.get('R') and user_id = pg_temp.u('d1')), '6 내보내기만은 막힘 줄 없음');
  perform pg_temp.ok(exists (select 1 from public.meet_notifications where user_id = pg_temp.u('d1') and kind = 'room_kicked'), '6 내보내짐 알림');
end $$;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); perform pg_temp.ok((select role from public.chat_members where room_id = pg_temp.get('R') and user_id = pg_temp.u('d1')) = 'member', '6 내보내진 사람은 다시 들어옴'); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_ban(%L, %L, %L)', pg_temp.get('R'), pg_temp.u('a1'), 'other'), 'NOT_ROOM_MEMBER');
  perform public.talk_ban(pg_temp.get('R'), pg_temp.u('e1'), 'ad');   -- 멤버 아닌 사람도 미리 막음
end $$;
reset role;
select pg_temp.login(pg_temp.u('e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('R')), 'ROOM_BANNED');
  perform pg_temp.expect_error(format('select public.talk_request_join(%L, true)', pg_temp.get('R')), 'ROOM_BANNED');
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform public.lift_room_ban(pg_temp.get('R'), pg_temp.u('e1')); perform pg_temp.ok(true, '6 풀기 = 옛 lift_room_ban'); end $$;
reset role;

-- ===== 7. 들어오는 방식: 누구나 · 승인 · 초대 링크 =====
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_join_mode(%L, %L)', pg_temp.get('R'), 'approval'), 'ROOM_LEADER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_set_join_mode(%L, %L)', pg_temp.get('R'), 'secret'), '22023');
  perform pg_temp.ok((public.talk_set_join_mode(pg_temp.get('R'), 'approval')->>'join_mode') = 'approval', '7 방장: 승인 방으로');
end $$;
reset role;
select pg_temp.login(pg_temp.u('e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('R')), 'ROOM_JOIN_APPROVAL');
  perform pg_temp.expect_error(format('select public.talk_request_join(%L, false)', pg_temp.get('R')), 'RULES_REQUIRED');
  perform pg_temp.ok(public.talk_request_join(pg_temp.get('R'), true)->>'state' = 'pending', '7 승인 방: 요청');
  perform pg_temp.ok(public.talk_request_join(pg_temp.get('R'), true)->>'state' = 'pending', '7 두 번 요청해도 하나');
  perform pg_temp.ok(not exists (select 1 from public.chat_members where room_id = pg_temp.get('R') and user_id = pg_temp.u('e1')), '7 아직 멤버 아님');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.talk_list_join_requests(%L)', pg_temp.get('R')), 'ROOM_MANAGER_REQUIRED');
  perform pg_temp.expect_error(format('select public.talk_decide_join(%L, %L, true)', pg_temp.get('R'), pg_temp.u('e1')), 'ROOM_MANAGER_REQUIRED');
  perform pg_temp.ok(public.talk_room_info(pg_temp.get('R'))->'pending_joins' = 'null'::jsonb, '7 멤버는 요청 수 못 봄');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.talk_room_info(pg_temp.get('R'))->>'pending_joins')::integer = 1
                     and (select nickname from public.talk_list_join_requests(pg_temp.get('R'))) = '시험러너O', '7 부방장: 요청 1 · 이름');
  perform pg_temp.ok(public.talk_decide_join(pg_temp.get('R'), pg_temp.u('e1'), true)->>'state' = 'joined', '7 부방장 가입 받기');
  perform pg_temp.expect_error(format('select public.talk_decide_join(%L, %L, true)', pg_temp.get('R'), pg_temp.u('e1')), 'JOIN_REQUEST_NONE');
end $$;
reset role;
select pg_temp.login(pg_temp.u('12')::text); set local role authenticated;
do $$ begin perform public.talk_request_join(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(public.talk_decide_join(pg_temp.get('R'), pg_temp.u('12'), false)->>'state' = 'rejected', '7 거절'); end $$;
reset role;
select pg_temp.login(pg_temp.u('12')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_request_join(%L, true)', pg_temp.get('R')), 'JOIN_REJECTED'); end $$;
reset role;
-- 초대 링크
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.talk_set_join_mode(pg_temp.get('R'), 'invite');
  perform pg_temp.put('CODE', j->>'invite_code');
  perform pg_temp.ok(j->>'invite_code' ~ '^[a-z0-9]{12}$' and public.talk_room_info(pg_temp.get('R'))->>'invite_code' = j->>'invite_code', '7 초대 코드 12자 · 방장은 봄');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(public.talk_room_info(pg_temp.get('R'))->'invite_code' = 'null'::jsonb, '7 부방장은 초대 코드 못 봄'); end $$;
reset role;
select pg_temp.login(pg_temp.u('11')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_request_join(%L, true)', pg_temp.get('R')), 'ROOM_INVITE_ONLY');
  perform pg_temp.expect_error(format('select public.talk_request_join(%L, true, %L)', pg_temp.get('R'), 'aaaaaaaaaaaa'), 'INVITE_CODE_WRONG');
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('R')), 'ROOM_INVITE_ONLY');
  perform pg_temp.ok(public.talk_request_join(pg_temp.get('R'), true, pg_temp.get('CODE'))->>'state' = 'joined', '7 맞는 코드면 들어감');
  perform pg_temp.ok(public.talk_request_join(pg_temp.get('R'), true, pg_temp.get('CODE'))->>'state' = 'already', '7 이미 멤버');
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_set_join_mode(pg_temp.get('R'), 'invite')->>'invite_code' <> pg_temp.get('CODE'), '7 다시 부르면 새 코드');
  perform pg_temp.ok(public.talk_set_join_mode(pg_temp.get('R'), 'open')->'invite_code' = 'null'::jsonb, '7 누구나로');
  perform pg_temp.ok(public.talk_room_info(pg_temp.get('R'))->'invite_code' = 'null'::jsonb, '7 누구나로 바꾸면 코드 없어짐');
end $$;
reset role;
select pg_temp.login(pg_temp.u('f9')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error('select public.talk_set_join_mode(''daily'', ''approval'')', 'CREW_ROOM_ONLY'); end $$;
reset role;

-- ===== 8. 부방장 3명 · 100명 넘는 방 5명 =====
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.talk_set_co_leader(pg_temp.get('R'), pg_temp.u('c1'), true);
  perform pg_temp.ok(jsonb_array_length(j->'co_leaders') = 2 and (j->>'limit')::integer = 3, '8 부방장 2 · 한도 3');
  perform public.talk_set_co_leader(pg_temp.get('R'), pg_temp.u('d1'), true);
  perform pg_temp.expect_error(format('select public.talk_set_co_leader(%L, %L, true)', pg_temp.get('R'), pg_temp.u('e1')), 'CO_LEADER_LIMIT');
end $$;
reset role;
update public.chat_rooms set member_count = 101 where id = pg_temp.get('R');
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.talk_set_co_leader(pg_temp.get('R'), pg_temp.u('e1'), true);
  perform pg_temp.ok(jsonb_array_length(j->'co_leaders') = 4 and (j->>'limit')::integer = 5, '8 101명 방: 한도 5');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_co_leader(%L, %L, false)', pg_temp.get('R'), pg_temp.u('c1')), 'ROOM_LEADER_REQUIRED'); end $$;
reset role;
select runningbom_private.recount_room(pg_temp.get('R'));
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform public.talk_set_co_leader(pg_temp.get('R'), x, false) from unnest(array[pg_temp.u('c1'), pg_temp.u('d1'), pg_temp.u('e1')]) x;
  perform pg_temp.ok((select count(*) from public.chat_members where room_id = pg_temp.get('R') and role = 'co_leader') = 1
                     and (public.talk_room_info(pg_temp.get('R'))->>'co_leader_limit')::integer = 3, '8 내리기 · 사람 수 돌아오면 한도 3');
  perform pg_temp.expect_error(format('select public.talk_set_co_leader(%L, %L, true)', pg_temp.get('R'), pg_temp.u('a1')), 'NOT_ROOM_MEMBER');
end $$;
reset role;

-- ===== 9. 공지 3개까지 =====
select pg_temp.age_messages();
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare i integer; begin
  for i in 1..4 loop perform pg_temp.put('N' || i, public.send_chat(pg_temp.get('R'), '공지 후보 ' || i)->>'id'); end loop;
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_pin_notice(%L, %L)', pg_temp.get('R'), pg_temp.get('N1')), 'ROOM_MANAGER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ declare v uuid[]; begin
  perform public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N1')::uuid);
  perform public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N2')::uuid);
  v := public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N3')::uuid);
  perform pg_temp.ok(v = array[pg_temp.get('N3'), pg_temp.get('N2'), pg_temp.get('N1')]::uuid[]
                     and (select pinned_message_id from public.chat_rooms where id = pg_temp.get('R')) = pg_temp.get('N3')::uuid,
                     '9 공지 3개 · 새 것이 앞 · 옛 칸 = 맨 앞');
  perform pg_temp.expect_error(format('select public.talk_pin_notice(%L, %L)', pg_temp.get('R'), pg_temp.get('N4')), 'NOTICE_LIMIT');
  perform pg_temp.ok(public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N3')::uuid) = v, '9 이미 공지면 그대로');
  v := public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N2')::uuid, false);
  perform pg_temp.ok(v = array[pg_temp.get('N3'), pg_temp.get('N1')]::uuid[], '9 공지 내리기');
  perform pg_temp.expect_error(format('select public.talk_pin_notice(%L, %L)', pg_temp.get('R'), pg_temp.get('MC')), 'MESSAGE_NOT_FOUND');
  v := public.talk_pin_notice(pg_temp.get('R'), pg_temp.get('N4')::uuid);
  perform pg_temp.ok(cardinality(v) = 3, '9 다시 3개');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.talk_room_info(pg_temp.get('R'));
  perform pg_temp.ok(jsonb_array_length(j->'notices') = 3 and j->'notices'->0->>'id' = pg_temp.get('N4') and j->>'my_role' = 'member',
                     '9 멤버: 공지 3개(새 것이 앞)');
end $$;
reset role;
select pg_temp.login(pg_temp.u('71')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.talk_room_info(pg_temp.get('R'));
  perform pg_temp.ok(jsonb_array_length(j->'notices') = 0 and j->'my_role' = 'null'::jsonb and j->>'join_mode' = 'open', '9 다른 회원: 공지 안 보임 · 방 찾기 칸만');
end $$;
reset role;

-- ===== 10. 천천히 모드 =====
select pg_temp.age_messages();
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_slow_mode(%L, 30)', pg_temp.get('R')), 'ROOM_LEADER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_set_slow_mode(%L, 7)', pg_temp.get('R')), '22023');
  perform pg_temp.ok(public.talk_set_slow_mode(pg_temp.get('R'), 30) = 30, '10 천천히 30초');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform public.send_chat(pg_temp.get('R'), '천천히 하나');
  perform pg_temp.expect_error(format('select public.send_chat(%L, %L)', pg_temp.get('R'), '천천히 둘'), 'SLOW_MODE');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform public.send_chat(pg_temp.get('R'), '부방장 하나'); perform public.send_chat(pg_temp.get('R'), '부방장 둘');
  perform pg_temp.ok(true, '10 부방장은 안 막힘');
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform public.talk_set_slow_mode(pg_temp.get('R'), 0); end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform public.send_chat(pg_temp.get('R'), '천천히 셋'); perform pg_temp.ok(true, '10 0 = 끔'); end $$;
reset role;

-- ===== 11. 방 딱지 · 방 찾기 =====
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_set_room_tags(pg_temp.get('R'), array['slow', 'beginner']) = array['beginner', 'slow'], '11 딱지는 정한 순서로');
  perform pg_temp.expect_error(format('select public.talk_set_room_tags(%L, array[%L])', pg_temp.get('R'), 'kids'), 'TALK_TAG_UNKNOWN');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_room_tags(%L, array[%L])', pg_temp.get('R'), 'dawn'), 'ROOM_LEADER_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.u('71')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.talk_find_rooms(array['beginner']) where room_id = pg_temp.get('R'))
                     and exists (select 1 from public.talk_find_rooms(array['beginner', 'slow']) where room_id = pg_temp.get('R'))
                     and not exists (select 1 from public.talk_find_rooms(array['women']) where room_id = pg_temp.get('R')), '11 칩으로 거름(전부 가진 방만)');
  perform pg_temp.expect_error('select * from public.talk_find_rooms(array[''x''])', 'TALK_TAG_UNKNOWN');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin perform pg_temp.expect_error('select * from public.talk_find_rooms()', '42501'); end $$;
reset role;

-- ===== 12. 방마다 알림 =====
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_set_room_notify(pg_temp.get('R'), 'mention') = 'mention', '12 내 이름만');
  perform pg_temp.ok((select notify_mode from public.talk_unread_counts(array[pg_temp.get('R')])) = 'mention', '12 내 이름만 → 숫자 함수에도');
  perform pg_temp.expect_error(format('select public.talk_set_room_notify(%L, %L)', pg_temp.get('R'), 'loud'), '22023');
end $$;
reset role;
select pg_temp.login(pg_temp.u('71')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_room_notify(%L, %L)', pg_temp.get('R'), 'off'), 'NOT_ROOM_MEMBER'); end $$;
reset role;

-- ===== 13. 정모 리더(그 정모만) · 출석 표시 · 정모 공지 · 정모 참가자 줄 깃발 =====
alter table public.meetups disable trigger meetups_validate;
do $$ declare v uuid; begin
  insert into public.meetups(host_id, room_id, meet_place_id, region_code, title, starts_at, capacity, status)
  values (pg_temp.u('a1'), pg_temp.get('R'), '00000000-0000-4000-8000-00000000bb01', '서울 마포구', '톡 시험 정모', now() + interval '3 days', 10, 'recruiting')
  returning id into v;
  perform pg_temp.put('MT', v::text);
  insert into public.meetup_members(meetup_id, user_id, is_host, status) values (v, pg_temp.u('a1'), true, 'going'), (v, pg_temp.u('b1'), false, 'going'),
    (v, pg_temp.u('c1'), false, 'going'), (v, pg_temp.u('d1'), false, 'going');
end $$;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.talk_set_meetup_leader(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('c1')), 'NOT_HOST'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_set_meetup_leader(pg_temp.get('MT')::uuid, pg_temp.u('c1'), true) = array[pg_temp.u('c1')], '13 크루방 부방장이 정모 리더 세움');
  perform pg_temp.expect_error(format('select public.talk_set_meetup_leader(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('71')), 'NOT_MEETUP_MEMBER');
  perform public.talk_set_meetup_leader(pg_temp.get('MT')::uuid, pg_temp.u('b1'), true);
  perform pg_temp.expect_error(format('select public.talk_set_meetup_leader(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('d1')), 'MEETUP_LEADER_LIMIT');
  perform pg_temp.ok(cardinality(public.talk_set_meetup_leader(pg_temp.get('MT')::uuid, pg_temp.u('a1'), true)) = 2, '13 연 사람은 늘 깃발(줄에 안 셈)');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select badge = 'gold' and flag from public.talk_badges(null, pg_temp.get('MT')::uuid) where user_id = pg_temp.u('a1'))
                     and (select badge = 'silver' and flag from public.talk_badges(null, pg_temp.get('MT')::uuid) where user_id = pg_temp.u('b1'))
                     and (select badge is null and flag from public.talk_badges(null, pg_temp.get('MT')::uuid) where user_id = pg_temp.u('c1'))
                     and (select badge is null and not flag from public.talk_badges(null, pg_temp.get('MT')::uuid) where user_id = pg_temp.u('d1')),
                     '13 정모 참가자 줄: 금 · 은 왕관(크루방 역할) + 깃발(연 사람 · 리더)');
  perform pg_temp.ok(not (public.talk_meetup_board(pg_temp.get('MT')::uuid)->>'can_manage')::boolean
                     and jsonb_array_length(public.talk_meetup_board(pg_temp.get('MT')::uuid)->'leaders') = 2, '13 참가자: 판 보기만');
  perform pg_temp.expect_error(format('select public.talk_meetup_checkin(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('c1')), 'NOT_HOST');
  perform pg_temp.expect_error(format('select public.talk_set_meetup_notice(%L, %L)', pg_temp.get('MT'), '공지'), 'NOT_HOST');
end $$;
reset role;
select pg_temp.login(pg_temp.u('71')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.talk_badges(null, %L)', pg_temp.get('MT')), 'NOT_MEETUP_MEMBER');
  perform pg_temp.expect_error(format('select public.talk_meetup_board(%L)', pg_temp.get('MT')), 'NOT_MEETUP_MEMBER');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ declare v text; begin
  perform pg_temp.ok((public.talk_meetup_board(pg_temp.get('MT')::uuid)->>'can_manage')::boolean, '13 정모 리더: 다룰 수 있음');
  perform pg_temp.expect_error(format('select public.talk_meetup_checkin(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('d1')), 'ATTENDANCE_TOO_EARLY');
  v := public.talk_set_meetup_notice(pg_temp.get('MT')::uuid, '입구 앞 7시 · 010-1234-5678');
  perform pg_temp.ok(position('010-1234-5678' in v) = 0 and (public.talk_meetup_board(pg_temp.get('MT')::uuid)->>'notice') = v, '13 정모 공지 · 연락처 가림');
  perform pg_temp.expect_error(format('select public.talk_set_meetup_notice(%L, %L)', pg_temp.get('MT'), repeat('가', 201)), '22023');
  perform pg_temp.ok(public.talk_set_meetup_notice(pg_temp.get('MT')::uuid, repeat('가', 200)) = repeat('가', 200), '13 200자 경계 됨');
  perform pg_temp.ok(public.talk_set_meetup_notice(pg_temp.get('MT')::uuid, '  ') is null, '13 빈 값');
  perform pg_temp.ok(public.talk_meetup_board(pg_temp.get('MT')::uuid)->'notice' = 'null'::jsonb, '13 빈 값 = 지움');
end $$;
reset role;
update public.meetups set starts_at = now() + interval '30 minutes' where id = pg_temp.get('MT')::uuid;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_meetup_checkin(pg_temp.get('MT')::uuid, pg_temp.u('d1'), true) = array[pg_temp.u('d1')], '13 정모 리더 출석 표시');
  perform pg_temp.expect_error(format('select public.talk_meetup_checkin(%L, %L, true)', pg_temp.get('MT'), pg_temp.u('71')), 'NOT_MEETUP_MEMBER');
  perform pg_temp.ok(cardinality(public.talk_meetup_checkin(pg_temp.get('MT')::uuid, pg_temp.u('d1'), false)) = 0, '13 출석 표시 지움');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select attendance_checked_at is null and status = 'recruiting' from public.meetups where id = pg_temp.get('MT')::uuid)
                     and (select count(*) from public.temp_ledger where ref_id = pg_temp.get('MT')) = 0, '13 출석 표시는 온도 · 정모 상태를 안 바꿈');
end $$;
alter table public.meetups enable trigger meetups_validate;

-- ===== 14. "다시 봐 주세요" → 운영(방장 안 거침) =====
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('BAN_G', public.talk_ban(pg_temp.get('R'), pg_temp.u('11'), 'rule_violation', '시험')::text); end $$;
reset role;
select pg_temp.login(pg_temp.u('11')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('R')), 'ROOM_BANNED');
  perform pg_temp.expect_error(format('select public.talk_ask_review(%L, %L)', pg_temp.get('BAN_G'), 'x'), '22023');
  perform pg_temp.put('RV_G', public.talk_ask_review(pg_temp.get('BAN_G')::uuid, '규칙을 어기지 않았어요')::text);
  perform pg_temp.expect_error(format('select public.talk_ask_review(%L, %L)', pg_temp.get('BAN_G'), '한 번 더요'), 'REVIEW_ALREADY_OPEN');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.talk_ask_review(%L, %L)', pg_temp.get('BAN_G'), '남의 일'), 'REVIEW_NOT_ALLOWED');
  perform pg_temp.put('RV_C', public.talk_ask_review(pg_temp.get('HIDE_C')::uuid, '광고 아니었어요')::text);
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform public.talk_ask_review(pg_temp.get('KICK_D')::uuid, '내보내진 까닭이 궁금해요'); perform pg_temp.ok(true, '14 내보내짐(옛 기록 표)도 요청'); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) from runningbom_private.review_queue where target_type = 'TALK_REVIEW' and priority = 4) = 3, '14 운영 신고함으로 바로(우선 4)');
end $$;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error('select * from public.admin_talk_reviews()', 'ADMIN_REQUIRED');
  perform pg_temp.expect_error(format('select public.admin_decide_talk_review(%L, true)', pg_temp.get('RV_G')), 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login(pg_temp.u('f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) from public.admin_talk_reviews()) = 3
                     and (select original from public.admin_talk_reviews() where id = pg_temp.get('RV_C')::uuid) = 'C 의 원래 글', '14 운영: 요청 3 · 가린 원문 봄');
  perform public.admin_decide_talk_review(pg_temp.get('RV_G')::uuid, true, '막힘 풂');
  perform public.admin_decide_talk_review(pg_temp.get('RV_C')::uuid, true);
  perform pg_temp.expect_error(format('select public.admin_decide_talk_review(%L, false)', pg_temp.get('RV_G')), 'REVIEW_NOT_ALLOWED');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select body = 'C 의 원래 글' and hidden_at is null from public.chat_messages where id = pg_temp.get('MC')::uuid)
                     and not exists (select 1 from runningbom_private.talk_hidden_originals where message_id = pg_temp.get('MC')::uuid), '14 받으면 가린 글 되살림');
  perform pg_temp.ok(exists (select 1 from runningbom_private.report_decisions where target_type = 'TALK_REVIEW' and target_id = pg_temp.get('RV_G')::uuid)
                     and exists (select 1 from public.meet_notifications where user_id = pg_temp.u('11') and kind = 'appeal_result'), '14 결정 기록 · 알림');
end $$;
select pg_temp.login(pg_temp.u('11')::text); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); perform pg_temp.ok(true, '14 받으면 막힘 풀려 다시 들어옴'); end $$;
reset role;

-- ===== 15. 방장 30일 =====
do $$ declare j jsonb; begin
  perform pg_temp.ok(runningbom_private.talk_leader_sweep()->>'skipped' = 'flag_off', '15 꺼짐: talk_leader_sweep 아무것도 안 함');
  -- R2: 방장 D 40일 · 부방장 H(55일 전 들어옴, 오래 안 옴) · C(50일 전, 어제 옴) → 옛 규칙 = C(최근 활동), 새 규칙 = H(가장 오래됨)
  -- R3: 방장 D 40일 · 부방장 없음 · 멤버 H(55일) · C(50일) · G(45일)
  insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values ('qa-talk-two', '시험 둘', 'crew', 'open', pg_temp.u('d1'), 'crew'),
    ('qa-talk-three', '시험 셋', 'crew', 'open', pg_temp.u('d1'), 'crew');
  insert into public.chat_members(room_id, user_id, role, joined_at, last_active_at) values
    ('qa-talk-two', pg_temp.u('d1'), 'leader', now() - interval '60 days', now() - interval '40 days'),
    ('qa-talk-two', pg_temp.u('12'), 'co_leader', now() - interval '55 days', now() - interval '20 days'),
    ('qa-talk-two', pg_temp.u('c1'), 'co_leader', now() - interval '50 days', now() - interval '1 day'),
    ('qa-talk-three', pg_temp.u('d1'), 'leader', now() - interval '60 days', now() - interval '40 days'),
    ('qa-talk-three', pg_temp.u('12'), 'member', now() - interval '55 days', now() - interval '1 day'),
    ('qa-talk-three', pg_temp.u('c1'), 'member', now() - interval '50 days', now() - interval '1 day'),
    ('qa-talk-three', pg_temp.u('11'), 'member', now() - interval '45 days', now() - interval '1 day');
  perform runningbom_private.recount_room('qa-talk-two'); perform runningbom_private.recount_room('qa-talk-three');
  perform pg_temp.ok(runningbom_private.pick_successor('qa-talk-two', pg_temp.u('d1')) = pg_temp.u('c1'), '15 꺼짐: 옛 규칙(최근 활동 부방장 C)');
end $$;
update public.feature_flags set enabled = true where key = 'talk.leader_succession';
select pg_temp.login('');
do $$ declare j jsonb; begin
  perform pg_temp.ok(runningbom_private.pick_successor('qa-talk-two', pg_temp.u('d1')) = pg_temp.u('12'), '15 켜짐: 가장 오래된 부방장 H');
  perform pg_temp.ok(runningbom_private.pick_successor('qa-talk-three', pg_temp.u('d1')) is null, '15 켜짐 · 서버 작업: 부방장 없으면 자동으로 안 넘김');
  j := runningbom_private.meet_sweep();
  perform pg_temp.ok(runningbom_private.room_role('qa-talk-two', pg_temp.u('12')) = 'leader' and runningbom_private.room_role('qa-talk-two', pg_temp.u('d1')) = 'member',
                     '15 5분 일(meet_sweep): 가장 오래된 부방장에게');
  perform pg_temp.ok(runningbom_private.room_role('qa-talk-three', pg_temp.u('d1')) = 'leader', '15 부방장 없는 방은 그대로');
  j := runningbom_private.talk_leader_sweep();
  perform pg_temp.ok((j->>'asked')::integer = 1, '15 물음 1');
  perform pg_temp.ok(exists (select 1 from runningbom_private.talk_leader_offers
                      where room_id = 'qa-talk-three' and user_id = pg_temp.u('12') and status = 'open'), '15 가장 오래된 멤버 H 에게 물음');
  perform pg_temp.ok((runningbom_private.talk_leader_sweep()->>'asked')::integer = 0, '15 물음은 한 방에 하나');
end $$;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error('select public.talk_answer_leader_offer(''qa-talk-three'', true)', 'LEADER_OFFER_NONE'); end $$;
reset role;
select pg_temp.login(pg_temp.u('12')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_room_info('qa-talk-three')->'leader_offer' <> 'null'::jsonb, '15 창 머리에 물음');
  perform pg_temp.ok(public.talk_answer_leader_offer('qa-talk-three', false)->>'state' = 'declined', '15 H 거절');
end $$;
reset role;
select pg_temp.login('');
do $$ begin
  perform pg_temp.ok((runningbom_private.talk_leader_sweep()->>'asked')::integer = 1, '15 다시 물음 1');
  perform pg_temp.ok(exists (select 1 from runningbom_private.talk_leader_offers
                      where room_id = 'qa-talk-three' and user_id = pg_temp.u('c1') and status = 'open'), '15 거절하면 다음 오래된 멤버 C');
end $$;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.talk_answer_leader_offer('qa-talk-three', true)->>'state' = 'leader', '15 C 받음');
  perform pg_temp.ok((select badge from public.talk_badges('qa-talk-three') where user_id = pg_temp.u('c1')) = 'gold', '15 왕관도 바로 C');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select owner_id from public.chat_rooms where id = 'qa-talk-three') = pg_temp.u('c1')
                     and exists (select 1 from public.chat_room_actions where room_id = 'qa-talk-three' and action = 'auto_transfer' and reason = 'leader_offer_accepted'),
                     '15 방 주인 · 옛 기록(auto_transfer)');
end $$;
-- 사람이 부를 때(방장 나가기): 켜짐이면 부방장 없으면 가장 오래된 멤버
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform public.leave_room('qa-talk-three');
end $$;
reset role;
do $$ begin perform pg_temp.ok(runningbom_private.room_role('qa-talk-three', pg_temp.u('d1')) = 'leader', '15 켜짐 · 방장 나가기: 가장 오래된 멤버 D'); end $$;
update public.feature_flags set enabled = false where key = 'talk.leader_succession';

-- ===== 16. 방 만들기: 가입 3일 뒤 · 방장인 크루방 5개(스위치) =====
do $$ declare i integer; begin
  insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values ('qa-talk-newbie', '새 회원 방', 'crew', 'open', pg_temp.u('71'), 'crew');
  perform pg_temp.ok(true, '16 꺼짐: 가입 1일도 방 만듦(옛 동작)');
  for i in 1..4 loop
    insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values ('qa-talk-many-' || chr(96 + i), '많은 방', 'crew', 'open', pg_temp.u('a1'), 'crew');
    insert into public.chat_members(room_id, user_id, role) values ('qa-talk-many-' || chr(96 + i), pg_temp.u('a1'), 'leader');
  end loop;
end $$;
update public.feature_flags set enabled = true where key = 'talk.create_rules';
do $$ begin
  perform pg_temp.expect_error(format('insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values (%L, %L, %L, %L, %L, %L)',
    'qa-talk-newbie-b', '새 방', 'crew', 'open', pg_temp.u('71'), 'crew'), 'ROOM_CREATE_TOO_NEW');
  perform pg_temp.expect_error(format('insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values (%L, %L, %L, %L, %L, %L)',
    'qa-talk-many-e', '여섯째', 'crew', 'open', pg_temp.u('a1'), 'crew'), 'ROOM_LEADER_LIMIT');
  insert into public.chat_rooms(id, title, kind, status, owner_id, room_type, meetup_id) values ('qa-talk-meetup', '정모 방', 'crew', 'open', pg_temp.u('a1'), 'meetup', pg_temp.get('MT')::uuid);
  perform pg_temp.ok(true, '16 정모 방은 조건 밖');
  update public.chat_rooms set status = 'closed' where id = 'qa-talk-many-a';
  insert into public.chat_rooms(id, title, kind, status, owner_id, room_type) values ('qa-talk-many-e', '닫힌 방은 안 셈', 'crew', 'open', pg_temp.u('a1'), 'crew');
  perform pg_temp.ok(true, '16 닫힌 방은 안 셈 → 5개째 됨');
end $$;
update public.chat_rooms set status = 'closed' where id = 'qa-talk-newbie';   -- 옛 한도(운영 크루방 1)에 먼저 걸리지 않게
select pg_temp.login(pg_temp.u('71')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error('select public.create_crew_room(''새 회원 크루'', '''', '''', null, true)', 'ROOM_CREATE_TOO_NEW'); end $$;
reset role;
update public.feature_flags set enabled = false where key = 'talk.create_rules';

-- ===== 17. 권한 =====
do $$ declare f record; n integer := 0; begin
  for f in select p.oid::regprocedure::text as sig from pg_proc p where p.pronamespace = 'public'::regnamespace
           and (p.proname like 'talk\_%' or p.proname in ('admin_talk_reviews', 'admin_decide_talk_review')) loop
    perform pg_temp.ok(not has_function_privilege('anon', f.sig, 'execute') and has_function_privilege('authenticated', f.sig, 'execute'), '17 회원만 ' || f.sig);
    n := n + 1;
  end loop;
  perform pg_temp.ok(n = 26, '17 회원 함수 26개(읽기 7 · 쓰기 17 · 운영 2)');
  for f in select p.oid::regprocedure::text as sig from pg_proc p where p.pronamespace = 'runningbom_private'::regnamespace
           and (p.proname like 'talk\_%' or p.proname = 'pick_successor') loop
    perform pg_temp.ok(not has_function_privilege('authenticated', f.sig, 'execute') and not has_function_privilege('anon', f.sig, 'execute'), '17 밖에서 못 부름 ' || f.sig);
  end loop;
  for f in select c.oid::regclass::text as t from pg_class c where c.relnamespace = 'runningbom_private'::regnamespace and c.relkind = 'r' and c.relname like 'talk\_%' loop
    perform pg_temp.ok(not has_table_privilege('authenticated', f.t, 'select') and not has_table_privilege('anon', f.t, 'select'), '17 새 표 API 로 못 읽음 ' || f.t);
  end loop;
  perform pg_temp.ok(not has_table_privilege('authenticated', 'public.chat_rooms', 'update') and not has_column_privilege('authenticated', 'public.chat_messages', 'hidden_at', 'insert'),
                     '17 방 · 가림 칸 직접 쓰기 없음');
end $$;

do $$ begin raise notice 'ALL PASS — v2s talk'; end $$;
rollback;
