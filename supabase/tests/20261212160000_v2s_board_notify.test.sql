-- =====================================================================================
-- v2s_board_notify(⑲ 게시판 알림) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_board_notify'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212160000 까지).
-- 사람(모두 가입 30일): A(글쓴이) · B · C · D · E · AD(운영)
-- 번호: 0 제약 · 1 스위치 꺼짐 · 2 나 자신 · 3 첫 댓글 · 4 1시간 안 묶음 · 5 답글 · 6 차단(두 방향) · 7 1시간 뒤 새 줄
--       8 피드 글 · 9 읽기 권한 · 10 스위치 다시 끔
-- =====================================================================================
begin;

create temp table ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
create function pg_temp.uid(p_tail text) returns uuid language sql as $$ select ('00000000-0000-4000-8000-000000000' || p_tail)::uuid $$;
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
    raise notice 'PASS: % → %', left(p_sql, 90), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
-- 그 사람의 게시판 알림 줄 수 · 가장 새 줄(관리자 연결에서)
create function pg_temp.nrows(p_tail text) returns integer language sql as $$
  select count(*)::integer from public.meet_notifications where user_id = pg_temp.uid(p_tail) and kind in ('board_comment', 'board_reply') $$;
create function pg_temp.last(p_tail text) returns jsonb language sql as $$
  select to_jsonb(n) from public.meet_notifications n where n.user_id = pg_temp.uid(p_tail) and n.kind in ('board_comment', 'board_reply')
   order by n.created_at desc, n.id desc limit 1 $$;
create function pg_temp.num(p_tail text, p_key text) returns integer language sql as $$
  select (pg_temp.last(p_tail) -> 'payload' ->> p_key)::integer $$;
