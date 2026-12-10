-- =====================================================================================
-- v24_meet_admin 시험 — 스테이징에서만. 한 덩어리로 실행. 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 앞에 적용돼 있어야 하는 것: source-v57 사슬 → v24_web_signup → v24_meet_safety → v24_meet_admin.
-- meet_safety.test.sql 과 같은 거래 안에서 이어 돌려도 되게(deploy 01_dryrun): 도우미는 create or replace, 사람 id 는 …01xx(겹치지 않음).
-- 사람: L …01a1 방장 · M1 …01b1 · M2 …01c1(부방장) · M3 …01d1(내보냄) · X …01f9 관리자 · Z …01e1(다른 방 사람)
-- =====================================================================================
begin;

create temp table if not exists ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create or replace function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create or replace function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
create or replace function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
create or replace function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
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
create or replace function pg_temp.kst_at(p_days integer, p_time time) returns timestamptz language sql as $$
  select ((((now() at time zone 'Asia/Seoul')::date + p_days) + p_time) at time zone 'Asia/Seoul') $$;
create or replace function pg_temp.age_messages() returns void language sql as $$
  update public.chat_messages set created_at = created_at - interval '10 minutes' where created_at > now() - interval '1 day' $$;

-- 준비 --------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000001a1'::uuid, '관리시험방장'),
      ('00000000-0000-4000-8000-0000000001b1'::uuid, '관리시험멤버1'),
      ('00000000-0000-4000-8000-0000000001c1'::uuid, '관리시험멤버2'),
      ('00000000-0000-4000-8000-0000000001d1'::uuid, '관리시험멤버3'),
      ('00000000-0000-4000-8000-0000000001e1'::uuid, '관리시험남'),
      ('00000000-0000-4000-8000-0000000001f9'::uuid, '관리시험운영')) t(id, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'meet-admin-qa-' || right(r.id::text, 3) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '40 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_adm_' || right(r.id::text, 3));
    insert into public.profiles(user_id, nickname) values (r.id, r.nick);
    insert into public.profile_private(user_id, birth_year) values (r.id, 1988)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values ('00000000-0000-4000-8000-0000000001f9', 'moderator');
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-0000000001aa', 'admin', 'qa-admin-park', '관리 시험 공원', 'park', 37.56, 126.90, '서울 마포구', 'admin');
  perform pg_temp.ok((select count(*) from pg_constraint where conname = 'meet_notifications_kind_check') = 1, '0 알림 종류 제약 하나');
end $$;

-- ===== 1. 새 멤버 알림 · 내 알림 목록 · 모두 읽음 =====
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ begin
  perform pg_temp.put('R', public.create_crew_room('관리 시험 크루', '토요 새벽', '', '서울 마포구', true)->>'room_id');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001c1'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ declare n integer; begin
  perform pg_temp.ok((select count(*) from public.list_my_notifications(30, null) where kind = 'room_member_joined') = 2, '1 방장에게 새 멤버 알림 2개');
  perform pg_temp.ok((select payload->>'nickname' from public.list_my_notifications(30, null) where kind = 'room_member_joined' order by id limit 1) = '관리시험멤버1', '1 새 멤버 알림에 닉네임');
  perform pg_temp.ok((select (payload->>'members')::integer from public.list_my_notifications(30, null) where kind = 'room_member_joined' order by id desc limit 1) = 3, '1 새 멤버 알림에 지금 인원(3)');
  perform pg_temp.ok(exists (select 1 from public.list_my_notifications(30, null) where kind = 'room_opened'), '1 3명이면 크루방 열림 알림');
  perform pg_temp.ok(public.count_my_unread_notifications() >= 3, '1 안 읽은 알림 수');
  perform pg_temp.ok((select count(*) from public.list_my_notifications(1, null)) = 1, '1 목록 개수 제한');
  n := public.mark_all_meet_notifications_read();
  perform pg_temp.ok(n >= 3 and public.count_my_unread_notifications() = 0, '1 모두 읽음');
  perform public.set_room_co_leader(pg_temp.get('R'), '00000000-0000-4000-8000-0000000001c1', true);
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001e1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.list_my_notifications(100, null) where ref_id = pg_temp.get('R')), '1 남의 알림 안 보임');
  perform pg_temp.ok(public.mark_all_meet_notifications_read() = 0, '1 남의 알림 읽음 처리 못 함');
end $$;
reset role;

