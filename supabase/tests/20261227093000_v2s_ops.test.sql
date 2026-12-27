-- 운영 묶음 시험 — 화면 오류 알림, 가린 글 원문 지우기, 스위치. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
insert into auth.users(id, email) values ('00000000-0000-4000-8000-0000000000e1', 'ops-admin@example.invalid'), ('00000000-0000-4000-8000-0000000000e2', 'ops-user@example.invalid');
insert into runningbom_private.admin_users(user_id, role) values ('00000000-0000-4000-8000-0000000000e1', 'owner');

set local role anon;
do $$ begin perform pg_temp.ok(not public.report_ui_error('TypeError', 'meet.1a2b.js:12:3', 'meet', '2026-12-27', 'phone'), '꺼져 있으면 안 받음'); end $$;
reset role;
do $$ begin perform pg_temp.ok(not exists (select 1 from runningbom_private.ui_errors), '꺼져 있으면 줄도 없음'); end $$;
update public.feature_flags set enabled = true where key = 'ops.ui_errors';
set local role anon;
do $$ begin
  perform pg_temp.ok(public.report_ui_error('TypeError', 'meet.1a2b.js:12:3', 'meet', '2026-12-27', 'phone'), '손님도 알림');
  perform pg_temp.ok(public.report_ui_error('TypeError', 'meet.1a2b.js:12:3', 'meet', '2026-12-27', 'phone'), '같은 오류 한 번 더');
  perform pg_temp.ok(not public.report_ui_error('TypeError: 홍길동 010', 'meet.js:1', 'meet', '1', 'phone'), '사람이 쓴 글은 안 받음');
  perform pg_temp.ok(not public.report_ui_error('TypeError', 'https://robom.kr/?code=abc', 'meet', '1', 'phone'), '주소는 안 받음');
  perform pg_temp.ok(not public.report_ui_error('TypeError', 'meet.js:1', '서울 마포', '1', 'phone') and not public.report_ui_error(null, null, null, null, null), '모르는 꼴은 안 받음');
  begin perform count(*) from runningbom_private.ui_errors; raise exception 'FAIL: 손님이 표를 봄'; exception when insufficient_privilege then raise notice 'PASS: 손님은 표를 못 봄'; end;
  begin perform public.admin_list_ui_errors(7); raise exception 'FAIL: 손님이 목록을 봄'; exception when insufficient_privilege then raise notice 'PASS: 손님은 목록을 못 봄'; end;
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 1 and sum(n) = 2 from runningbom_private.ui_errors), '같은 오류는 한 줄에 수만');
  insert into runningbom_private.ui_errors(day, kind, place, screen, build, device) select (now() at time zone 'Asia/Seoul')::date, 'Error', 'x.js:' || i, 'run', '1', 'pc' from generate_series(1, 299) i;
  perform pg_temp.ok(not public.report_ui_error('RangeError', 'z.js:1', 'run', '1', 'pc'), '하루 300줄까지');
  insert into runningbom_private.ui_errors(day, kind, place, screen, build, device) values (current_date - 95, 'Error', 'old.js:1', 'run', '1', 'pc');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000e2'); set local role authenticated;
do $$ begin
  begin perform public.admin_list_ui_errors(7); raise exception 'FAIL: 회원이 목록을 봄'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'PASS: 회원은 목록을 못 봄'; end;
  begin perform public.admin_space(); raise exception 'FAIL: 회원이 찬 만큼을 봄'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'PASS: 회원은 찬 만큼을 못 봄'; end;
  begin perform public.admin_set_flag('talk.photo', true); raise exception 'FAIL: 회원이 스위치를 켬'; exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'PASS: 회원은 스위치를 못 켬'; end;
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000e1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.admin_space() ->> 'db')::bigint > 0 and (public.admin_space() ->> 'photo')::bigint >= 0, '운영자는 찬 만큼을 봄');
  perform pg_temp.ok((select kind = 'TypeError' and n = 2 from public.admin_list_ui_errors(7) limit 1), '운영자는 많은 것부터 봄');
  perform public.admin_set_flag('talk.photo', true); perform public.admin_set_flag('friend.on', true); perform public.admin_set_flag('meet.create_min_temp', false);
  begin perform public.admin_set_flag('nope', true); raise exception 'FAIL: 모르는 스위치'; exception when sqlstate '22023' then raise notice 'PASS: 모르는 스위치는 안 됨'; end;
end $$;
reset role;
do $$ begin perform pg_temp.ok(runningbom_private.flag_on('talk.photo') and runningbom_private.flag_on('friend.on'), '운영자가 새 스위치를 켬'); end $$;

insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values ('c-opstest', '운영 방', 'crew', false, 'open', '00000000-0000-4000-8000-0000000000e2', 1, 'crew');
do $$ declare m1 uuid; m2 uuid; j jsonb; begin
  alter table public.chat_messages disable trigger user;
  insert into public.chat_messages(room_id, sender_id, body, status) values ('c-opstest', '00000000-0000-4000-8000-0000000000e2', '가린 글', 'REMOVED') returning id into m1;
  insert into public.chat_messages(room_id, sender_id, body, status) values ('c-opstest', '00000000-0000-4000-8000-0000000000e2', '가린 글', 'REMOVED') returning id into m2;
  alter table public.chat_messages enable trigger user;
  insert into runningbom_private.talk_hidden_originals(message_id, body, hidden_at) values (m1, '옛 원문', now() - interval '91 days'), (m2, '새 원문', now() - interval '80 days');
  j := runningbom_private.ops_daily_purge();
  perform pg_temp.ok(j = '{"ui_errors": 1, "hidden_originals": 1}' and exists (select 1 from runningbom_private.talk_hidden_originals where message_id = m2), '90일 지난 오류와 원문만 지움');
  raise notice 'ALL PASS';
end $$;
rollback;
