-- =====================================================================================
-- v2s_board_post_gone(⑲ 게시판: 글을 지우면 댓글 · 답글도 함께) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_board_post_gone'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212180000 까지).
-- 사람(모두 가입 30일): A(글쓴이) · B · C(댓글) · D1~D3(신고) · AD(운영)
-- 번호: 1 글쓴이가 지움 → 댓글 · 답글 함께 · 신고 처리 그대로 · 다른 글 그대로 · 2 직접 고치는 길 · 3 운영이 지움(REMOVED)
--       4 신고로 가려짐(QUARANTINED)은 그대로 → 그 뒤 REMOVED · 5 피드 글은 옛 동작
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
create function pg_temp.say(p_post text, p_body text, p_parent text default null) returns text language sql as $$
  select public.add_board_comment(p_post::uuid, p_body, p_parent::uuid) ->> 'id' $$;
create function pg_temp.st(p_key text) returns text language sql as $$
  select status from public.comments where id = pg_temp.get(p_key)::uuid $$;
create function pg_temp.age(p_tail text) returns void language sql as $$
  update public.posts set created_at = created_at - interval '2 minutes' where author_id = pg_temp.uid(p_tail);
  update public.comments set created_at = created_at - interval '2 minutes' where author_id = pg_temp.uid(p_tail);