-- ===== 2. 톡방 정보 편집(방장만 · 가림 · 규칙 3줄 · 페이스 조 · 지역) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '멤버가 바꿈', '', '서울 마포구', null, '{}'), 'ROOM_LEADER_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001c1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '부방장이 바꿈', '', '서울 마포구', null, '{}'), 'ROOM_LEADER_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ declare j jsonb; r record; begin
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '관', '', '서울 마포구', null, '{}'), 'ROOM_TITLE_LENGTH');
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '관리 시험 크루', '', '서울 마포구', '6:3', '{}'), 'INVALID_PACE');
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '관리 시험 크루', '', '서울 마포구', null, '{가,나,다,라}'), 'ROOM_RULES_LIMIT');
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '관리 시험 크루', '', '서울 마포구', null, array[repeat('가', 41)]), 'ROOM_RULES_LIMIT');
  perform pg_temp.expect_error(format('select public.update_room_settings(%L, %L, %L, %L, %L, %L::text[])', pg_temp.get('R'), '관리 시험 크루', '', '없는 동네', null, '{}'), 'INVALID_REGION');
  j := public.update_room_settings(pg_temp.get('R'), '망원 새벽 크루', '토요일 새벽 · 문의 010-1234-5678', '서울 서대문구', '6:30',
                                   array['정모 10분 전 도착', '페이스 조 지키기', '사진은 동의 뒤']);
  select * into r from public.chat_rooms where id = pg_temp.get('R');
  perform pg_temp.ok((j->>'masked')::boolean and r.description not like '%1234-5678%', '2 소개 연락처 서버 가림');
  perform pg_temp.ok(r.pace_label = '6:30' and r.region_code = '서울 서대문구' and r.sido = '서울', '2 페이스 조 · 지역 저장');
  perform pg_temp.ok(r.rules = E'정모 10분 전 도착\n페이스 조 지키기\n사진은 동의 뒤', '2 규칙 3줄 저장');
  perform pg_temp.ok(j->'changed' ? '소개' and j->'changed' ? '규칙' and j->'changed' ? '지역', '2 바꾼 칸 돌려줌');
  perform pg_temp.ok(jsonb_array_length(public.update_room_settings(pg_temp.get('R'), r.title, r.description, r.region_code, r.pace_label,
                       string_to_array(r.rules, E'\n'))->'changed') = 0, '2 그대로면 기록 안 남김');
  perform pg_temp.ok((select count(*) from public.chat_room_actions where room_id = pg_temp.get('R') and action = 'edit_info') = 1, '2 편집 기록 1줄');
end $$;
reset role;

-- ===== 3. 내보낸 사람 목록 · 해제 =====
select pg_temp.login('00000000-0000-4000-8000-0000000001d1'); set local role authenticated;
do $$ begin perform public.join_room(pg_temp.get('R'), true); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ declare b record; begin
  perform pg_temp.put('KICK', public.kick_room_member(pg_temp.get('R'), '00000000-0000-4000-8000-0000000001d1', 'ad', '시험 메모')::text);
  select * into b from public.list_room_bans(pg_temp.get('R'));
  perform pg_temp.ok(b.nickname = '관리시험멤버3' and b.reason = 'ad' and b.banned_by_role = 'leader' and b.banned_by_nickname = '관리시험방장' and b.lifted_at is null, '3 내보낸 사람 · 사유 · 누가');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.list_room_bans(%L)', pg_temp.get('R')), 'ROOM_MANAGER_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001d1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.join_room(%L, true)', pg_temp.get('R')), 'ROOM_BANNED');
  perform pg_temp.ok((select (payload->>'action_id') from public.list_my_notifications(10, null) where kind = 'room_kicked' limit 1) = pg_temp.get('KICK'), '3 내보냄 알림에 행동 id(신고로 이어짐)');
  perform pg_temp.expect_error(format('select * from public.get_room_action_log(%L)', pg_temp.get('R')), 'NOT_ROOM_MEMBER');
end $$;
reset role;