create function pg_temp.say(p_post text, p_body text, p_parent text default null) returns text language sql as $$
  select public.add_board_comment(p_post::uuid, p_body, p_parent::uuid) ->> 'id' $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('1a1', '알림에이'), ('1b1', '알림비'), ('1c1', '알림씨'), ('1d1', '알림디'), ('1e1', '알림이'), ('1f9', '알림운영')) t(tail, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.uid(r.tail), 'board-ntf-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (pg_temp.uid(r.tail), 'qa_bnt_' || r.tail);
    insert into public.profiles(user_id, nickname) values (pg_temp.uid(r.tail), r.nick);
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (pg_temp.uid(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.uid('1f9'), 'owner');

  -- 0. 제약: 넓히기만 · 검증됨
  perform pg_temp.ok((select convalidated and pg_get_constraintdef(oid) like '%board_comment%board_reply%' and pg_get_constraintdef(oid) like '%meetup_confirmed%meetup_at_risk%'
                        from pg_constraint where conname = 'meet_notifications_kind_check' and conrelid = 'public.meet_notifications'::regclass),
                     '0 kind 제약 = 옛 17개 + board_comment · board_reply · 검증됨');
  insert into public.meet_notifications(user_id, kind, ref_id) values (pg_temp.uid('1e1'), 'sanction', 'x');
  perform pg_temp.ok(found, '0 옛 종류 그대로 들어감');
  delete from public.meet_notifications where user_id = pg_temp.uid('1e1');
  perform pg_temp.expect_error(format('insert into public.meet_notifications(user_id, kind) values (%L, %L)', pg_temp.uid('1e1'), 'board_like'), '23514');
  perform pg_temp.ok((select not enabled from public.feature_flags where key = 'board.enabled'), '0 board.enabled 기본 꺼짐');
end $$;

update public.feature_flags set enabled = true where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('pA', public.create_board_post('잡담', '알림 시험 글', '알림이 잘 오나요') ->> 'id');
end $$;
reset role;

-- ===== 1. 스위치 꺼짐: 운영이 미리 써도 · 직접 넣어도 알림 없음 =====
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('1f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), '운영 미리 보기 댓글');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 0 and (select count(*) = 1 from public.comments where post_id = pg_temp.get('pA')::uuid),
                     '1 꺼져 있으면(운영 미리 보기 댓글) 댓글은 들어가도 알림 0');
end $$;
update public.feature_flags set enabled = true where key = 'board.enabled';

-- ===== 2. 나 자신: 내 글에 내 댓글 → 알림 없음 =====
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('cA', pg_temp.say(pg_temp.get('pA'), '내 글에 내 댓글'));
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 0, '2 내 댓글은 나에게 알림 안 감');
end $$;

-- ===== 3. 첫 댓글 → 글쓴이에게 board_comment 한 줄 =====
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('cB', pg_temp.say(pg_temp.get('pA'), '첫 댓글이에요'));
end $$;
reset role;
do $$ declare j jsonb := pg_temp.last('1a1'); begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 1 and j ->> 'kind' = 'board_comment' and j ->> 'ref_id' = pg_temp.get('pA')
                     and j ->> 'read_at' is null and j ->> 'pushed_at' is null, '3 글쓴이에게 board_comment 1줄 · ref_id = 글 id · 안 읽음');
  perform pg_temp.ok(j -> 'payload' ->> 'post_id' = pg_temp.get('pA') and j -> 'payload' ->> 'title' = '알림 시험 글'
                     and pg_temp.num('1a1', 'comments') = 1 and pg_temp.num('1a1', 'replies') = 0
                     and j -> 'payload' ->> 'last_nickname' = '알림비' and j -> 'payload' ->> 'last_comment_id' = pg_temp.get('cB'),
                     '3 payload: 글 id · 제목 · 댓글 1 · 답글 0 · 마지막 쓴 사람 · 댓글 id');
  perform pg_temp.ok(not (j -> 'payload' ? 'body') and octet_length((j -> 'payload')::text) < 2000, '3 본문은 안 넣음 · 2000바이트 안');
  perform pg_temp.ok(pg_temp.nrows('1b1') = 0, '3 쓴 사람(B)에게는 없음');
  -- 앱이 읽고(read_at) 푸시도 나갔다고(pushed_at) 해 둠
  update public.meet_notifications set read_at = now() - interval '5 minutes', pushed_at = now() - interval '5 minutes', created_at = now() - interval '10 minutes'
   where id = (j ->> 'id')::bigint;
  perform pg_temp.put('nA', j ->> 'id');
end $$;

-- ===== 4. 1시간 안에 또 → 새 줄 없이 그 줄을 고침(푸시는 다시 안 나감) =====
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), '둘째 댓글이에요');
end $$;
reset role;
do $$ declare j jsonb := pg_temp.last('1a1'); begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 1 and j ->> 'id' = pg_temp.get('nA'), '4 1시간 안: 줄은 그대로 1개');
  perform pg_temp.ok(pg_temp.num('1a1', 'comments') = 2 and j -> 'payload' ->> 'last_nickname' = '알림씨', '4 댓글 수 2 · 마지막 쓴 사람 바뀜');
  perform pg_temp.ok(j ->> 'read_at' is null, '4 다시 안 읽음');
  perform pg_temp.ok(j ->> 'pushed_at' is not null and (j ->> 'created_at')::timestamptz = now() - interval '10 minutes',
                     '4 pushed_at · created_at 그대로 → 푸시 1시간에 한 번');
end $$;

-- ===== 5. 답글 → 맨 위 댓글 쓴 사람에게 board_reply · 글쓴이 줄도 늘어남 =====
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('rC', pg_temp.say(pg_temp.get('pA'), 'B 님 댓글에 답글', pg_temp.get('cB')));
end $$;
reset role;
do $$ declare j jsonb := pg_temp.last('1b1'); begin
  perform pg_temp.ok(pg_temp.nrows('1b1') = 1 and j ->> 'kind' = 'board_reply' and j ->> 'ref_id' = pg_temp.get('pA')
                     and pg_temp.num('1b1', 'replies') = 1 and pg_temp.num('1b1', 'comments') = 1, '5 맨 위 댓글 쓴 사람(B)에게 board_reply');
  perform pg_temp.ok(pg_temp.nrows('1a1') = 1 and pg_temp.num('1a1', 'comments') = 3 and pg_temp.num('1a1', 'replies') = 0
                     and pg_temp.last('1a1') ->> 'kind' = 'board_comment', '5 글쓴이(A)는 같은 줄에 댓글 3');
