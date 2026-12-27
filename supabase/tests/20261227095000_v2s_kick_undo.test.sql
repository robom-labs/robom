-- 내보내기, 실행 취소, 내보내진 목록 시험. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.u(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000c50' || k)::uuid $$;
create function pg_temp.m(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000b50' || k)::uuid $$;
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
    raise notice 'PASS: % → %', p_sql, p_code; return;
  end;
  raise exception 'FAIL: 막혀야 함: %', p_sql;
end $$;

-- 사람: 1 방장, 2 부방장, 3 부방장, 4와 5 참가자. 방: c-kicktest 5명(초대만), c-kickmin 3명.
insert into auth.users(id, email, email_confirmed_at) select pg_temp.u(i), 'kick' || i || '@example.invalid', now() from generate_series(1, 5) i;
insert into public.member_handles(user_id, handle) select pg_temp.u(i), 'kck_' || i from generate_series(1, 5) i on conflict do nothing;
insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values
  ('c-kicktest', '시험방', 'crew', false, 'open', pg_temp.u(1), 5, 'crew'), ('c-kickmin', '셋이 있는 방', 'crew', false, 'open', pg_temp.u(1), 3, 'crew');
insert into public.chat_members(room_id, user_id, role, joined_at, last_read_at, notify_mode)
  select 'c-kicktest', pg_temp.u(i), case i when 1 then 'leader' when 2 then 'co_leader' when 3 then 'co_leader' else 'member' end,
         now() - make_interval(days => 10 * i), now() - make_interval(hours => i), 'mention' from generate_series(1, 5) i;
insert into public.chat_members(room_id, user_id, role) select 'c-kickmin', pg_temp.u(i), case i when 1 then 'leader' else 'member' end from generate_series(1, 5) i where i in (1, 4, 5);
update public.chat_rooms set join_mode = 'invite' where id = 'c-kicktest';
delete from public.meet_notifications;
alter table public.chat_messages disable trigger user;
insert into public.chat_messages(id, room_id, sender_id, body, created_at) select pg_temp.m(i), 'c-kicktest', pg_temp.u(4), '광고 ' || i,
  case i when 3 then now() - interval '2 days' else now() - interval '1 hour' end from generate_series(1, 3) i;
create temp table keep as select to_jsonb(m) j from public.chat_members m where room_id = 'c-kicktest';
create temp table act(k text primary key, id uuid); grant all on act to authenticated;
create function pg_temp.a(p text) returns uuid language sql as $$ select id from act where k = p $$;

-- 1. 내보내기와 되돌리기(부방장, 초대만 받는 방)
select pg_temp.login(1); set local role authenticated;
insert into act select 'co', (public.kick_with_undo('c-kicktest', pg_temp.u(2), 'rule_violation') ->> 'action_id')::uuid;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.chat_members where room_id = 'c-kicktest' and user_id = pg_temp.u(2)), '누른 순간 나감');
  perform pg_temp.ok(exists (select 1 from public.chat_room_bans where room_id = 'c-kicktest' and user_id = pg_temp.u(2) and lifted_at is null), '다시 못 들어옴');
  perform pg_temp.ok((select member_count = 4 from public.chat_rooms where id = 'c-kicktest'), '사람 수');
  perform pg_temp.ok((select count(*) = 0 from public.meet_notifications), '아직 알림 없음');
end $$;
select pg_temp.login(3); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.undo_kick(%L)', pg_temp.a('co')), 'UNDO_EXPIRED'); end $$;
reset role; select pg_temp.login(1); set local role authenticated;
select public.undo_kick(pg_temp.a('co'));
reset role;
do $$ begin
  perform pg_temp.ok((select to_jsonb(m) = (select j from keep where j ->> 'user_id' = pg_temp.u(2)::text) from public.chat_members m where room_id = 'c-kicktest' and user_id = pg_temp.u(2)), '부방장, 들어온 날, 읽던 곳, 알림까지 그대로');
  perform pg_temp.ok(not exists (select 1 from public.chat_room_bans where user_id = pg_temp.u(2)), '막은 줄도 없음');
  perform pg_temp.ok((select member_count = 5 from public.chat_rooms where id = 'c-kicktest'), '사람 수 돌아옴');
  perform pg_temp.ok(runningbom_private.kick_notify_sweep(now() + interval '1 hour') = 0 and (select count(*) = 0 from public.meet_notifications), '되돌리면 알림이 끝까지 없음');
end $$;
select pg_temp.login(1); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.undo_kick(%L)', pg_temp.a('co')), 'UNDO_EXPIRED'); end $$;
reset role;

