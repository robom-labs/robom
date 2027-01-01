-- 회차 D 시험: 탈퇴 알림, 하루 앞 알림의 장소, 인원과 장소 규칙, 차단과 내보내기 뒤의 참석. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.u(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000d5' || lpad(k::text, 2, '0'))::uuid $$;
create function pg_temp.login(k int) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(pg_temp.u(k)::text, ''), true);
  perform set_config('request.jwt.claims', case when k is null then '' else json_build_object('sub', pg_temp.u(k), 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.fails(p_sql text, p_code text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then
    if position(p_code in sqlerrm) = 0 and sqlstate <> p_code then raise exception 'FAIL: % 대신 % (%)', p_code, sqlerrm, sqlstate; end if;
    raise notice 'PASS: % → %', left(p_sql, 60), p_code; return;
  end;
  raise exception 'FAIL: 막혀야 함: %', p_sql;
end $$;
create function pg_temp.at(h int) returns timestamptz language sql stable as $$
  select ((now() at time zone 'Asia/Seoul')::date + 1 + time '12:00') at time zone 'Asia/Seoul' + make_interval(hours => h) $$;

-- 사람 1~9: 모두 만 19세 이상, 규칙 동의
insert into auth.users(id, email, email_confirmed_at) select pg_temp.u(i), 'rd' || i || '@example.invalid', now() from generate_series(1, 9) i;
insert into public.member_handles(user_id, handle) select pg_temp.u(i), 'rd_' || i from generate_series(1, 9) i on conflict do nothing;
insert into public.profiles(user_id, nickname, region_code) select pg_temp.u(i), '회차디' || i, '서울 마포구' from generate_series(1, 9) i;
insert into public.profile_private(user_id, birth_year) select pg_temp.u(i), 1990 from generate_series(1, 9) i on conflict (user_id) do update set birth_year = 1990;
insert into public.user_consents(user_id, consent_type, consent_version, action) select pg_temp.u(i), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED' from generate_series(1, 9) i;
create temp table ids(k text primary key, id uuid); grant all on ids to authenticated;
create function pg_temp.m(p text) returns uuid language sql as $$ select id from ids where k = p $$;
create temp table spot as select p.id, p.name from public.meet_places p join public.meet_place_categories c on c.category = p.category and c.allowed where p.status = 'ACTIVE' order by p.name limit 1;
grant select on spot to authenticated;
-- 정모 하나를 곧바로 넣음(사람 host, 참석 going)
create function pg_temp.meet(p_k text, p_host int, p_going int[], p_room text default null) returns void language plpgsql as $$
declare v uuid;
begin
  insert into public.meetups(host_id, room_id, meet_place_id, title, starts_at, capacity, capacity2, min_members2, going_count, going_count2)
  values (pg_temp.u(p_host), p_room, (select id from spot), '시험 ' || p_k, pg_temp.at(0), 10, 10, 3, 1, 1) returning id into v;
  insert into public.meetup_members(meetup_id, user_id, is_host) values (v, pg_temp.u(p_host), true);
  insert into public.meetup_members(meetup_id, user_id) select v, pg_temp.u(g) from unnest(p_going) g;
  perform runningbom_private.recount_meetup(v);
  insert into ids values (p_k, v);
end $$;

-- 1. 인원과 장소 -----------------------------------------------------------------------------------------------
select pg_temp.login(1); set local role authenticated;
do $$ declare j jsonb := jsonb_build_object('place_id', (select id from spot), 'starts_at', pg_temp.at(0), 'title', '규칙 시험', 'capacity', 10); begin
  insert into ids select 'basic', (public.create_meetup_at(j) ->> 'meetup_id')::uuid;
  insert into ids select 'two', (public.create_meetup_at(j || '{"min_members": 2}') ->> 'meetup_id')::uuid;
  perform pg_temp.fails(format('select public.create_meetup_at(%L)', j || '{"capacity": 3}'), 'MEETUP_CAPACITY');
  perform pg_temp.fails(format('select public.create_meetup_at(%L)', j || '{"capacity": 31}'), 'MEETUP_CAPACITY');
  perform pg_temp.fails(format('select public.create_meetup_at(%L)', (j - 'place_id') || '{"pin": {"lat": 37.55, "lon": 126.9, "label": "골목 앞"}}'), 'MEETUP_PLACE_NOT_PUBLIC');
  insert into ids select 'old', (public.create_meetup((select id from spot), pg_temp.at(1), 4, '옛 길') ->> 'meetup_id')::uuid;
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select min_members2 = 3 and capacity2 = 10 from public.meetups where id = pg_temp.m('basic')), '값을 안 보내면 최소 3명');
  perform pg_temp.ok((select min_members2 = 3 from public.meetups where id = pg_temp.m('two')), '2명으로 와도 3명');
  perform pg_temp.ok((select capacity = 4 and capacity2 is null from public.meetups where id = pg_temp.m('old')), '옛 길 create_meetup 그대로');
  perform pg_temp.ok((select count(*) = 3 from public.meetups where host_id = pg_temp.u(1)), '거절된 것은 안 남음');
end $$;
update public.feature_flags set enabled = true where key = 'meet.pin_anywhere';
select pg_temp.login(2); set local role authenticated;
insert into ids select 'pin', (public.create_meetup_at(jsonb_build_object('pin', '{"lat": 37.55, "lon": 126.9, "label": "망원 나들목"}'::jsonb, 'starts_at', pg_temp.at(0), 'title', '핀 시험', 'capacity', 8)) ->> 'meetup_id')::uuid;
reset role;
update public.feature_flags set enabled = false where key = 'meet.pin_anywhere';
update public.meetups set title = '핀 시험 고침', description = '스위치를 끈 뒤 고침', pin_lat = pin_lat, pin_lon = pin_lon where id = pg_temp.m('pin');
do $$ begin
  perform pg_temp.ok((select title = '핀 시험 고침' and pin_label = '망원 나들목' from public.meetups where id = pg_temp.m('pin')), '스위치를 켜면 열리고, 끈 뒤에도 있던 정모는 고쳐짐');
  perform pg_temp.fails(format('update public.meetups set pin_lat = 37.6 where id = %L', pg_temp.m('pin')), 'MEETUP_PLACE_NOT_PUBLIC');
end $$;

-- 2. 하루 앞 알림 ----------------------------------------------------------------------------------------------
delete from public.meet_notifications;
select runningbom_private.meet_notify_sweep(pg_temp.at(0) - interval '20 hours');
do $$ begin
  perform pg_temp.ok((select payload ->> 'place' = '망원 나들목' from public.meet_notifications where kind = 'meetup_reminder' and ref_id = pg_temp.m('pin')::text), '찍은 곳의 이름');
  perform pg_temp.ok((select payload ->> 'place' = (select name from spot) from public.meet_notifications where kind = 'meetup_reminder' and ref_id = pg_temp.m('basic')::text), '목록 장소는 그 이름');
end $$;
select runningbom_private.meet_notify_sweep(pg_temp.at(0) - interval '20 hours');
select runningbom_private.meet_notify_sweep(pg_temp.at(0) - interval '4 hours');
do $$ begin
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where kind = 'meetup_reminder' and ref_id = pg_temp.m('pin')::text), '두 번 돌아도 한 번만');
  perform pg_temp.ok((select payload ->> 'going' = '1' and payload ->> 'need' = '3' from public.meet_notifications where kind = 'meetup_at_risk' and ref_id = pg_temp.m('pin')::text), '취소 예고');