end $$;
-- 답글의 답글(서버가 맨 위 댓글로 붙임) — B 가 C 의 답글에 답글: B 자신이 맨 위 댓글 주인 → B 에게 안 감
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), 'C 님 고마워요', pg_temp.get('rC'));
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.num('1b1', 'replies') = 1 and pg_temp.num('1b1', 'comments') = 1, '5 내 댓글 줄기에 내가 단 답글 → 나에게 안 감');
  perform pg_temp.ok(pg_temp.num('1a1', 'comments') = 4, '5 글쓴이 줄은 댓글 4');
end $$;
-- 글쓴이의 맨 위 댓글에 답글 → 글쓴이는 한 줄만, kind 가 board_reply 로 올라감
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), 'A 님 댓글에 답글', pg_temp.get('cA'));
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 1 and pg_temp.last('1a1') ->> 'kind' = 'board_reply'
                     and pg_temp.num('1a1', 'comments') = 5 and pg_temp.num('1a1', 'replies') = 1, '5 글쓴이 = 맨 위 댓글 주인 → 한 줄 · board_reply 로 올림');
end $$;

-- ===== 6. 차단: 받는 사람이 막은 사람 · 받는 사람을 막은 사람 → 그 사람에게는 안 감 =====
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1b1'), pg_temp.uid('1d1'));   -- B 가 D 를 막음
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1e1'), pg_temp.uid('1b1'));   -- E 가 B 를 막음
-- D · E 는 C 의 답글에 답글을 닮(C 는 보임) → 서버가 B 의 맨 위 댓글로 붙임 → B 에게는 안 감 · 글쓴이 A 에게는 감
select pg_temp.login(pg_temp.uid('1d1')::text); set local role authenticated;
do $$ declare v text; begin
  v := pg_temp.say(pg_temp.get('pA'), 'D 의 답글', pg_temp.get('rC'));
  perform pg_temp.ok((select parent_id::text = pg_temp.get('cB') from public.comments where id = v::uuid), '6 D 의 답글은 B 의 맨 위 댓글에 붙음');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), 'E 의 답글', pg_temp.get('rC'));
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1b1') = 1 and pg_temp.num('1b1', 'replies') = 1, '6 B 가 막은 D · B 를 막은 E 의 답글 → B 에게 안 감');
  perform pg_temp.ok(pg_temp.num('1a1', 'comments') = 7, '6 막지 않은 글쓴이 A 에게는 감(댓글 7)');
end $$;
-- 글쓴이 쪽 차단(직접 넣는 길): A 가 D 를 막은 뒤 D 의 댓글 → A 에게 안 감
insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('1a1'), pg_temp.uid('1d1'));
select pg_temp.login(pg_temp.uid('1d1')::text);   -- 관리자 연결(RLS 안 거침)에서 D 로 직접 넣음
insert into public.comments(post_id, author_id, body) values (pg_temp.get('pA')::uuid, pg_temp.uid('1d1'), 'A 가 막은 D 의 댓글');
do $$ begin
  perform pg_temp.ok(pg_temp.num('1a1', 'comments') = 7, '6 글쓴이가 막은 사람의 댓글 → 글쓴이에게 안 감');
end $$;

-- ===== 7. 1시간이 지나면 새 줄 =====
update public.meet_notifications set created_at = now() - interval '61 minutes' where id = pg_temp.get('nA')::bigint;
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), '한 시간 뒤 댓글');
end $$;
reset role;
do $$ declare j jsonb := pg_temp.last('1a1'); begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 2 and j ->> 'id' <> pg_temp.get('nA') and j ->> 'kind' = 'board_comment'
                     and pg_temp.num('1a1', 'comments') = 1 and j ->> 'pushed_at' is null, '7 1시간 지난 뒤 → 새 줄(댓글 1 · 다시 푸시 대상)');
  perform pg_temp.ok((select (payload ->> 'comments')::integer = 7 from public.meet_notifications where id = pg_temp.get('nA')::bigint), '7 옛 줄은 그대로');