-- ===== 4. 방장 활동 기록(멤버 모두 · 사유는 방장만 · 신고 가능 여부) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ declare k record; begin
  select * into k from public.get_room_action_log(pg_temp.get('R'), 50, null) where id = pg_temp.get('KICK')::uuid;
  perform pg_temp.ok(k.action = 'kick' and k.reason is null and k.actor_role = 'leader' and k.reportable and not k.reported, '4 멤버: 내보내기 줄(사유 없음 · 신고 가능)');
  perform pg_temp.ok((select detail from public.get_room_action_log(pg_temp.get('R'), 50, null) where action = 'edit_info') like '%규칙%', '4 편집 줄에 바꾼 칸');
  perform pg_temp.ok(not exists (select 1 from public.get_room_action_log(pg_temp.get('R'), 50, null) where action = 'create'), '4 만들기 줄은 안 보임');
  perform pg_temp.ok((select count(*) from public.get_room_action_log(pg_temp.get('R'), 1, null)) = 1, '4 개수 제한');
  perform public.report_room_action(pg_temp.get('KICK')::uuid, 'unfair_kick', '사유 없이 내보냄');
  select * into k from public.get_room_action_log(pg_temp.get('R'), 50, null) where id = pg_temp.get('KICK')::uuid;
  perform pg_temp.ok(k.reported and not k.reportable, '4 신고한 줄은 "신고함"');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ declare k record; begin
  select * into k from public.get_room_action_log(pg_temp.get('R'), 50, null) where id = pg_temp.get('KICK')::uuid;
  perform pg_temp.ok(k.reason = 'ad' and not k.reportable, '4 방장: 사유 보임 · 내 행동은 신고 불가');
  perform public.lift_room_ban(pg_temp.get('R'), '00000000-0000-4000-8000-0000000001d1');
  perform pg_temp.ok((select lifted_at is not null and lifted_by_nickname = '관리시험방장' from public.list_room_bans(pg_temp.get('R')) limit 1), '3 해제 → 목록에 해제함');
  perform pg_temp.ok(exists (select 1 from public.get_room_action_log(pg_temp.get('R'), 50, null) where action = 'unban'), '4 해제도 기록');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001d1'); set local role authenticated;
do $$ begin perform pg_temp.ok((public.join_room(pg_temp.get('R'), true)->>'room_id') = pg_temp.get('R'), '3 해제 뒤 다시 들어감'); end $$;
reset role;

-- ===== 5. 10분 알림 작업: 정모 24시간 전 · 3명 미만 예고 · 모집 닫힘 예고(한 번씩) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
do $$ begin
  perform pg_temp.put('MT', (public.create_meetup('00000000-0000-4000-8000-0000000001aa', pg_temp.kst_at(3, '07:00'), 8, '관리 시험 정모')->>'meetup_id'));
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform public.join_meetup(pg_temp.get('MT')::uuid);
  perform pg_temp.put('R2', public.create_crew_room('관리 시험 모집방', '', '', '서울 마포구', true)->>'room_id');
end $$;
reset role;
do $$ declare st timestamptz := (select starts_at from public.meetups where id = pg_temp.get('MT')::uuid);
  dl timestamptz := (select recruit_deadline from public.chat_rooms where id = pg_temp.get('R2')); j jsonb; begin
  j := runningbom_private.meet_notify_sweep(st - interval '20 hours');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'meetup_reminder' and ref_id = pg_temp.get('MT')) = 2, '5 정모 24시간 전 알림: 참석 2명');
  perform runningbom_private.meet_notify_sweep(st - interval '19 hours');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'meetup_reminder' and ref_id = pg_temp.get('MT')) = 2, '5 정모 알림 한 번만');
  perform runningbom_private.meet_notify_sweep(st - interval '5 hours');
  perform runningbom_private.meet_notify_sweep(st - interval '4 hours');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'meetup_at_risk' and ref_id = pg_temp.get('MT')
                      and user_id = '00000000-0000-4000-8000-0000000001a1') = 1, '5 3명 미만 정모: 연 사람에게 취소 예고 1번');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'meetup_at_risk' and ref_id = pg_temp.get('MT')) = 1, '5 취소 예고는 연 사람만');
  perform runningbom_private.meet_notify_sweep(dl - interval '30 hours');
  perform runningbom_private.meet_notify_sweep(dl - interval '29 hours');
  perform pg_temp.ok((select count(*) from public.meet_notifications where kind = 'room_recruit_expiring' and ref_id = pg_temp.get('R2')) = 1, '5 모집 크루방 닫힘 예고 1번');
  perform pg_temp.ok((runningbom_private.meet_notify_sweep(dl - interval '72 hours')->>'recruit_expiring')::integer = 0, '5 48시간보다 이르면 예고 없음');
end $$;