$$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('2a1', '지움에이'), ('2b1', '지움비'), ('2c1', '지움씨'), ('2d1', '지움디원'), ('2d2', '지움디투'), ('2d3', '지움디쓰리'), ('2f9', '지움운영')) t(tail, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.uid(r.tail), 'board-gone-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (pg_temp.uid(r.tail), 'qa_bgo_' || r.tail);
    insert into public.profiles(user_id, nickname) values (pg_temp.uid(r.tail), r.nick);
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (pg_temp.uid(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.uid('2f9'), 'owner');
  perform pg_temp.ok(exists (select 1 from pg_trigger where tgname = 'board_post_gone' and tgrelid = 'public.posts'::regclass), '0 트리거 있음');
end $$;
update public.feature_flags set enabled = true where key = 'board.enabled';

-- A 의 게시판 글 4개(pA · pB · pC · pD) — 1분에 1개라 사이마다 2분 앞으로
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pA', public.create_board_post('잡담', '지울 글', '이 글은 지워져요') ->> 'id'); end $$;
reset role; select pg_temp.age('2a1');
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pB', public.create_board_post('잡담', '남는 글', '이 글은 남아요') ->> 'id'); end $$;
reset role; select pg_temp.age('2a1');
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pC', public.create_board_post('훈련', '운영이 지울 글', '운영 시험') ->> 'id'); end $$;
reset role; select pg_temp.age('2a1');
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pD', public.create_board_post('장비', '신고될 글', '신고 시험') ->> 'id'); end $$;
reset role;

-- 댓글: pA 에 cB(B) · rC(C 의 답글) · cC(C) · cQ(B, 신고 3명 → 가려짐) · cX(C, 스스로 지움) / pB 에 cB2 / pC 에 cC3 / pD 에 cD
select pg_temp.login(pg_temp.uid('2b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('cB', pg_temp.say(pg_temp.get('pA'), 'B 의 댓글'));
  perform pg_temp.put('cQ', pg_temp.say(pg_temp.get('pA'), 'B 의 신고될 댓글'));
  perform pg_temp.put('cB2', pg_temp.say(pg_temp.get('pB'), '남는 글의 댓글'));
end $$;
reset role;
select pg_temp.login(pg_temp.uid('2c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('rC', pg_temp.say(pg_temp.get('pA'), 'C 의 답글', pg_temp.get('cB')));
  perform pg_temp.put('cC', pg_temp.say(pg_temp.get('pA'), 'C 의 댓글'));
  perform pg_temp.put('cX', pg_temp.say(pg_temp.get('pA'), 'C 가 지울 댓글'));
  perform public.delete_feed_comment(pg_temp.get('cX')::uuid);
  perform pg_temp.put('cC3', pg_temp.say(pg_temp.get('pC'), '운영이 지울 글의 댓글'));
  perform pg_temp.put('cD', pg_temp.say(pg_temp.get('pD'), '신고될 글의 댓글'));
end $$;
reset role;
-- 신고: D1~D3 이 cQ 를(→ 가려짐 · 신고함) · D1 이 cB 를 한 번(열린 신고)
do $$ declare t text; begin
  foreach t in array array['2d1', '2d2', '2d3'] loop
    perform pg_temp.login(pg_temp.uid(t)::text);
    perform public.submit_report('COMMENT', pg_temp.get('cQ')::uuid, '광고', '');
  end loop;
  perform pg_temp.login(pg_temp.uid('2d1')::text);
  perform public.submit_report('COMMENT', pg_temp.get('cB')::uuid, '욕설', '');
  perform pg_temp.login('');
end $$;
do $$ begin
  perform pg_temp.ok(pg_temp.st('cQ') = 'QUARANTINED' and pg_temp.st('cX') = 'AUTHOR_DELETED' and pg_temp.st('cB') = 'ACTIVE' and pg_temp.st('rC') = 'ACTIVE'
                     and (select comment_count = 3 from public.posts where id = pg_temp.get('pA')::uuid), '준비: 댓글 상태 · 댓글 수 3');
  perform pg_temp.put('reports', (select count(*)::text || '/' || count(*) filter (where status = 'OPEN')::text from public.reports
                                   where target_id in (pg_temp.get('cQ')::uuid, pg_temp.get('cB')::uuid)));
  perform pg_temp.put('queue', (select count(*)::text from runningbom_private.review_queue where target_id = pg_temp.get('cQ')::uuid));
  perform pg_temp.ok(pg_temp.get('reports') = '4/4' and pg_temp.get('queue') = '1', '준비: 신고 4줄(열림) · 신고함 1줄');
end $$;

-- ===== 1. 글쓴이가 지움(delete_feed_post) → ACTIVE 댓글 · 답글 함께 AUTHOR_DELETED =====
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.delete_feed_post(pg_temp.get('pA')::uuid), '1 글 지우기');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.st('cB') = 'AUTHOR_DELETED' and pg_temp.st('cC') = 'AUTHOR_DELETED', '1 맨 위 댓글 함께 지워짐');
  perform pg_temp.ok(pg_temp.st('rC') = 'AUTHOR_DELETED', '1 답글 함께 지워짐');
  perform pg_temp.ok((select count(*) = 0 from public.comments where post_id = pg_temp.get('pA')::uuid and status = 'ACTIVE'), '1 그 글에 ACTIVE 댓글 0');
  perform pg_temp.ok(pg_temp.st('cQ') = 'QUARANTINED', '1 신고로 가려진 댓글은 그대로(운영 확인 대기)');
  perform pg_temp.ok(pg_temp.st('cX') = 'AUTHOR_DELETED', '1 스스로 지운 댓글 그대로');
  perform pg_temp.ok((select count(*) = 5 from public.comments where post_id = pg_temp.get('pA')::uuid), '1 댓글 줄은 하나도 안 지움(상태만)');
  perform pg_temp.ok((select comment_count = 0 from public.posts where id = pg_temp.get('pA')::uuid), '1 댓글 수 0');
  perform pg_temp.ok((select count(*)::text || '/' || count(*) filter (where status = 'OPEN')::text from public.reports
                       where target_id in (pg_temp.get('cQ')::uuid, pg_temp.get('cB')::uuid)) = pg_temp.get('reports'), '1 신고 줄 · 상태 그대로');
  perform pg_temp.ok((select count(*)::text from runningbom_private.review_queue where target_id = pg_temp.get('cQ')::uuid) = pg_temp.get('queue'), '1 신고함 줄 그대로');
  perform pg_temp.ok(pg_temp.st('cB2') = 'ACTIVE' and (select comment_count = 1 and status = 'ACTIVE' from public.posts where id = pg_temp.get('pB')::uuid)
                     and pg_temp.st('cC3') = 'ACTIVE' and pg_temp.st('cD') = 'ACTIVE', '1 다른 글 · 그 댓글 그대로');
end $$;
-- 지운 글 댓글은 못 읽음 · 못 씀
select pg_temp.login(pg_temp.uid('2b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select * from public.list_board_comments(%L)', pg_temp.get('pA')), 'NOT_FOUND');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), '지운 글에 댓글'), 'NOT_FOUND');
  perform pg_temp.ok((select count(*) = 0 from public.comments where post_id = pg_temp.get('pA')::uuid and status = 'ACTIVE'), '1 표를 바로 읽어도 ACTIVE 0(내 댓글은 지운 상태로만 보임 — 옛 정책)');
end $$;
reset role;

-- ===== 2. 직접 고치는 길(글쓴이가 posts.status 를 AUTHOR_DELETED 로) =====
select pg_temp.login(pg_temp.uid('2a1')::text); set local role authenticated;
update public.posts set status = 'AUTHOR_DELETED' where id = pg_temp.get('pB')::uuid;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.st('cB2') = 'AUTHOR_DELETED' and (select comment_count = 0 from public.posts where id = pg_temp.get('pB')::uuid),
                     '2 직접 지워도 댓글 함께 · 댓글 수 0');