end $$;

-- ===== 8. 피드 글 · 가려진 글 =====
select pg_temp.login(pg_temp.uid('1c1')::text);
insert into public.posts(author_id, kind, visibility, body) values (pg_temp.uid('1c1'), 'GENERAL', 'PUBLIC', '피드 글 알림 시험');
select pg_temp.login(pg_temp.uid('1b1')::text);
insert into public.comments(post_id, author_id, body) select id, pg_temp.uid('1b1'), '피드 댓글' from public.posts where body = '피드 글 알림 시험';
update public.posts set status = 'QUARANTINED' where id = pg_temp.get('pA')::uuid;
select pg_temp.login(pg_temp.uid('1e1')::text);
insert into public.comments(post_id, author_id, body) values (pg_temp.get('pA')::uuid, pg_temp.uid('1e1'), '가려진 글에 댓글');
update public.posts set status = 'ACTIVE' where id = pg_temp.get('pA')::uuid;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1c1') = 0 and (select count(*) = 1 from public.comments c join public.posts p on p.id = c.post_id where p.body = '피드 글 알림 시험'),
                     '8 피드 글 댓글 → 게시판 알림 없음');
  perform pg_temp.ok(pg_temp.num('1a1', 'comments') = 1 and pg_temp.nrows('1a1') = 2, '8 가려진 글 → 알림 없음');
end $$;

-- ===== 9. 읽기 권한: 내 알림만 =====
select pg_temp.login(pg_temp.uid('1b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.meet_notifications where user_id = pg_temp.uid('1a1')), '9 남의 알림은 안 보임');
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where kind = 'board_reply'), '9 내 알림은 보임');
  perform pg_temp.ok(public.mark_meet_notifications_read(array(select id from public.meet_notifications)) = 1, '9 읽음 표시(옛 함수)');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1b1')::text); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select count(*) from public.meet_notifications$q$, '42501');
end $$;
reset role;

-- ===== 10. 스위치 다시 끔 → 새 알림 없음 =====
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('1c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), '꺼진 뒤 회원 댓글'), 'BOARD_OFF');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('1f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.say(pg_temp.get('pA'), '다시 꺼진 뒤 운영 댓글');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.nrows('1a1') = 2 and pg_temp.num('1a1', 'comments') = 1, '10 다시 끄면 알림 없음');
end $$;

-- ===== 11. 글을 지우면(댓글 · 답글이 함께 지워져도 — 20261212180000) 알림은 안 생기고 안 바뀜 =====
update public.feature_flags set enabled = true where key = 'board.enabled';
do $$ begin
  perform pg_temp.put('ntf', (select string_agg(id::text || ':' || kind || ':' || payload::text || ':' || coalesce(read_at::text, '-'), ',' order by id) from public.meet_notifications));
end $$;
select pg_temp.login(pg_temp.uid('1a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.delete_feed_post(pg_temp.get('pA')::uuid), '11 글쓴이가 글 지움');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select string_agg(id::text || ':' || kind || ':' || payload::text || ':' || coalesce(read_at::text, '-'), ',' order by id) from public.meet_notifications) = pg_temp.get('ntf'),
                     '11 알림 줄 그대로(새 줄 · 고침 없음)');
  perform pg_temp.ok((select p.comment_count = (select count(*) from public.comments c where c.post_id = p.id and c.status = 'ACTIVE')
                        from public.posts p where p.id = pg_temp.get('pA')::uuid), '11 댓글 수 = ACTIVE 댓글 수(함께 지워지면 0)');
  raise notice 'ALL PASS — v2s_board_notify';
end $$;

rollback;