-- ===== 6. 운영: 장소 요청 목록 · 승인(종류·좌표 고침) · 거절(사유) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.put('PQ1', public.request_meet_place('관리 시험 둘레길 입구', 'park', 37.5663, 126.9104, '서울 마포구', '정문 앞')::text);
  perform pg_temp.put('PQ2', public.request_meet_place('관리 시험 광장', 'plaza', 37.5600, 126.9000, '서울 마포구', '')::text);
  perform pg_temp.expect_error('select * from public.admin_list_place_requests()', 'ADMIN_REQUIRED');
  perform pg_temp.expect_error(format('select public.admin_reject_place_request(%L, %L)', pg_temp.get('PQ2'), '셀프 거절'), 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001f9'); set local role authenticated;
do $$ declare q record; v uuid; p record; begin
  select * into q from public.admin_list_place_requests('PENDING', 50) where id = pg_temp.get('PQ1')::uuid;
  perform pg_temp.ok(q.nickname = '관리시험멤버1' and q.user_pending = 2 and q.category = 'park', '6 장소 요청 목록 · 보낸 사람 · 대기 수');
  perform pg_temp.expect_error(format('select public.admin_approve_place_request(%L, %L, %L, %s, %s)', pg_temp.get('PQ1'), '관리 시험 둘레길 입구', 'trail', 50, 126.91), 'INVALID_COORD');
  perform pg_temp.expect_error(format('select public.admin_approve_place_request(%L, %L, %L, %s, %s)', pg_temp.get('PQ1'), '관리 시험 둘레길 입구', 'house', 37.56, 126.91), 'PLACE_CATEGORY_NOT_ALLOWED');
  v := public.admin_approve_place_request(pg_temp.get('PQ1')::uuid, '관리 시험 둘레길', 'trail', 37.5671, 126.9112, '입구 쪽으로 옮김');
  select * into p from public.meet_places where id = v;
  perform pg_temp.ok(p.source = 'request' and p.category = 'trail' and p.lat = 37.5671 and p.lon = 126.9112 and p.name = '관리 시험 둘레길', '6 승인: 운영자가 고친 이름·종류·좌표로 정모 장소');
  perform pg_temp.ok((select status from public.meet_place_requests where id = pg_temp.get('PQ1')::uuid) = 'APPROVED', '6 승인 상태');
  perform pg_temp.expect_error(format('select public.admin_approve_place_request(%L, %L, %L, %s, %s)', pg_temp.get('PQ1'), '두 번', 'park', 37.56, 126.91), 'PLACE_REQUEST_NOT_FOUND');
  perform pg_temp.expect_error(format('select public.admin_reject_place_request(%L, %L)', pg_temp.get('PQ2'), ' '), 'REASON_REQUIRED');
  perform public.admin_reject_place_request(pg_temp.get('PQ2')::uuid, '공공장소 아님');
  perform pg_temp.ok((select decision_note from public.meet_place_requests where id = pg_temp.get('PQ2')::uuid) = '공공장소 아님', '6 거절 사유 저장');
  perform pg_temp.ok((select count(*) from public.admin_list_place_requests('PENDING', 50) where id in (pg_temp.get('PQ1')::uuid, pg_temp.get('PQ2')::uuid)) = 0, '6 결정한 요청은 대기 목록에서 빠짐');
  perform pg_temp.ok(exists (select 1 from public.admin_list_place_requests('REJECTED', 50) where id = pg_temp.get('PQ2')::uuid), '6 거절 목록');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select (payload->>'approved')::boolean from public.list_my_notifications(50, null) where kind = 'place_request_result' and ref_id = pg_temp.get('PQ1')), '6 승인 알림');
  perform pg_temp.ok((select payload->>'reason' from public.list_my_notifications(50, null) where kind = 'place_request_result' and ref_id = pg_temp.get('PQ2')) = '공공장소 아님', '6 거절 알림에 사유');
end $$;
reset role;

