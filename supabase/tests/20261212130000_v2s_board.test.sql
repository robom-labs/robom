-- =====================================================================================
-- v2s_board(⑲ 게시판) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec). 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_board'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212130000 까지).
-- 사람: A1 · B1(가입 30일) · N1(가입 1일 = 새 계정) · M1~M3(가입 5일 = 추천은 셈 · 보류에선 새 계정) · V1~V6(가입 30일 추천하는 사람) · AD(운영) · 손님(anon)
-- 번호: 0 스위치 기본값 · 1 옛 것 그대로 · 2 글쓰기 · 3 목록 · 찾기 · 글(손님) · 4 댓글 · 답글 · 5 추천 · 베스트 · 6 보류
--       7 신고 · 차단 · 8 피드와 따로 · 9 직접 쓰는 길 · 10 고치기 · 막는 말 · 11 권한 · 12 스위치 다시 끔
-- 한 거래 안이라 now() 가 멈춰 있음 → "1분에 1개" 같은 한도는 pg_temp.age() 로 앞 글을 2분 앞으로 옮겨 넘김.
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
-- 관리자 연결에서: 그 사람 글 · 댓글 · 추천을 2분 앞으로(1분 한도 넘기기)
create function pg_temp.age(p_user uuid) returns void language sql as $$
  update public.posts set created_at = created_at - interval '2 minutes' where author_id = p_user;
  update public.comments set created_at = created_at - interval '2 minutes' where author_id = p_user;
  update public.reactions set created_at = created_at - interval '2 minutes' where user_id = p_user;
$$;
create function pg_temp.post(p_cat text, p_title text, p_body text) returns uuid language sql as $$
  select (public.create_board_post(p_cat, p_title, p_body) ->> 'id')::uuid $$;
create function pg_temp.ids(p_cat text default null, p_tab text default 'latest') returns uuid[] language sql as $$
  select coalesce(array_agg(l.id), '{}') from public.list_board(p_cat, p_tab, null, null, 50) l $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values ('0a1', 30, '보드에이원'), ('0b1', 30, '보드비원'), ('0c1', 1, '보드새계정'),
                                 ('0d1', 5, '보드닷원'), ('0d2', 5, '보드닷투'), ('0d3', 5, '보드닷쓰리'),
                                 ('0e1', 30, '보드이원'), ('0e2', 30, '보드이투'), ('0e3', 30, '보드이쓰리'),
                                 ('0e4', 30, '보드이포'), ('0e5', 30, '보드이파이브'), ('0e6', 30, '보드이식스'),
                                 ('0f9', 30, '보드운영')) t(tail, days, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (pg_temp.uid(r.tail), 'board-qa-' || r.tail || '@example.invalid', 'authenticated', 'authenticated', now(), now() - make_interval(days => r.days), now());
    insert into public.member_handles(user_id, handle) values (pg_temp.uid(r.tail), 'qa_brd_' || r.tail);
    insert into public.profiles(user_id, nickname) values (pg_temp.uid(r.tail), r.nick);
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (pg_temp.uid(r.tail), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.uid('0f9'), 'owner');

  -- 0. 스위치 기본값
  perform pg_temp.ok((select not enabled from public.feature_flags where key = 'board.enabled'), '0 board.enabled 기본 꺼짐');
  perform pg_temp.ok((select (payload ->> 'value')::integer = 5 from public.feature_flags where key = 'board.best_min_up') and runningbom_private.board_best_n() = 5,
                     '0 board.best_min_up = 5');
  update public.feature_flags set payload = payload || '{"value":"x"}' where key = 'board.best_min_up';
  perform pg_temp.ok(runningbom_private.board_best_n() = 5, '0 숫자 아님 → 5');
  update public.feature_flags set payload = payload || '{"value":999}' where key = 'board.best_min_up';
  perform pg_temp.ok(runningbom_private.board_best_n() = 100, '0 999 → 위 한도 100');
  update public.feature_flags set payload = payload || '{"value":5}' where key = 'board.best_min_up';

  -- 1. 옛 것 그대로
  perform pg_temp.ok((select count(*) = 0 from public.posts where board_cat is not null or title is not null or up_count <> 0 or comment_count <> 0 or best_at is not null),
                     '1 옛 글 줄: 새 칸 빈 값 · 0');
  perform pg_temp.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name in ('posts', 'comments')
                                   and column_name ~ '(lat|lon|lng|gps|coord|weight|height|birth|email|view)'), '1 새 칸에 위치 · 몸 · 메일 · 조회 수 없음');
  perform pg_temp.ok((select pg_get_constraintdef(c.oid) like '%CHEER%COOL%TOGETHER%CONSISTENT%' from pg_constraint c
                       where c.conrelid = 'public.reactions'::regclass and c.contype = 'c'), '1 reactions 제약 그대로');
end $$;