end $$;

-- 3. 탈퇴 ------------------------------------------------------------------------------------------------------
select pg_temp.meet('bye', 3, array[4, 5]); select pg_temp.meet('stay', 4, array[3, 5]); select pg_temp.meet('late', 3, array[5]);
update public.meetups set status = 'completed' where id = pg_temp.m('late');
delete from public.meet_notifications;
select pg_temp.login(3); set local role authenticated;
select public.request_account_deletion();
select public.request_account_deletion();
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'cancelled' and cancel_reason = 'host' from public.meetups where id = pg_temp.m('bye')), '연 정모는 취소');
  perform pg_temp.ok((select array_agg(user_id order by user_id) = array[pg_temp.u(4), pg_temp.u(5)] from public.meet_notifications where kind = 'meetup_cancelled' and ref_id = pg_temp.m('bye')::text), '참석하는 두 사람에게 한 번씩');
  perform pg_temp.ok((select going_count2 = 2 and status = 'recruiting' from public.meetups where id = pg_temp.m('stay')), '남의 정모는 자리만 빔');
  perform pg_temp.ok((select status = 'completed' from public.meetups where id = pg_temp.m('late')), '끝난 정모는 그대로');
end $$;
-- 누른 뒤에 새로 연 정모: 계정이 지워지는 순간 알림
select pg_temp.meet('again', 3, array[5]);
delete from public.meet_notifications;
delete from auth.users where id = pg_temp.u(3);
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.meetups where id = pg_temp.m('again')), '계정과 함께 지워짐');
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where kind = 'meetup_cancelled') and exists (select 1 from public.meet_notifications where user_id = pg_temp.u(5) and ref_id = pg_temp.m('again')::text), '남은 정모도 알림, 이미 취소된 것은 다시 안 알림');
end $$;