-- 2. 참가자를 되돌리면 「들어옴」 알림도 없음. 전에 풀렸던 막기는 풀린 채로.
insert into public.chat_room_bans(room_id, user_id, reason, banned_by, lifted_at, lifted_by) values ('c-kicktest', pg_temp.u(5), 'other', pg_temp.u(2), now() - interval '3 days', pg_temp.u(1));
select pg_temp.login(2); set local role authenticated;
insert into act select 'm5', (public.kick_with_undo('c-kicktest', pg_temp.u(5), 'other', '활동 없음') ->> 'action_id')::uuid;
select public.undo_kick(pg_temp.a('m5'));
reset role;
do $$ begin
  perform pg_temp.ok((select to_jsonb(m) = (select j from keep where j ->> 'user_id' = pg_temp.u(5)::text) from public.chat_members m where room_id = 'c-kicktest' and user_id = pg_temp.u(5)), '참가자 줄 그대로');
  perform pg_temp.ok((select reason = 'other' and banned_by = pg_temp.u(2) and lifted_by = pg_temp.u(1) and lifted_at = now() - interval '3 days' from public.chat_room_bans where user_id = pg_temp.u(5)), '전의 막기 기록 그대로');
  perform pg_temp.ok((select count(*) = 0 from public.meet_notifications), '들어옴 알림 없음');
end $$;

-- 3. 권한
select pg_temp.login(2); set local role authenticated;
do $$ begin
  perform pg_temp.fails(format('select public.kick_with_undo(%L, %L, %L)', 'c-kicktest', pg_temp.u(1), 'other'), 'ROOM_LEADER_REQUIRED');
  perform pg_temp.fails(format('select public.kick_with_undo(%L, %L, %L)', 'c-kicktest', pg_temp.u(3), 'other'), 'ROOM_LEADER_REQUIRED');
  perform pg_temp.fails(format('select public.kick_with_undo(%L, %L, %L)', 'c-kicktest', pg_temp.u(2), 'other'), 'NOT_ROOM_MEMBER');
  perform pg_temp.fails(format('select public.kick_with_undo(%L, %L, %L)', 'c-kicktest', pg_temp.u(5), 'spam'), 'KICK_REASON_REQUIRED');
end $$;
reset role; select pg_temp.login(4); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.kick_with_undo(%L, %L, %L)', 'c-kicktest', pg_temp.u(5), 'other'), 'ROOM_MANAGER_REQUIRED'); end $$;
reset role;

-- 4. 광고: 스위치가 꺼지면 말은 그대로, 켜지면 지난 하루의 말만 가리고 되돌리면 함께 보임
select pg_temp.login(1); set local role authenticated;
insert into act select 'ad0', (public.kick_with_undo('c-kicktest', pg_temp.u(4), 'ad') ->> 'action_id')::uuid;
do $$ begin perform pg_temp.ok((select count(*) = 0 from public.chat_messages where hidden_at is not null), '스위치가 꺼지면 안 가림'); end $$;
select public.undo_kick(pg_temp.a('ad0'));
reset role; update public.feature_flags set enabled = true where key = 'talk.kick_hide'; set local role authenticated;
insert into act select 'ad1', (public.kick_with_undo('c-kicktest', pg_temp.u(4), 'ad') ->> 'action_id')::uuid;
reset role;
do $$ begin perform pg_temp.ok((select array_agg(id order by id) = array[pg_temp.m(1), pg_temp.m(2)] from public.chat_messages where hidden_at is not null), '지난 하루의 말 둘만 가림'); end $$;
set local role authenticated; select public.undo_kick(pg_temp.a('ad1')); reset role;
do $$ begin perform pg_temp.ok((select bool_and(body = '광고 ' || right(id::text, 1) and hidden_at is null) from public.chat_messages where room_id = 'c-kicktest'), '되돌리면 말도 그대로'); end $$;

-- 5. 1분 뒤: 알림 하나, 되돌리기 끝, 내보내진 목록
set local role authenticated;
insert into act select 'idle', (public.kick_with_undo('c-kicktest', pg_temp.u(4), 'other', '활동 없음') ->> 'action_id')::uuid;
reset role; select pg_temp.login(4); set local role authenticated;
do $$ begin perform pg_temp.ok((select count(*) = 0 from public.my_room_exits()), '처음 10초는 목록에 없음'); end $$;
reset role;
update public.chat_room_actions set created_at = created_at - interval '5 minutes' where id <> pg_temp.a('idle');
update public.chat_room_actions set created_at = created_at - interval '2 minutes' where id = pg_temp.a('idle');
update runningbom_private.room_kick_undo set kicked_at = kicked_at - interval '2 minutes';
select pg_temp.login(1); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.undo_kick(%L)', pg_temp.a('idle')), 'UNDO_EXPIRED'); end $$;
reset role;
do $$ begin
  perform pg_temp.ok(runningbom_private.kick_notify_sweep() = 1 and runningbom_private.kick_notify_sweep() = 0, '알림은 한 번');
  perform pg_temp.ok((select count(*) = 1 and bool_and(user_id = pg_temp.u(4) and kind = 'room_kicked') from public.meet_notifications), '내보내진 사람에게만');
  perform pg_temp.ok((select count(*) = 0 from runningbom_private.room_kick_undo), '적어 둔 것을 지움');
