-- 내 신고 취소 시험. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.u(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000d70' || k)::uuid $$;
create function pg_temp.m(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000e70' || k)::uuid $$;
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
create function pg_temp.st(p_kind text, p_id uuid) returns text language sql as $$ select state from public.my_report_states() where kind = p_kind and target_id = p_id $$;

insert into auth.users(id, email, email_confirmed_at) select pg_temp.u(i), 'cancel' || i || '@example.invalid', now() from generate_series(1, 4) i;
insert into public.member_handles(user_id, handle) select pg_temp.u(i), 'cnl_' || i from generate_series(1, 4) i on conflict do nothing;
insert into public.profiles(user_id, nickname) select pg_temp.u(i), '취소' || i from generate_series(1, 4) i on conflict do nothing;
insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values ('c-cnltest', '시험방', 'crew', false, 'open', pg_temp.u(1), 4, 'crew');
insert into public.chat_members(room_id, user_id, role) select 'c-cnltest', pg_temp.u(i), case when i = 1 then 'leader' else 'member' end from generate_series(1, 4) i;
alter table public.chat_messages disable trigger user;
alter table public.posts disable trigger user;
alter table public.comments disable trigger user;
insert into public.chat_messages(id, room_id, sender_id, body) select pg_temp.m(i), 'c-cnltest', pg_temp.u(2), '말 ' || i from generate_series(1, 9) i;
insert into public.posts(id, author_id, body, kind) values (pg_temp.m(1), pg_temp.u(2), '글', 'GENERAL'), (pg_temp.m(2), pg_temp.u(2), '글 둘', 'GENERAL');
insert into public.comments(id, post_id, author_id, body) values (pg_temp.m(3), pg_temp.m(1), pg_temp.u(2), '댓글');

select pg_temp.login(3); set local role authenticated;
do $$ begin
  insert into public.chat_reports(reporter_id, message_id, reason) select pg_temp.u(3), pg_temp.m(i), '욕설, 비하' from generate_series(1, 4) i;
  perform public.submit_report('POST', pg_temp.m(1), '욕설, 비하'); perform public.submit_report('POST', pg_temp.m(2), '욕설, 비하');
  perform public.submit_report('COMMENT', pg_temp.m(3), '욕설, 비하'); perform public.submit_report('PROFILE', pg_temp.u(2), '욕설, 비하');
  perform pg_temp.ok((select count(*) = 8 from public.my_report_states()), '톡 넷, 글 둘, 댓글, 사람이 모두 내 목록에');
  perform pg_temp.ok(pg_temp.st('POST', pg_temp.m(1)) = 'reviewing' and pg_temp.st('PROFILE', pg_temp.u(2)) = 'reviewing', '글과 사람도 검토 중');
  perform public.cancel_my_report('CHAT', pg_temp.m(1)); perform public.cancel_my_report('POST', pg_temp.m(1));
  perform public.cancel_my_report('COMMENT', pg_temp.m(3)); perform public.cancel_my_report('PROFILE', pg_temp.u(2));
  perform pg_temp.ok((select count(*) = 4 from public.my_report_states()), '네 가지 모두 취소되고 나머지는 그대로');
  perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'CHAT', pg_temp.m(1)), 'REPORT_NOT_FOUND');
  perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'CREW', pg_temp.m(1)), 'REPORT_NOT_FOUND');
  insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(3), pg_temp.m(1), '광고, 도배');
  perform public.submit_report('POST', pg_temp.m(1), '광고, 도배');
  perform pg_temp.ok(pg_temp.st('CHAT', pg_temp.m(1)) = 'reviewing' and pg_temp.st('POST', pg_temp.m(1)) = 'reviewing', '취소한 것을 다시 신고할 수 있음');
end $$;
reset role;
select pg_temp.login(4); set local role authenticated;
do $$ begin perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'CHAT', pg_temp.m(2)), 'REPORT_NOT_FOUND'); end $$;
reset role;
do $$ begin perform pg_temp.ok(exists (select 1 from public.chat_reports where reporter_id = pg_temp.u(3) and message_id = pg_temp.m(2)), '남의 신고는 못 취소함'); end $$;

update public.chat_messages set status = 'QUARANTINED' where id = pg_temp.m(2);
insert into runningbom_private.report_decisions(target_type, target_id, decision, note, decided_by, decided_at) values ('CHAT', pg_temp.m(3), 'DISMISSED', '메모', pg_temp.u(1), now()), ('CHAT', pg_temp.m(4), 'DISMISSED', '지난번', pg_temp.u(1), now() - interval '2 hours');
update public.reports set status = 'ACTIONED' where target_id = pg_temp.m(2);
select pg_temp.login(3); set local role authenticated;
do $$ begin
  perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'CHAT', pg_temp.m(2)), 'REPORT_DECIDED');
  perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'CHAT', pg_temp.m(3)), 'REPORT_DECIDED');
  perform pg_temp.fails(format('select public.cancel_my_report(%L, %L)', 'POST', pg_temp.m(2)), 'REPORT_DECIDED');
  perform pg_temp.ok(pg_temp.st('POST', pg_temp.m(2)) = 'done', '확정된 글 신고는 조치 완료');
  perform public.cancel_my_report('CHAT', pg_temp.m(4));
  perform pg_temp.ok(pg_temp.st('CHAT', pg_temp.m(4)) is null, '내 신고보다 앞선 결정은 막지 않음');
end $$;
reset role;

-- 횟수: 글과 사람은 한 시간 10번. 지금 남은 것 2 + 취소 3 = 5, 다섯 번 더 하면 막힘.
insert into public.posts(id, author_id, body, kind) select ('00000000-0000-4000-8000-0000000f97' || lpad(i::text, 2, '0'))::uuid, pg_temp.u(2), '글', 'GENERAL' from generate_series(1, 6) i;
select pg_temp.login(3); set local role authenticated;
do $$ begin
  perform public.submit_report('POST', ('00000000-0000-4000-8000-0000000f970' || i)::uuid, '욕설, 비하') from generate_series(1, 5) i;
  perform pg_temp.fails($q$select public.submit_report('POST', '00000000-0000-4000-8000-0000000f9706', '욕설, 비하')$q$, 'REPORT_RATE_LIMIT');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 5 from runningbom_private.report_cancels where user_id = pg_temp.u(3)), '취소한 때와 종류만 남음');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.report_cancels', 'select') and not has_function_privilege('anon', 'public.cancel_my_report(text, uuid)', 'execute'), '회원은 못 읽고 손님은 못 부름');
  perform pg_temp.ok(not exists (select 1 from public.meet_notifications where user_id = pg_temp.u(2)), '신고당한 사람에게 알림 없음');
  raise notice 'ALL PASS';
end $$;
rollback;