-- 4. 차단 ------------------------------------------------------------------------------------------------------
select pg_temp.meet('b1', 4, array[5, 6, 7]); select pg_temp.meet('b2', 6, array[4, 5]);
delete from public.meet_notifications;
insert into public.blocks(blocker_id, blocked_id, created_at) values (pg_temp.u(4), pg_temp.u(5), now());
select runningbom_private.meet_part_ways(now());
do $$ begin perform pg_temp.ok((select going_count2 = 4 from public.meetups where id = pg_temp.m('b1')), '1분 안에는 그대로(실행 취소)'); end $$;
select runningbom_private.meet_part_ways(now() + interval '2 minutes');
do $$ begin
  perform pg_temp.ok((select status = 'cancelled' from public.meetup_members where meetup_id = pg_temp.m('b1') and user_id = pg_temp.u(5)) and (select going_count2 = 3 from public.meetups where id = pg_temp.m('b1')), '연 사람이 차단하면 빠지고 자리가 빔');
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where user_id = pg_temp.u(5) and kind = 'meetup_cancelled' and payload ->> 'reason' = 'removed' and ref_id = pg_temp.m('b1')::text), '빠진 사람에게 알림');
  perform pg_temp.ok((select going_count2 = 1 from public.meetups where id = pg_temp.m('stay')), '그 사람이 연 다른 정모에서도 빠짐');
  perform pg_temp.ok((select going_count2 = 3 from public.meetups where id = pg_temp.m('b2')), '참석하는 사람끼리의 차단은 아무도 안 뺌');
  perform pg_temp.ok(not exists (select 1 from public.temp_ledger where user_id = pg_temp.u(5)), '온도에는 안 셈');
end $$;
insert into public.blocks(blocker_id, blocked_id, created_at) values (pg_temp.u(7), pg_temp.u(4), now() - interval '5 minutes');
select runningbom_private.meet_part_ways(now() + interval '2 minutes');
do $$ begin
  perform pg_temp.ok((select status = 'cancelled' from public.meetup_members where meetup_id = pg_temp.m('b1') and user_id = pg_temp.u(7)) and not exists (select 1 from public.meet_notifications where user_id = pg_temp.u(7)), '참석하는 사람이 연 사람을 차단해도 빠짐, 스스로 한 것은 안 알림');
end $$;

-- 5. 내보내기 ---------------------------------------------------------------------------------------------------
insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values ('c-roundd', '시험방', 'crew', false, 'open', pg_temp.u(6), 5, 'crew');
insert into public.chat_members(room_id, user_id, role) select 'c-roundd', pg_temp.u(i), case i when 6 then 'leader' when 9 then 'co_leader' else 'member' end from generate_series(5, 9) i;
select pg_temp.meet('k1', 6, array[7, 8], 'c-roundd'); select pg_temp.meet('k2', 9, array[7, 8], 'c-roundd'); select pg_temp.meet('k3', 4, array[8, 9]);
delete from public.meet_notifications;
select pg_temp.login(6); set local role authenticated;
select public.kick_room_member('c-roundd', pg_temp.u(8), 'rule_violation');
select public.kick_room_member('c-roundd', pg_temp.u(9), 'rule_violation');
reset role;
select runningbom_private.meet_part_ways(now() + interval '2 minutes');
do $$ begin
  perform pg_temp.ok((select count(*) = 2 from public.meetup_members where user_id = pg_temp.u(8) and status = 'cancelled' and meetup_id in (pg_temp.m('k1'), pg_temp.m('k2'))), '그 방의 정모에서 빠짐');
  perform pg_temp.ok((select going_count2 = 3 from public.meetups where id = pg_temp.m('k3')), '다른 정모는 그대로');
  perform pg_temp.ok((select room_id is null and status = 'recruiting' and going_count2 = 2 from public.meetups where id = pg_temp.m('k2')), '내보낸 사람이 연 정모는 방과의 연결만 뗌');
end $$;
select pg_temp.login(8); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.join_meetup(%L)', pg_temp.m('k1')), 'MEETUP_NOT_OPEN'); end $$;
reset role;
select pg_temp.login(6); set local role authenticated;
select public.lift_room_ban('c-roundd', pg_temp.u(8));
reset role; select pg_temp.login(8); set local role authenticated;
select public.join_meetup(pg_temp.m('k1'));
reset role;
do $$ begin perform pg_temp.ok((select status = 'going' from public.meetup_members where meetup_id = pg_temp.m('k1') and user_id = pg_temp.u(8)), '풀어 주면 다시 참석'); end $$;

-- 6. 회원과 손님은 못 부름
select pg_temp.login(5); set local role authenticated;
do $$ begin
  perform pg_temp.fails('select runningbom_private.meet_part_ways()', '42501');
  perform pg_temp.fails(format('select runningbom_private.meet_close_for(%L)', pg_temp.u(4)), '42501');
end $$;
reset role;
do $$ begin raise notice 'ALL PASS'; end $$;
rollback;