end $$;

-- ===== 3. 운영이 지움(REMOVED) → 댓글도 REMOVED =====
update public.posts set status = 'REMOVED' where id = pg_temp.get('pC')::uuid;
do $$ begin
  perform pg_temp.ok(pg_temp.st('cC3') = 'REMOVED' and (select comment_count = 0 from public.posts where id = pg_temp.get('pC')::uuid), '3 운영이 지우면 댓글 REMOVED');
end $$;

-- ===== 4. 신고로 가려짐(QUARANTINED)은 지운 것이 아님 → 댓글 그대로 · 그 뒤 운영이 REMOVED 하면 함께 =====
do $$ declare t text; begin
  foreach t in array array['2d1', '2d2', '2d3'] loop
    perform pg_temp.login(pg_temp.uid(t)::text);
    perform public.submit_report('POST', pg_temp.get('pD')::uuid, '광고', '');
  end loop;
  perform pg_temp.login('');
  perform pg_temp.ok((select status = 'QUARANTINED' from public.posts where id = pg_temp.get('pD')::uuid) and pg_temp.st('cD') = 'ACTIVE',
                     '4 신고 3명으로 가려진 글: 댓글 상태 그대로(운영 확인 대기)');
  update public.posts set status = 'REMOVED' where id = pg_temp.get('pD')::uuid;
  perform pg_temp.ok(pg_temp.st('cD') = 'REMOVED', '4 그 뒤 운영이 REMOVED → 댓글도 REMOVED');
end $$;

-- ===== 5. 피드 글은 옛 동작(댓글 그대로) =====
select pg_temp.login(pg_temp.uid('2b1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('feed', public.create_feed_post('피드 글 지움 시험') ->> 'id'); end $$;
reset role;
select pg_temp.login(pg_temp.uid('2c1')::text);
insert into public.comments(post_id, author_id, body) values (pg_temp.get('feed')::uuid, pg_temp.uid('2c1'), '피드 댓글');
select pg_temp.login(pg_temp.uid('2b1')::text); set local role authenticated;
do $$ begin perform public.delete_feed_post(pg_temp.get('feed')::uuid); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'ACTIVE' from public.comments where post_id = pg_temp.get('feed')::uuid), '5 피드 글을 지워도 댓글 상태는 옛 그대로');
  raise notice 'ALL PASS — v2s_board_post_gone';
end $$;

rollback;