-- ===== 7. 신고함 · 결정(기각 = 가린 말 되살림 · 확정 = 온도 · 방장 권한 회수) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001c1'); set local role authenticated;
do $$ begin
  perform pg_temp.put('MSG', (public.send_chat(pg_temp.get('R'), '관리 시험 신고될 말')->>'id'));
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001a1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values ('00000000-0000-4000-8000-0000000001a1', (select v from ctx where k = 'MSG')::uuid, '욕설·비하');
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values ('00000000-0000-4000-8000-0000000001b1', (select v from ctx where k = 'MSG')::uuid, '욕설·비하');
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001d1'); set local role authenticated;
insert into public.chat_reports(reporter_id, message_id, reason) values ('00000000-0000-4000-8000-0000000001d1', (select v from ctx where k = 'MSG')::uuid, '욕설·비하');
reset role;
do $$ begin perform pg_temp.ok((select status from public.chat_messages where id = pg_temp.get('MSG')::uuid) = 'QUARANTINED', '7 3명 신고 → 가림(기존 트리거)'); end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform public.submit_report('PROFILE', '00000000-0000-4000-8000-0000000001e1', '연락처 요구', '시험 사람 신고');
  perform pg_temp.expect_error('select * from public.admin_report_queue()', 'ADMIN_REQUIRED');
  perform pg_temp.expect_error(format('select public.admin_decide_report(%L, %L, false)', 'CHAT', pg_temp.get('MSG')), 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001f9'); set local role authenticated;
do $$ declare q record; j jsonb; t0 numeric; begin
  select * into q from public.admin_report_queue(300) where target_type = 'CHAT' and target_id = pg_temp.get('MSG')::uuid;
  perform pg_temp.ok(q.report_count = 3 and q.target_nickname = '관리시험멤버2' and q.room_title = '망원 새벽 크루' and q.preview = '관리 시험 신고될 말', '7 신고함: 톡 · 신고 수 · 대상 · 방');
  select * into q from public.admin_report_queue(300) where target_type = 'ROOM_ACTION' and target_id = pg_temp.get('KICK')::uuid;
  perform pg_temp.ok(q.priority = 5 and q.target_nickname = '관리시험방장' and q.report_count = 1, '7 신고함: 방장 행동(우선 5)');
  perform pg_temp.ok(exists (select 1 from public.admin_report_queue(300) where target_type = 'PROFILE' and target_id = '00000000-0000-4000-8000-0000000001e1'), '7 신고함: 사람 신고');
  perform pg_temp.ok((select priority from public.admin_report_queue(300) limit 1) >= 5, '7 우선순위 높은 것부터');
  -- 기각: 가린 말 되살림, 목록에서 빠짐
  j := public.admin_decide_report('CHAT', pg_temp.get('MSG')::uuid, false, null, null, '문맥상 문제 없음');
  perform pg_temp.ok(exists (select 1 from public.chat_messages where id = pg_temp.get('MSG')::uuid and status = 'ACTIVE'), '7 기각 → 말 되살림(운영자에게도 다시 보임)');
  perform pg_temp.ok(not exists (select 1 from public.admin_report_queue(300) where target_type = 'CHAT' and target_id = pg_temp.get('MSG')::uuid), '7 기각한 것은 신고함에서 빠짐');
  -- 확정 + 방장 권한 회수
  perform pg_temp.expect_error(format('select public.admin_decide_report(%L, %L, true)', 'ROOM_ACTION', pg_temp.get('KICK')), 'SEVERITY_REQUIRED');
  j := public.admin_decide_report('ROOM_ACTION', pg_temp.get('KICK')::uuid, true, 'light', null, '부당한 내보내기 확인', true);
  perform pg_temp.ok((j->>'user_id')::uuid = '00000000-0000-4000-8000-0000000001a1' and (j->>'temp_delta')::numeric = -1.0, '7 확정: 방장 온도 −1.0');
  perform pg_temp.ok((select owner_id from public.chat_rooms where id = pg_temp.get('R')) = '00000000-0000-4000-8000-0000000001c1', '7 확정: 방장 권한 회수 → 부방장');
  perform pg_temp.ok((select status from public.chat_room_action_reports where action_id = pg_temp.get('KICK')::uuid) = 'ACTIONED', '7 방장 행동 신고 처리됨');
  perform pg_temp.ok(not exists (select 1 from public.admin_report_queue(300) where target_id = pg_temp.get('KICK')::uuid), '7 확정한 것은 신고함에서 빠짐');
  -- 사람 신고 확정 + 제재 1일
  j := public.admin_decide_report('PROFILE', '00000000-0000-4000-8000-0000000001e1', true, 'heavy', 1, '연락처 요구 확인');
  perform pg_temp.ok((j->>'sanction_id') is not null, '7 확정 + 제재');
end $$;
reset role;

do $$ begin perform pg_temp.ok((select status from public.reports where target_id = '00000000-0000-4000-8000-0000000001e1' limit 1) = 'ACTIONED', '7 사람 신고 줄 ACTIONED');
  perform pg_temp.ok(exists (select 1 from public.audit_logs where action in ('REPORT_ACTIONED', 'REPORT_DISMISSED') and target_id = pg_temp.get('MSG')), '7 결정 감사 기록'); end $$;

-- ===== 8. 제재 목록(이의 신청 포함) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001e1'); set local role authenticated;
do $$ declare s uuid; begin
  s := (select id from public.sanctions where user_id = '00000000-0000-4000-8000-0000000001e1' order by created_at desc limit 1);
  perform public.appeal_sanction(s, '시험 이의 신청 내용입니다 길게');
  perform pg_temp.expect_error('select * from public.admin_list_sanctions()', 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001f9'); set local role authenticated;
do $$ declare s record; begin
  select * into s from public.admin_list_sanctions(true, 100) where user_id = '00000000-0000-4000-8000-0000000001e1';
  perform pg_temp.ok(s.stage = 1 and s.nickname = '관리시험남' and s.appeal_status = 'OPEN' and s.appeal_body like '시험 이의%', '8 진행 중 제재 · 이의 신청 보임');
  perform public.admin_lift_sanction(s.id, '시험 풀기');
  perform pg_temp.ok(not exists (select 1 from public.admin_list_sanctions(true, 100) where id = s.id), '8 푼 제재는 진행 중에서 빠짐');
  perform pg_temp.ok(exists (select 1 from public.admin_list_sanctions(false, 100) where id = s.id and lifted_at is not null), '8 최근 90일 목록에 푼 것');
end $$;
reset role;

-- ===== 9. 한도 숫자 바꾸기(plan_limits) =====
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.admin_set_plan_limit('chat_rooms', 3, 99)$q$, 'ADMIN_REQUIRED');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000001f9'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.admin_set_plan_limit('no_such_key', 1, 2)$q$, 'UNKNOWN_LIMIT');
  perform pg_temp.expect_error($q$select public.admin_set_plan_limit('chat_rooms', -1, 30)$q$, 'INVALID_INPUT');
  perform public.admin_set_plan_limit('place_requests_pending', 2, 6);
  perform pg_temp.ok((select pass_limit from public.plan_limits where key = 'place_requests_pending') = 6, '9 한도 바꿈');
  perform public.admin_set_plan_limit('place_requests_pending', 2, null);
  perform pg_temp.ok((select pass_limit is null from public.plan_limits where key = 'place_requests_pending'), '9 null = 무제한');
  perform public.admin_set_plan_limit('place_requests_pending', 2, 5);
  perform public.admin_set_flag('meet.create_min_temp', true);
  perform pg_temp.ok(runningbom_private.flag_on('meet.create_min_temp'), '9 스위치 켬(기존 admin_set_flag)');
  perform public.admin_set_flag('meet.create_min_temp', false);
end $$;
reset role;

do $$ begin perform pg_temp.ok((select count(*) from public.audit_logs where action = 'PLAN_LIMIT_SET' and target_id = 'place_requests_pending') = 3, '9 감사 기록'); end $$;

-- ===== 10. 권한 · 잠금 =====
do $$ begin
  perform pg_temp.ok(not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where p.prosecdef and p.proname in ('meet_notify_member_joined', 'meet_notify_sweep', 'list_my_notifications', 'count_my_unread_notifications',
      'mark_all_meet_notifications_read', 'update_room_settings', 'list_room_bans', 'get_room_action_log', 'admin_list_place_requests',
      'admin_approve_place_request', 'admin_reject_place_request', 'admin_report_queue', 'admin_decide_report', 'admin_list_sanctions', 'admin_set_plan_limit')
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) c where c like 'search_path=%')), '10 새 SECURITY DEFINER 함수 search_path 고정');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.list_my_notifications(integer, bigint)', 'execute'), '10 손님은 알림 목록 못 부름');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.meet_notify_sweep(timestamptz)', 'execute'), '10 회원은 알림 작업 못 부름');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.report_decisions', 'select'), '10 결정 기록은 API 로 못 읽음');
  perform pg_temp.expect_error($q$insert into public.meet_notifications(user_id, kind) values ('00000000-0000-4000-8000-0000000001a1', 'nope')$q$, '23514');
  insert into public.meet_notifications(user_id, kind, ref_id) values ('00000000-0000-4000-8000-0000000001a1', 'meetup_reminder', 'qa');
  perform pg_temp.ok(true, '10 새 알림 종류 들어감 · 모르는 종류 막힘');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000001b1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select runningbom_private.meet_notify_sweep()$q$, '42501');
  perform pg_temp.expect_error($q$insert into public.meet_notifications(user_id, kind) values (auth.uid(), 'meetup_reminder')$q$, '42501');
end $$;
reset role;

do $$ begin raise notice 'ALL PASS — v24_meet_admin'; end $$;
rollback;