-- 0. 꺼져 있으면 회원 · 손님 모두 BOARD_OFF, 운영은 미리 봄
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.list_board()$q$, 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.create_board_post('질문', '제목입니다', '본문')$q$, 'BOARD_OFF');
  perform pg_temp.expect_error($q$select public.search_board('제목')$q$, 'BOARD_OFF');
  -- 피드 글은 그대로(옛 함수)
  perform pg_temp.put('feed1', public.create_feed_post('피드 글 하나') ->> 'id');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select public.list_board()$q$, 'BOARD_OFF');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.put('notice1', pg_temp.post('공지', '게시판 안내 하나', '처음 공지')::text);
  perform pg_temp.ok(cardinality(pg_temp.ids()) = 1, '0 꺼져 있어도 운영은 미리 봄(공지 쓰기 · 목록)');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0f9'));
update public.feature_flags set enabled = true where key = 'board.enabled';

-- ===== 2. 글쓰기 =====
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_board_post('질문', '  첫 10km   페이스 질문  ', '처음 10km 를 뛰려는데 페이스를 어떻게 잡나요?');
  perform pg_temp.put('pA', j ->> 'id');
  perform pg_temp.ok((j ->> 'masked')::boolean = false and j ->> 'warning' is null, '2 글쓰기 → id · 가림 없음');
  perform pg_temp.ok((select board_cat = '질문' and title = '첫 10km 페이스 질문' and kind = 'GENERAL' and visibility = 'PUBLIC' and up_count = 0 and comment_count = 0 and best_at is null
                        from public.posts where id = (j ->> 'id')::uuid), '2 말머리 · 제목(빈칸 줄임) · 공개 글');
  perform pg_temp.expect_error($q$select public.create_board_post('질문', '둘째 글 제목', '둘째 본문')$q$, 'POST_RATE_LIMIT');
  perform pg_temp.expect_error($q$select public.create_board_post('부상', '제목입니다', '본문')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_board_post(null, '제목입니다', '본문')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_board_post('잡담', '한', '본문')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.create_board_post(%L, %L, %L)', '잡담', repeat('가', 61), '본문'), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.create_board_post(%L, %L, %L)', '잡담', '긴 본문', repeat('가', 2001)), 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_board_post('잡담', '제목입니다', '   ')$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.create_board_post('공지', '공지 제목', '본문')$q$, 'NOTICE_ADMIN_ONLY');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0a1'));
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_board_post('잡담', '연락 주세요 010-1234-5678', '메일은 runner@example.com 으로');
  perform pg_temp.ok((j ->> 'masked')::boolean and j ->> 'warning' = '연락처는 톡방 안에서만'
                     and (select title !~ '1234-5678' and body !~ 'runner@example' from public.posts where id = (j ->> 'id')::uuid), '2 제목 · 본문 연락처 가림');
  perform pg_temp.put('pA2', j ->> 'id');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0a1'));
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.create_board_post('잡담', '같은 본문 다시', '처음 10km 를 뛰려는데 페이스를 어떻게 잡나요?')$q$, 'POST_DUPLICATE');
end $$;
reset role;
-- 새 계정(가입 1일): 하루 2개까지 · 3번째 거절
select pg_temp.login(pg_temp.uid('0c1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pN', pg_temp.post('훈련', '새 계정 첫 글', '안녕하세요 https://example.com 링크')::text); end $$;
reset role; select pg_temp.age(pg_temp.uid('0c1'));
select pg_temp.login(pg_temp.uid('0c1')::text); set local role authenticated;
do $$ begin perform pg_temp.post('장비', '새 계정 둘째 글', '러닝화 질문'); end $$;
reset role; select pg_temp.age(pg_temp.uid('0c1'));
select pg_temp.login(pg_temp.uid('0c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.create_board_post('대회', '새 계정 셋째 글', '대회 질문')$q$, 'NEW_ACCOUNT_LIMIT');
end $$;
reset role;
-- 소통 규칙 동의 안 한 사람 · 제재 중인 사람
insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at) values (pg_temp.uid('0e6'), 'COMMUNITY_RULES', '2026-10-18', 'REVOKED', now());
select pg_temp.login(pg_temp.uid('0e6')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error($q$select public.create_board_post('잡담', '규칙 동의 없음', '본문')$q$, 'RULES_REQUIRED'); end $$;
reset role;
delete from public.user_consents where user_id = pg_temp.uid('0e6') and action = 'REVOKED';

-- 운영 글 21개(목록 나눠 받기 · 추천 1분 한도 시험용) — 관리자 연결에서 시각을 앞으로
do $$ declare i integer; begin
  perform pg_temp.login(pg_temp.uid('0f9')::text);
  for i in 1..21 loop
    insert into public.posts(author_id, kind, body, visibility, board_cat, title, created_at)
    values (pg_temp.uid('0f9'), 'GENERAL', '운영 시험 글 ' || i, 'PUBLIC', '잡담', '운영 시험 ' || i, now() - make_interval(mins => 100 + i));
  end loop;
end $$;

-- ===== 3. 목록 · 찾기 · 글(손님) =====
select pg_temp.login(''); set local role anon;
do $$ declare r record; n integer; v_last record; begin
  select * into r from public.list_board() limit 1;
  perform pg_temp.ok(r.pinned and r.cat = '공지' and r.id = pg_temp.get('notice1')::uuid, '3 첫 쪽 맨 위 = 공지(고정)');
  perform pg_temp.ok((select count(*) from public.list_board() where pinned) = 1 and (select count(*) from public.list_board() where not pinned) = 20, '3 공지 1 + 20줄');
  perform pg_temp.ok(not exists (select 1 from public.list_board() where author_id is not null or recommended or mine), '3 손님: 사용자 id 빈 값 · 내 것 아님');
  perform pg_temp.ok(not exists (select 1 from public.list_board() where not pinned and cat = '공지'), '3 전체 목록 줄에는 공지 안 섞임');
  select * into r from public.list_board() where not pinned limit 1;
  perform pg_temp.ok(r.author_nickname is not null and r.author_level >= 1, '3 손님도 닉네임 · Lv');
  select l.created_at, l.id into v_last from public.list_board() l where not l.pinned order by l.created_at, l.id limit 1;
  select count(*) into n from public.list_board(null, 'latest', v_last.created_at, v_last.id, 20);
  perform pg_temp.ok(n = 5 and not exists (select 1 from public.list_board(null, 'latest', v_last.created_at, v_last.id, 20) where pinned), '3 더 보기(남은 5줄 · 공지 안 붙음)');
  perform pg_temp.ok((select count(*) from public.list_board('훈련')) = 1 and (select count(*) from public.list_board('공지')) = 1, '3 말머리 거르기');
  perform pg_temp.ok((select count(*) from public.list_board(null, 'best')) = 0, '3 베스트 0개');
  perform pg_temp.ok((select count(*) from public.search_board('10km')) = 1 and (select count(*) from public.search_board('운영 시험')) = 20
                     and (select count(*) from public.search_board('운영 시험', null, null, null, 50)) = 21
                     and (select count(*) from public.search_board('%%')) = 0, '3 제목 찾기(%는 글자로)');
  perform pg_temp.expect_error($q$select public.search_board('가')$q$, 'SEARCH_TOO_SHORT');
  select * into r from public.get_board_post(pg_temp.get('pA')::uuid);
  perform pg_temp.ok(r.title = '첫 10km 페이스 질문' and r.body like '처음 10km%' and r.author_id is null and r.link_ok, '3 글 하나(손님 · 오래된 계정 = 링크 됨)');
  select * into r from public.get_board_post(pg_temp.get('pN')::uuid);
  perform pg_temp.ok(not r.link_ok, '3 새 계정 글 = 링크는 글자로만(link_ok false)');
  perform pg_temp.expect_error(format('select public.get_board_post(%L)', pg_temp.get('feed1')), 'NOT_FOUND');
  perform pg_temp.expect_error($q$select public.create_board_post('잡담', '손님 글', '본문')$q$, '42501');
  perform pg_temp.expect_error(format('select public.recommend_post(%L)', pg_temp.get('pA')), '42501');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from pg_proc p, unnest(p.proargnames) a where p.pronamespace = 'public'::regnamespace
                                   and p.proname in ('list_board', 'search_board', 'get_board_post', 'list_board_comments') and a ~ '(email|phone|lat|lon)'),
                     '3 손님 읽기 함수 칸에 메일 · 전화 · 위치 없음');
end $$;

-- ===== 4. 댓글 · 답글 =====
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.add_board_comment(pg_temp.get('pA')::uuid, '천천히 시작하세요');
  perform pg_temp.put('c1', j ->> 'id');
  perform pg_temp.ok(j ->> 'parent_id' is null, '4 댓글');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), repeat('가', 501)), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('feed1'), '피드 글엔 게시판 댓글 안 됨'), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0b1')); select pg_temp.age(pg_temp.uid('0b1'));   -- 줄 순서를 정하려고 4분 앞으로
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.add_board_comment(pg_temp.get('pA')::uuid, '@보드비원 고마워요', pg_temp.get('c1')::uuid);
  perform pg_temp.put('r1', j ->> 'id');
  perform pg_temp.ok((j ->> 'parent_id')::uuid = pg_temp.get('c1')::uuid, '4 답글 → 맨 위 댓글');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0a1'));