end $$;
select pg_temp.login(4); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select (payload ->> 'action_id')::uuid = pg_temp.a('idle') from public.list_my_notifications() where kind = 'room_kicked'), '늦은 알림에도 이의 신청할 번호가 붙음');
  perform pg_temp.ok((select action_id = pg_temp.a('idle') and reason = 'inactive' and title = '시험방' and not can_return and review is null from public.my_room_exits()), '까닭, 방 이름, 막힘');
  perform pg_temp.ok((select (select count(*) = 7 from jsonb_object_keys(to_jsonb(s))) from public.my_room_exits() s), '누가 했는지와 메모는 없음');
  perform public.talk_ask_review(pg_temp.a('idle'), '다시 봐 주세요');
  perform pg_temp.ok((select review = 'OPEN' from public.my_room_exits()), '이의 신청 상태');
  perform public.hide_room_exit(pg_temp.a('idle'));
  perform pg_temp.ok((select count(*) = 0 from public.my_room_exits()), '목록에서 지움');
  perform public.hide_room_exit(pg_temp.a('idle'), false);
  perform pg_temp.ok((select review = 'OPEN' from public.my_room_exits()), '되돌리면 신청까지 그대로');
end $$;
reset role; select pg_temp.login(5); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.my_room_exits()), '되돌려진 사람과 남에게는 없음');
  perform pg_temp.fails(format('select public.hide_room_exit(%L)', pg_temp.a('idle')), 'EXIT_NOT_FOUND');
end $$;
reset role; select pg_temp.login(1); set local role authenticated;
select public.lift_room_ban('c-kicktest', pg_temp.u(4));
reset role; select pg_temp.login(4); set local role authenticated;
do $$ begin perform pg_temp.ok((select can_return from public.my_room_exits()), '풀면 다시 들어갈 수 있음'); end $$;
reset role;
select set_config('talk.join_ok', 'c-kicktest', true);
insert into public.chat_members(room_id, user_id, role) values ('c-kicktest', pg_temp.u(4), 'member');
delete from public.chat_members where room_id = 'c-kicktest' and user_id = pg_temp.u(4);
set local role authenticated;
do $$ begin perform pg_temp.ok((select count(*) = 0 from public.my_room_exits()), '다시 들어갔다 스스로 나가면 안 나옴'); end $$;
reset role;

-- 6. 셋이 있는 방: 되돌리면 방이 쉬지도 알림이 가지도 않음. 안 되돌리면 1분 뒤에 쉼
delete from public.meet_notifications;
select pg_temp.login(1); set local role authenticated;
insert into act select 'min', (public.kick_with_undo('c-kickmin', pg_temp.u(5), 'contact_request') ->> 'action_id')::uuid;
select public.undo_kick(pg_temp.a('min'));
reset role;
do $$ begin perform pg_temp.ok((select status = 'open' and member_count = 3 from public.chat_rooms where id = 'c-kickmin') and (select count(*) = 0 from public.meet_notifications), '되돌리면 방도 알림도 그대로'); end $$;
set local role authenticated; select public.kick_with_undo('c-kickmin', pg_temp.u(5), 'contact_request'); reset role;
do $$ begin
  perform pg_temp.ok((select status = 'open' and member_count = 2 from public.chat_rooms where id = 'c-kickmin'), '1분 동안은 열려 있음');
  perform runningbom_private.kick_notify_sweep(now() + interval '2 minutes');
  perform pg_temp.ok((select status = 'paused' from public.chat_rooms where id = 'c-kickmin') and (select count(*) = 2 from public.meet_notifications where kind = 'room_paused'), '1분 뒤 있던 규칙대로');
end $$;

-- 7. 로그인 안 함, 표는 못 읽음
select pg_temp.login(null); set local role anon;
do $$ begin
  perform pg_temp.fails('select * from public.my_room_exits()', '42501');
  perform pg_temp.fails('select * from runningbom_private.room_kick_undo', '42501');
end $$;
reset role;
do $$ begin raise notice 'ALL PASS'; end $$;
rollback;
