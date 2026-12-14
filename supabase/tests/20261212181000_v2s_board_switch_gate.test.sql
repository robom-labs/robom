-- =====================================================================================
-- v2s_board_switch_gate(⑲ 게시판: 스위치가 꺼지면 표를 바로 읽어도 게시판 글 0) 시험 — 한 덩어리로. 맨 끝이 rollback.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_board_switch_gate'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212181000 까지).
-- 사람(모두 가입 30일): A(글쓴이) · B(회원) · AD(운영) · 손님(anon)
-- 번호: 0 정책 모양 · 1 켜짐: 지금 규칙대로 보임 · 2 꺼짐: 손님 · 회원 · 글쓴이 0, 피드는 그대로, 운영은 보임
--       3 꺼짐에도 SECURITY DEFINER 함수 · 트리거 그대로 · 4 다시 켬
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
create function pg_temp.age(p_tail text) returns void language sql as $$
  update public.posts set created_at = created_at - interval '2 minutes' where author_id = pg_temp.uid(p_tail);
  update public.comments set created_at = created_at - interval '2 minutes' where author_id = pg_temp.uid(p_tail);
$$;
-- 지금 연결(역할)로 표를 바로 읽어 보기: 게시판 글 수 · 피드 글이 보이나
create function pg_temp.board_rows() returns integer language sql as $$
  select count(*)::integer from public.posts where board_cat is not null and author_id = pg_temp.uid('3a1') $$;
create function pg_temp.feed_seen() returns boolean language sql as $$
  select exists (select 1 from public.posts where id = pg_temp.get('feed')::uuid)
     and exists (select 1 from public.public_posts where id = pg_temp.get('feed')::uuid) $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('3a1', '문지기에이'), ('3b1', '문지기비'), ('3f9', '문지기운영')) t(tail, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.uid(r.tail), 'board-gate-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (pg_temp.uid(r.tail), 'qa_bgt_' || r.tail);
    insert into public.profiles(user_id, nickname) values (pg_temp.uid(r.tail), r.nick);
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (pg_temp.uid(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.uid('3f9'), 'owner');

  -- 0. 정책 모양: 제한(RESTRICTIVE) · SELECT · anon, authenticated · 지금 정책 4개 그대로
  perform pg_temp.ok((select permissive = 'RESTRICTIVE' and cmd = 'SELECT' and roles::text[] @> array['anon', 'authenticated'] and cardinality(roles) = 2
                        from pg_policies where schemaname = 'public' and tablename = 'posts' and policyname = 'posts_board_switch_gate'),
                     '0 posts_board_switch_gate = RESTRICTIVE · SELECT · anon, authenticated');
  perform pg_temp.ok((select count(*) = 4 from pg_policies where schemaname = 'public' and tablename = 'posts'
                        and policyname in ('posts_visible_read', 'posts_owner_deleted_receipt', 'posts_own_insert', 'posts_own_update') and permissive = 'PERMISSIVE'),
                     '0 지금 정책 4개 그대로(PERMISSIVE)');
  perform pg_temp.ok((select count(*) = 1 from pg_policies where schemaname = 'public' and tablename = 'posts' and permissive = 'RESTRICTIVE'
                        and policyname <> 'posts_cert_switch_gate'), '0 제한 정책은 이것 하나(⑳ 인증 스위치 posts_cert_switch_gate 는 빼고 셈)');
  perform pg_temp.ok(has_function_privilege('anon', 'runningbom_private.posts_board_gate_open()', 'execute')
                     and has_function_privilege('authenticated', 'runningbom_private.posts_board_gate_open()', 'execute')
                     and (select pronargs = 0 and prorettype = 'boolean'::regtype and prosecdef from pg_proc where oid = 'runningbom_private.posts_board_gate_open()'::regprocedure),
                     '0 정책 도우미: 손님 · 회원 실행 · 인자 없음 · 참/거짓만 · SECURITY DEFINER');
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'runningbom_private'::regnamespace and p.proname like 'board\_%'
                                   and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))),
                     '0 board_* 비공개 도우미는 여전히 밖에서 못 부름');
end $$;