select pg_temp.login(pg_temp.uid('0e1')::text); set local role authenticated;
do $$ declare j jsonb; r record; begin
  j := public.add_board_comment(pg_temp.get('pA')::uuid, '답글의 답글', pg_temp.get('r1')::uuid);
  perform pg_temp.ok((j ->> 'parent_id')::uuid = pg_temp.get('c1')::uuid, '4 답글의 답글 → 같은 맨 위 댓글(1단)');
  perform public.add_board_comment(pg_temp.get('pA')::uuid, '두 번째 맨 위 댓글');
  perform pg_temp.ok((select comment_count from public.posts where id = pg_temp.get('pA')::uuid) = 4, '4 comment_count = 4');
  perform pg_temp.ok((select array_agg(l.body order by ord) = array['천천히 시작하세요', '@보드비원 고마워요', '답글의 답글', '두 번째 맨 위 댓글']
                        from public.list_board_comments(pg_temp.get('pA')::uuid) with ordinality l(id, post_id, parent_id, author_id, author_nickname, author_color, author_level, body, created_at, edited_at, deleted, is_post_author, mine, link_ok, ord)),
                     '4 줄 순서 = 맨 위 → 그 답글 → 다음 맨 위');
  select * into r from public.list_board_comments(pg_temp.get('pA')::uuid) l where l.id = pg_temp.get('r1')::uuid;
  perform pg_temp.ok(r.is_post_author and not r.mine and r.author_id = pg_temp.uid('0a1'), '4 글쓴이 딱지 · 회원에게는 글쓴이 id(차단용)');
