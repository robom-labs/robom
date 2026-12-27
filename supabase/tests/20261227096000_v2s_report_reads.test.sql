-- 이의 신청 취소와 내 신고 상태 시험. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.u(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000d00' || k)::uuid $$;
create function pg_temp.m(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000e00' || k)::uuid $$;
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
create function pg_temp.st(k int) returns text language sql as $$ select state from public.my_report_states() where kind = 'CHAT' and target_id = pg_temp.m(k) $$;
create function pg_temp.act() returns uuid language sql as $$ select '00000000-0000-4000-8000-00000000f001'::uuid $$;

insert into auth.users(id, email, email_confirmed_at) select pg_temp.u(i), 'report' || i || '@example.invalid', now() from generate_series(1, 4) i;
insert into public.member_handles(user_id, handle) select pg_temp.u(i), 'rpt_' || i from generate_series(1, 4) i on conflict do nothing;
insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values ('c-reptest', '시험방', 'crew', false, 'open', pg_temp.u(1), 4, 'crew');
insert into public.chat_members(room_id, user_id, role) select 'c-reptest', pg_temp.u(i), case when i = 1 then 'leader' else 'member' end from generate_series(1, 4) i;
alter table public.chat_messages disable trigger user;
alter table public.chat_reports disable trigger user;
insert into public.chat_messages(id, room_id, sender_id, body) select pg_temp.m(i), 'c-reptest', pg_temp.u(2), '신고된 말 ' || i from generate_series(1, 5) i;
insert into public.chat_reports(reporter_id, message_id, reason, created_at)
  select pg_temp.u(3), pg_temp.m(i), '욕설, 비하', now() - interval '1 hour' from generate_series(1, 5) i;
insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(4), pg_temp.m(1), '광고, 도배');
update public.chat_messages set status = 'QUARANTINED' where id = pg_temp.m(2);
insert into runningbom_private.report_decisions(target_type, target_id, decision, note, decided_by, decided_at) values
  ('CHAT', pg_temp.m(3), 'DISMISSED', '운영 메모', pg_temp.u(1), now()),
  ('CHAT', pg_temp.m(4), 'ACTIONED', '운영 메모', pg_temp.u(1), now()),
  ('CHAT', pg_temp.m(5), 'DISMISSED', '지난번 결정', pg_temp.u(1), now() - interval '2 hours');
insert into runningbom_private.talk_mod_actions(id, room_id, actor_id, target_id, action) values (pg_temp.act(), 'c-reptest', pg_temp.u(1), pg_temp.u(2), 'ban');

select pg_temp.login(3); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 5 from public.my_report_states()), '내가 신고한 것만');
  perform pg_temp.ok(pg_temp.st(1) = 'reviewing', '아직이면 검토 중');
  perform pg_temp.ok(pg_temp.st(2) = 'done', '모두에게 안 보이면 조치 완료');
  perform pg_temp.ok(pg_temp.st(3) = 'kept', '그대로 두기로 했으면 조치 없음');
  perform pg_temp.ok(pg_temp.st(4) = 'done', '신고가 확정되면 조치 완료');
  perform pg_temp.ok(pg_temp.st(5) = 'reviewing', '내 신고보다 앞선 결정은 안 침');
  perform pg_temp.ok((select count(*) = 2 from public.my_report_states(2)), '개수를 정해 읽음');
  perform pg_temp.ok((select (to_jsonb(s) ?& array['kind', 'target_id', 'reason', 'created_at', 'state']) and (select count(*) = 5 from jsonb_object_keys(to_jsonb(s))) from public.my_report_states(1) s), '말의 내용과 정한 사람과 메모는 없음');
  perform pg_temp.fails(format('select public.cancel_room_review(%L)', pg_temp.act()), 'REVIEW_NOT_FOUND');
end $$;
reset role;
select pg_temp.login(4); set local role authenticated;
do $$ begin perform pg_temp.ok((select count(*) = 1 from public.my_report_states()), '남이 신고한 것은 안 보임'); end $$;
reset role;

select pg_temp.login(2); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.my_report_states()), '신고당한 사람에게는 아무것도 안 보임');
  perform public.talk_ask_review(pg_temp.act(), '규칙을 어기지 않았어요');
end $$;
reset role;
select pg_temp.login(3); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.cancel_room_review(%L)', pg_temp.act()), 'REVIEW_NOT_FOUND'); end $$;
reset role;
do $$ begin perform pg_temp.ok((select count(*) = 1 from runningbom_private.review_queue where target_type = 'TALK_REVIEW'), '남은 내 신청을 못 취소함'); end $$;
select pg_temp.login(2); set local role authenticated;
do $$ begin perform public.cancel_room_review(pg_temp.act()); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from runningbom_private.talk_review_requests where action_id = pg_temp.act()), '취소하면 신청이 없어짐');
  perform pg_temp.ok((select count(*) = 0 from runningbom_private.review_queue where target_type = 'TALK_REVIEW'), '운영 신고함에서도 빠짐');
end $$;
select pg_temp.login(2); set local role authenticated;
do $$ begin
  perform public.talk_ask_review(pg_temp.act(), '다시 신청해요');
  perform pg_temp.ok(true, '다시 신청할 수 있음');
end $$;
reset role;
update runningbom_private.talk_review_requests set status = 'DISMISSED', decided_at = now() where action_id = pg_temp.act();
select pg_temp.login(2); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.cancel_room_review(%L)', pg_temp.act()), 'REVIEW_DECIDED'); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 1 from runningbom_private.talk_review_requests where action_id = pg_temp.act()), '정해진 것은 그대로 남음');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.my_report_states(integer)', 'execute') and not has_function_privilege('anon', 'public.cancel_room_review(uuid)', 'execute'), '로그인한 사람만');
end $$;
select pg_temp.login(null);
do $$ begin
  perform pg_temp.fails('select * from public.my_report_states()', 'AUTH_REQUIRED');
  raise notice 'ALL PASS';
end $$;
rollback;