-- ===== 1. 켜짐: 글 만들고 지금 규칙대로 보임 =====
update public.feature_flags set enabled = true where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('3a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('pA', public.create_board_post('잡담', '문지기 시험 글', '게시판 글') ->> 'id');
  perform pg_temp.put('feed', public.create_feed_post('문지기 시험 피드 글') ->> 'id');
end $$;
reset role; select pg_temp.age('3a1');
select pg_temp.login(pg_temp.uid('3a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('pA2', public.create_board_post('훈련', '문지기 시험 둘째 글', '둘째 게시판 글') ->> 'id');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('3b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('cB', public.add_board_comment(pg_temp.get('pA')::uuid, 'B 의 댓글') ->> 'id');
  perform pg_temp.ok(pg_temp.board_rows() = 2 and pg_temp.feed_seen(), '1 켜짐 · 회원: 게시판 글 2 · 피드 글 보임');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 2 and pg_temp.feed_seen(), '1 켜짐 · 손님: 게시판 글 2 · 피드 글 보임');
end $$;
reset role;

-- ===== 2. 꺼짐: 표를 바로 읽어도 게시판 글 0 · 피드는 그대로 · 운영은 보임 =====
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 0, '2 꺼짐 · 손님: 게시판 글 0');
  perform pg_temp.ok((select count(*) = 0 from public.posts where id in (pg_temp.get('pA')::uuid, pg_temp.get('pA2')::uuid)), '2 꺼짐 · 손님: id 로 집어도 0');
  perform pg_temp.ok(pg_temp.feed_seen(), '2 꺼짐 · 손님: 피드 글 그대로(표 · public_posts)');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('3b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 0 and pg_temp.feed_seen(), '2 꺼짐 · 회원: 게시판 글 0 · 피드 글 보임');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('3a1')::text); set local role authenticated;
do $$ declare n integer; begin
  perform pg_temp.ok(pg_temp.board_rows() = 0 and pg_temp.feed_seen(), '2 꺼짐 · 글쓴이도 내 게시판 글 0(운영만 미리 봄) · 피드 글 보임');
  update public.posts set status = 'AUTHOR_DELETED' where id = pg_temp.get('pA2')::uuid;
  get diagnostics n = row_count;
  perform pg_temp.ok(n = 0, '2 꺼짐 · 표를 바로 고치는 길도 0줄');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'ACTIVE' from public.posts where id = pg_temp.get('pA2')::uuid), '2 그 글은 그대로 ACTIVE');
end $$;
select pg_temp.login(pg_temp.uid('3f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 2 and pg_temp.feed_seen(), '2 꺼짐 · 운영: 게시판 글 보임(미리 보기 규칙과 같음)');
end $$;
reset role;

-- ===== 3. 꺼져 있어도 SECURITY DEFINER 함수 · 트리거는 그대로 =====
select pg_temp.login(pg_temp.uid('3b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.list_board()$q$, 'BOARD_OFF');
  perform pg_temp.ok(exists (select 1 from public.list_feed(null, null, null, null, 50) f where f.id = pg_temp.get('feed')::uuid)
                     and not exists (select 1 from public.list_feed(null, null, null, null, 50) f where f.id = pg_temp.get('pA')::uuid), '3 list_feed 그대로(피드 글만)');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('3f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 2 from public.list_board() l where l.id in (pg_temp.get('pA')::uuid, pg_temp.get('pA2')::uuid)), '3 운영 list_board 그대로');
  perform pg_temp.ok((select title = '문지기 시험 글' from public.get_board_post(pg_temp.get('pA')::uuid)), '3 운영 get_board_post 그대로');
end $$;
reset role;
-- 글쓴이가 지우기 함수(SECURITY DEFINER)로 지움 → 되고 · 댓글도 함께(post_gone 트리거) · 댓글 수 0
select pg_temp.login(pg_temp.uid('3a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.delete_feed_post(pg_temp.get('pA')::uuid), '3 꺼짐에도 delete_feed_post 됨');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'AUTHOR_DELETED' and comment_count = 0 from public.posts where id = pg_temp.get('pA')::uuid)
                     and (select status = 'AUTHOR_DELETED' from public.comments where id = pg_temp.get('cB')::uuid), '3 글 · 댓글 함께 지워짐 · 댓글 수 0(트리거 그대로)');
end $$;
-- 신고(SECURITY DEFINER)도 그대로
select pg_temp.login(pg_temp.uid('3b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.submit_report('POST', pg_temp.get('pA2')::uuid, '광고', '') is not null, '3 꺼짐에도 신고 함수 그대로');
end $$;
reset role;

-- ===== 4. 다시 켬 → 지금 규칙대로(지운 글은 안 보임) =====
update public.feature_flags set enabled = true where key = 'board.enabled';
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 1 and pg_temp.feed_seen(), '4 다시 켬 · 손님: 게시판 글 1(지운 글 빼고) · 피드 그대로');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('3a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.board_rows() = 2, '4 다시 켬 · 글쓴이: ACTIVE 1 + 내가 지운 글 영수증 1(옛 정책 그대로)');
  raise notice 'ALL PASS — v2s_board_switch_gate';
end $$;
reset role;

rollback;