end $$;
reset role;
-- 답글 달린 댓글 지우기 → 자리만
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ declare r record; begin
  perform public.delete_feed_comment(pg_temp.get('c1')::uuid);
  select * into r from public.list_board_comments(pg_temp.get('pA')::uuid) l where l.id = pg_temp.get('c1')::uuid;
  perform pg_temp.ok(r.deleted and r.body is null and r.author_id is null and r.author_nickname is null, '4 답글 달린 댓글 지움 → "지운 댓글" 자리만');
  perform pg_temp.ok((select count(*) from public.list_board_comments(pg_temp.get('pA')::uuid)) = 4
                     and (select comment_count from public.posts where id = pg_temp.get('pA')::uuid) = 3, '4 답글은 그대로 · comment_count 3');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L, %L)', pg_temp.get('pA'), '지운 댓글에 답글', pg_temp.get('c1')), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select count(*) from public.list_board_comments(pg_temp.get('pA')::uuid) where author_id is not null) = 0
                     and (select count(*) from public.list_board_comments(pg_temp.get('pA')::uuid) where author_nickname is not null) = 3, '4 손님: 댓글 읽기 · 사용자 id 없음');
  perform pg_temp.ok((select count(*) from public.list_board_comments(pg_temp.get('pA')::uuid, null, null, 1)) = 3, '4 맨 위 1개씩 = 지운 자리 + 답글 2');
end $$;
reset role;
-- 새 계정 댓글 하루 20개
do $$ declare i integer; begin
  perform pg_temp.login(pg_temp.uid('0c1')::text);
  for i in 1..20 loop
    insert into public.comments(post_id, author_id, body, created_at) values (pg_temp.get('pA2')::uuid, pg_temp.uid('0c1'), '새 계정 댓글 ' || i, now() - interval '2 minutes');
  end loop;
end $$;
select pg_temp.login(pg_temp.uid('0c1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), '21번째'), 'NEW_ACCOUNT_LIMIT');
  perform pg_temp.ok(public.add_feed_comment(pg_temp.get('feed1')::uuid, '피드 댓글은 그대로') ? 'id', '4 피드 댓글은 새 한도와 상관없음');
end $$;
reset role;

-- ===== 5. 추천 · 베스트 =====
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.recommend_post(%L)', pg_temp.get('pA')), 'OWN_POST');
end $$;
reset role;
-- V1~V4 + 새 계정 N1: 추천 수 5 · 세는 추천 4 → 베스트 아님
do $$ declare t text; j jsonb; begin
  foreach t in array array['0e1', '0e2', '0e3', '0e4', '0c1'] loop
    perform pg_temp.login(pg_temp.uid(t)::text);
    set local role authenticated;
    j := public.recommend_post(pg_temp.get('pA')::uuid);
    reset role;
  end loop;
  perform pg_temp.ok((j ->> 'up_count')::integer = 5 and not (j ->> 'best')::boolean, '5 추천 5(새 계정 1 포함) → 세는 추천 4 = 베스트 아님');
end $$;
select pg_temp.login(pg_temp.uid('0e1')::text); set local role authenticated;
do $$ declare j jsonb; r record; begin
  j := public.recommend_post(pg_temp.get('pA')::uuid);   -- 두 번 눌러도 1
  perform pg_temp.ok((j ->> 'up_count')::integer = 5 and (j ->> 'recommended')::boolean, '5 같은 사람 두 번 → 그대로 5');
  select * into r from public.get_board_post(pg_temp.get('pA')::uuid);
  perform pg_temp.ok(r.recommended and r.up_count = 5, '5 글 화면: 내가 누름 · 5');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0e5')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.recommend_post(pg_temp.get('pA')::uuid);
  perform pg_temp.ok((j ->> 'up_count')::integer = 6 and (j ->> 'best')::boolean, '5 세는 추천 5번째 → 베스트');
  perform pg_temp.ok((select best_at is not null from public.posts where id = pg_temp.get('pA')::uuid), '5 best_at 생김');
  perform pg_temp.ok(pg_temp.get('pA')::uuid = any(pg_temp.ids(null, 'best')), '5 베스트 탭에 보임');
end $$;
reset role;
-- 취소: 세는 추천 5 → 4 → 3(= N−2, 그대로) → 2(< N−2, 내림)
do $$ declare t text; j jsonb; begin
  foreach t in array array['0e5', '0e4'] loop
    perform pg_temp.login(pg_temp.uid(t)::text); set local role authenticated;
    j := public.recommend_post(pg_temp.get('pA')::uuid, false);
    reset role;
  end loop;
  perform pg_temp.ok((j ->> 'best')::boolean and (j ->> 'up_count')::integer = 4 and not (j ->> 'recommended')::boolean, '5 취소 두 번(세는 3 = N−2) → 베스트 그대로');
  perform pg_temp.login(pg_temp.uid('0e3')::text); set local role authenticated;
  j := public.recommend_post(pg_temp.get('pA')::uuid, false);
  reset role;
  perform pg_temp.ok(not (j ->> 'best')::boolean and (j ->> 'up_count')::integer = 3, '5 세는 2(< N−2) → 베스트 내림');
end $$;
-- 문턱 바꾸기: N = 3 이면 다음 추천에서 다시 베스트
update public.feature_flags set payload = payload || '{"value":3}' where key = 'board.best_min_up';
select pg_temp.login(pg_temp.uid('0e3')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.recommend_post(pg_temp.get('pA')::uuid) ->> 'best')::boolean, '5 board.best_min_up 3 → 세는 3 = 베스트');
end $$;
reset role;
update public.feature_flags set payload = payload || '{"value":5}' where key = 'board.best_min_up';
-- 올린 지 7일 지난 글: 추천은 되지만 베스트에 안 셈
update public.posts set created_at = now() - interval '8 days' where id = pg_temp.get('pA2')::uuid;
do $$ declare t text; j jsonb; begin
  foreach t in array array['0e1', '0e2', '0e3', '0e4', '0e5'] loop
    perform pg_temp.login(pg_temp.uid(t)::text); set local role authenticated;
    j := public.recommend_post(pg_temp.get('pA2')::uuid);
    reset role;
  end loop;
  perform pg_temp.ok((j ->> 'up_count')::integer = 5 and not (j ->> 'best')::boolean, '5 올린 지 7일 지난 글 → 추천 5 여도 베스트 아님');
end $$;
-- 추천 1분 20개(V6: 운영 글 20개 직접 + 21번째 함수)
do $$ declare p record; n integer := 0; begin
  perform pg_temp.login(pg_temp.uid('0e6')::text);
  for p in select id from public.posts where author_id = pg_temp.uid('0f9') and title like '운영 시험 %' order by created_at desc limit 20 loop
    insert into public.reactions(post_id, user_id, kind) values (p.id, pg_temp.uid('0e6'), 'CHEER');
    n := n + 1;
  end loop;
  perform pg_temp.ok(n = 20, '5 추천 20개 통과');
end $$;
select pg_temp.login(pg_temp.uid('0e6')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.recommend_post(%L)', (select id from public.posts where author_id = pg_temp.uid('0f9') and title like '운영 시험 %' order by created_at limit 1)), 'RECOMMEND_RATE_LIMIT');
end $$;
reset role;
select pg_temp.age(pg_temp.uid('0e6'));

-- ===== 6. 보류(세는 추천 중 가입 7일 안 계정이 절반 넘음) =====
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pB', pg_temp.post('대회', '서울 마라톤 후기', '좋았어요')::text); end $$;
reset role;
do $$ declare t text; j jsonb; begin
  foreach t in array array['0d1', '0d2', '0d3', '0e1', '0e2'] loop
    perform pg_temp.login(pg_temp.uid(t)::text); set local role authenticated;
    j := public.recommend_post(pg_temp.get('pB')::uuid);
    reset role;
  end loop;
  perform pg_temp.ok((j ->> 'up_count')::integer = 5 and not (j ->> 'best')::boolean, '6 세는 5 중 가입 5일 계정 3 → 베스트 보류');
  perform pg_temp.ok((select state = 'HOLD' from runningbom_private.board_best_state where post_id = pg_temp.get('pB')::uuid)
                     and exists (select 1 from runningbom_private.review_queue where target_type = 'BOARD_BEST' and target_id = pg_temp.get('pB')::uuid), '6 보류 → 신고함 BOARD_BEST');
end $$;
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.admin_board_best(%L, %L)', pg_temp.get('pB'), 'approve'), 'ADMIN_REQUIRED'); end $$;
reset role;
select pg_temp.login(pg_temp.uid('0f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.admin_board_best(pg_temp.get('pB')::uuid, 'approve') ->> 'best')::boolean, '6 운영 승인 → 베스트');
  perform pg_temp.ok(not exists (select 1 from public.admin_review_queue(200) q where q.target_type = 'BOARD_BEST'), '6 신고함에서 빠짐');
end $$;
reset role;
-- 오래된 계정 추천이 더 와서 절반 아래로 → 저절로 풀림(새 글)
select pg_temp.age(pg_temp.uid('0b1'));
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('pB2', pg_temp.post('장비', '러닝화 추천해요', '가벼운 신발')::text); end $$;
reset role;
do $$ declare t text; j jsonb; begin
  foreach t in array array['0d1', '0d2', '0d3', '0e1', '0e2', '0e3', '0e4'] loop
    perform pg_temp.login(pg_temp.uid(t)::text); set local role authenticated;
    j := public.recommend_post(pg_temp.get('pB2')::uuid);
    reset role;
  end loop;
  perform pg_temp.ok((j ->> 'best')::boolean and not exists (select 1 from runningbom_private.board_best_state where post_id = pg_temp.get('pB2')::uuid)
                     and not exists (select 1 from runningbom_private.review_queue where target_type = 'BOARD_BEST' and target_id = pg_temp.get('pB2')::uuid),
                     '6 세는 7 중 새 계정 3(절반 아래) → 보류 풀리고 베스트');
end $$;
-- 운영이 내림 → 추천이 더 와도 다시 안 올라감
select pg_temp.login(pg_temp.uid('0f9')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(not (public.admin_board_best(pg_temp.get('pB2')::uuid, 'demote') ->> 'best')::boolean, '6 운영이 내림'); end $$;
reset role;
select pg_temp.login(pg_temp.uid('0e5')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(not (public.recommend_post(pg_temp.get('pB2')::uuid) ->> 'best')::boolean, '6 내린 글은 추천이 와도 그대로'); end $$;
reset role;

-- ===== 7. 신고 · 차단 =====
-- 한 사람 신고 → 그 사람에게만 바로 안 보임
select pg_temp.login(pg_temp.uid('0e1')::text); set local role authenticated;
do $$ begin
  perform public.submit_report('POST', pg_temp.get('pB')::uuid, '광고 · 도배', '');
  perform pg_temp.ok(not (pg_temp.get('pB')::uuid = any(pg_temp.ids())) and not (pg_temp.get('pB')::uuid = any(pg_temp.ids(null, 'best'))), '7 내가 신고한 글 → 나에게 안 보임');
  perform pg_temp.expect_error(format('select public.get_board_post(%L)', pg_temp.get('pB')), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0e2')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.get('pB')::uuid = any(pg_temp.ids(null, 'best')), '7 다른 사람에겐 그대로');
  perform public.submit_report('POST', pg_temp.get('pB')::uuid, '욕설 · 비방', '');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0e3')::text); set local role authenticated;
do $$ begin perform public.submit_report('POST', pg_temp.get('pB')::uuid, '기타', ''); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'QUARANTINED' and best_at is null from public.posts where id = pg_temp.get('pB')::uuid), '7 서로 다른 3명 신고 → 가려짐 · 베스트 내림');
end $$;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok(not (pg_temp.get('pB')::uuid = any(pg_temp.ids())) and not (pg_temp.get('pB')::uuid = any(pg_temp.ids(null, 'best'))), '7 가려진 글 → 목록 · 베스트 0');
end $$;
reset role;
-- 댓글 신고 → 나에게 안 보임
select pg_temp.login(pg_temp.uid('0e2')::text); set local role authenticated;
do $$ declare v uuid; begin
  select l.id into v from public.list_board_comments(pg_temp.get('pA')::uuid) l where l.body = '두 번째 맨 위 댓글';
  perform public.submit_report('COMMENT', v, '기타', '');
  perform pg_temp.ok(not exists (select 1 from public.list_board_comments(pg_temp.get('pA')::uuid) l where l.id = v), '7 내가 신고한 댓글 → 나에게 안 보임');
end $$;
reset role;
-- 차단: A1 이 B1 을 막음 → 서로 글 · 댓글 안 보임, 손님 · 다른 사람은 그대로
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ begin
  insert into public.blocks(blocker_id, blocked_id) values (pg_temp.uid('0a1'), pg_temp.uid('0b1'));
  perform pg_temp.ok(not exists (select 1 from public.list_board() where author_nickname = '보드비원')
                     and not exists (select 1 from public.search_board('러닝화') where author_nickname = '보드비원'), '7 차단 → 그 사람 글 안 보임(A1)');
  perform pg_temp.expect_error(format('select public.get_board_post(%L)', pg_temp.get('pB2')), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.list_board() where author_nickname = '보드에이원'), '7 차단 → 서로 안 보임(B1)');
  perform pg_temp.expect_error(format('select public.recommend_post(%L)', pg_temp.get('pA')), 'NOT_FOUND');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), '막힌 사이'), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok(exists (select 1 from public.list_board() where author_nickname = '보드비원') and exists (select 1 from public.list_board() where author_nickname = '보드에이원'), '7 손님은 둘 다 봄');
end $$;
reset role;
delete from public.blocks where blocker_id = pg_temp.uid('0a1');

-- ===== 8. 피드와 따로 =====
select pg_temp.login(pg_temp.uid('0e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from public.list_feed('all', null, null, null, 50) f join public.posts p on p.id = f.id where p.board_cat is not null)
                     and exists (select 1 from public.list_feed('all', null, null, null, 50) f where f.id = pg_temp.get('feed1')::uuid), '8 피드 목록에 게시판 글 0 · 피드 글은 그대로');
  perform pg_temp.ok(not exists (select 1 from public.public_posts v join public.posts p on p.id = v.id where p.board_cat is not null)
                     and exists (select 1 from public.public_posts where id = pg_temp.get('feed1')::uuid), '8 public_posts 에도 게시판 글 0');
  perform pg_temp.ok((public.cheer_post(pg_temp.get('feed1')::uuid) ->> 'cheered')::boolean, '8 피드 응원은 그대로(cheer_post)');
end $$;
reset role;

-- ===== 9. 직접 쓰는 길(앱 0.23.8 · 표 권한) =====
select pg_temp.login(pg_temp.uid('0e4')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format($q$insert into public.posts(author_id, kind, body, visibility, board_cat, title) values (%L, 'GENERAL', '직접 글', 'PUBLIC', '잡담', '직접 제목')$q$, pg_temp.uid('0e4')), '42501');
  perform pg_temp.expect_error(format($q$update public.posts set best_at = now() where id = %L$q$, pg_temp.get('pA')), '42501');
  perform pg_temp.expect_error(format($q$insert into public.reactions(post_id, user_id, kind) values (%L, %L, 'COOL')$q$, pg_temp.get('pN'), pg_temp.uid('0e4')), 'INVALID_INPUT');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format($q$insert into public.reactions(post_id, user_id, kind) values (%L, %L, 'CHEER')$q$, pg_temp.get('pA'), pg_temp.uid('0a1')), 'OWN_POST');
  -- cheer_post 로 게시판 글을 눌러도 같은 규칙(내 글 거절)
  perform pg_temp.expect_error(format('select public.cheer_post(%L)', pg_temp.get('pA')), 'OWN_POST');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0e4')::text); set local role authenticated;
do $$ begin
  insert into public.reactions(post_id, user_id, kind) values (pg_temp.get('pN')::uuid, pg_temp.uid('0e4'), 'CHEER');
  perform pg_temp.ok((select up_count from public.posts where id = pg_temp.get('pN')::uuid) = 1, '9 직접 누른 추천도 수에 바로');
  delete from public.reactions where post_id = pg_temp.get('pN')::uuid and user_id = pg_temp.uid('0e4');
  perform pg_temp.ok((select up_count from public.posts where id = pg_temp.get('pN')::uuid) = 0, '9 직접 지운 추천도 수에 바로');
end $$;
reset role;

-- ===== 10. 고치기 · 막는 말 =====
select pg_temp.login(pg_temp.uid('0f9')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(public.admin_board_banned_words(array['나쁜 말', 'BadWord'], '{}') = array['badword', '나쁜말'], '10 막는 말 더하기(줄인 꼴)');
end $$;
reset role;
select pg_temp.login(pg_temp.uid('0b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.admin_board_banned_words(array['x'])$q$, 'ADMIN_REQUIRED');
  perform pg_temp.expect_error($q$select * from runningbom_private.board_banned_words$q$, '42501');
  perform pg_temp.ok(public.board_text_ok('괜찮은 제목', '괜찮은 본문') = '{"ok": true, "field": null}'::jsonb
                     and public.board_text_ok('나 쁜-말 제목', '본문') = '{"ok": false, "field": "title"}'::jsonb
                     and public.board_text_ok('제목', 'this is BAD.WORD') = '{"ok": false, "field": "body"}'::jsonb, '10 미리 보기(빈칸 · 기호 · 대소문자 무시)');
  perform pg_temp.expect_error($q$select public.create_board_post('잡담', '나쁜말 들어감', '본문')$q$, 'BANNED_WORD');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pN'), '나.쁜.말'), 'BANNED_WORD');
  perform pg_temp.expect_error(format('select public.update_board_post(%L, null, null, %L)', pg_temp.get('pB2'), 'badword 고침'), 'BANNED_WORD');
  perform pg_temp.expect_error(format($q$update public.posts set body = '직접 고침 나쁜말' where id = %L$q$, pg_temp.get('pB2')), 'BANNED_WORD');
  perform pg_temp.expect_error(format($q$insert into public.comments(post_id, author_id, body) values (%L, %L, '직접 댓글 badword')$q$, pg_temp.get('pN'), pg_temp.uid('0b1')), 'BANNED_WORD');
  perform pg_temp.put('upd', public.update_board_post(pg_temp.get('pB2')::uuid, '잡담', '러닝화 추천 고침', null)::text);
  perform pg_temp.ok((pg_temp.get('upd')::jsonb ->> 'masked')::boolean = false
                     and (select board_cat = '잡담' and title = '러닝화 추천 고침' and body = '가벼운 신발' and edited_at is not null from public.posts where id = pg_temp.get('pB2')::uuid),
                     '10 내 글 고치기(빈 값 = 그대로)');
  perform pg_temp.expect_error(format('select public.update_board_post(%L, null, %L)', pg_temp.get('pA'), '남의 글 고침'), 'NOT_FOUND');
  perform pg_temp.expect_error(format('select public.update_board_post(%L, %L)', pg_temp.get('pB2'), '공지'), 'NOTICE_ADMIN_ONLY');
  perform pg_temp.ok(public.delete_feed_post(pg_temp.get('pB2')::uuid), '10 지우기는 옛 delete_feed_post');
  perform pg_temp.ok(not (pg_temp.get('pB2')::uuid = any(pg_temp.ids())), '10 지운 글 목록에서 빠짐');
end $$;
reset role;
-- 피드 글에는 막는 말 안 봄(옛 동작)
select pg_temp.login(pg_temp.uid('0e2')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(public.create_feed_post('피드는 나쁜말 거름 없음') ? 'id', '10 피드 글은 막는 말과 상관없음(옛 동작)'); end $$;
reset role;

-- ===== 11. 권한 =====
do $$ declare f text; begin
  foreach f in array array['list_board(text,text,timestamptz,uuid,integer)', 'search_board(text,text,timestamptz,uuid,integer)', 'get_board_post(uuid)',
                           'list_board_comments(uuid,timestamptz,uuid,integer)'] loop
    perform pg_temp.ok(has_function_privilege('anon', 'public.' || f, 'execute') and has_function_privilege('authenticated', 'public.' || f, 'execute'), '11 손님 · 회원 읽기 ' || f);
  end loop;
  foreach f in array array['create_board_post(text,text,text)', 'update_board_post(uuid,text,text,text)', 'add_board_comment(uuid,text,uuid)', 'recommend_post(uuid,boolean)',
                           'board_text_ok(text,text)', 'admin_board_best(uuid,text)', 'admin_board_banned_words(text[],text[])'] loop
    perform pg_temp.ok(not has_function_privilege('anon', 'public.' || f, 'execute') and has_function_privilege('authenticated', 'public.' || f, 'execute'), '11 회원만 ' || f);
  end loop;
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'runningbom_private'::regnamespace and p.proname like 'board\_%'
                                   and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))),
                     '11 비공개 도우미는 밖에서 못 부름');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.board_best_state', 'select')
                     and not has_column_privilege('authenticated', 'public.posts', 'board_cat', 'insert')
                     and not has_column_privilege('authenticated', 'public.posts', 'up_count', 'update')
                     and not has_column_privilege('authenticated', 'public.comments', 'parent_id', 'insert'), '11 새 칸 · 표 직접 쓰기 권한 없음');
end $$;

-- ===== 12. 스위치 다시 끔 = 회원 · 손님 BOARD_OFF =====
update public.feature_flags set enabled = false where key = 'board.enabled';
select pg_temp.login(pg_temp.uid('0e1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.recommend_post(%L)', pg_temp.get('pN')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.list_board_comments(%L)', pg_temp.get('pA')), 'BOARD_OFF');
  perform pg_temp.expect_error(format('select public.add_board_comment(%L, %L)', pg_temp.get('pA'), '꺼짐'), 'BOARD_OFF');
  perform pg_temp.expect_error(format($q$insert into public.comments(post_id, author_id, body) values (%L, %L, '꺼짐 직접')$q$, pg_temp.get('pA'), pg_temp.uid('0e1')), 'BOARD_OFF');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin perform pg_temp.expect_error(format('select public.get_board_post(%L)', pg_temp.get('pA')), 'BOARD_OFF'); end $$;
reset role;

do $$ begin raise notice 'ALL PASS — v2s_board'; end $$;
rollback;
