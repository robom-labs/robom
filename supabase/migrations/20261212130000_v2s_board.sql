-- v2s ⑲ 게시판(피드와 따로 · 제목이 있는 글) — 더하기만. 새 글 표를 만들지 않고 지금 posts · comments · reactions · reports · blocks 위에 얹는다.
--
-- 더하는 것
--   posts    새 칸 5: board_cat(빈 값 = 피드 글 · 질문/잡담/훈련/장비/대회/공지) · title(2~60) · up_count(0) · comment_count(0) · best_at
--   comments 새 칸 1: parent_id(답글 1단 — 서버가 늘 맨 위 댓글로 붙임)
--   새 비공개 표 2(밖에서 못 읽음): runningbom_private.board_banned_words(막는 말 · 운영만) · runningbom_private.board_best_state(베스트 보류 · 운영 결정)
--   스위치 2(feature_flags): board.enabled(꺼짐 = 게시판 함수가 BOARD_OFF · 운영만 미리 봄) · board.best_min_up(payload value 5 · 켜기와 상관없이 값을 씀)
--   함수 8(public): list_board · get_board_post · list_board_comments · search_board(손님도) · create_board_post · update_board_post · add_board_comment · recommend_post
--   + board_text_ok(쓰기 전 막는 말 미리 보기) · admin_board_best · admin_board_banned_words(운영)
--   지키미(트리거): 추천(reactions) · 댓글(comments) · 막는 말(posts · comments) · 숫자 맞추기 · 가려지면 베스트 내림
--   list_feed · public_posts: board_cat 이 빈 글만(게시판 글이 피드에 안 섞임). 나머지 모양 · 이름 · 순서 그대로.
-- 그대로 쓰는 것: 지우기 delete_feed_post · delete_feed_comment · 신고 submit_report(서로 다른 3명 → 저절로 가림) · 차단 blocks(can_view_user)
--   · 연락처 가림 zz_mask_contacts · 도배 막기 guard_social_insert · 소통 규칙 동의 · 제재(meet_sanction_guard).
-- 서버에 두지 않는 것: 위치 · 몸 자료(새 칸 없음). 조회 수도 세지 않음.
-- 되돌리기: supabase/rollback/20261212130000_v2s_board_down.sql (자료는 지우지 않음)
begin;

-- 0. 스위치 ------------------------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('board.enabled', false, '{"note":"꺼짐 = 게시판 함수 전부 BOARD_OFF(운영 계정만 미리 봄) · 화면은 메뉴 · 주소에서 숨김"}'),
  ('board.best_min_up', false, '{"value":5,"note":"베스트 문턱 N(2~100). 켜기와 상관없이 value 를 씀. 하루 새 글 100 넘으면 10 · 500 넘으면 20(총괄이 바꿈)"}')
on conflict (key) do nothing;

-- 1. 새 칸 ------------------------------------------------------------------------------------------------
alter table public.posts
  add column if not exists board_cat text constraint posts_board_cat_check
    check (board_cat is null or board_cat in ('질문', '잡담', '훈련', '장비', '대회', '공지')),
  add column if not exists title text constraint posts_board_title_check
    check (title is null or char_length(title) between 2 and 60),
  add column if not exists up_count integer not null default 0,
  add column if not exists comment_count integer not null default 0,
  add column if not exists best_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'posts_board_shape_check' and conrelid = 'public.posts'::regclass) then
    -- 게시판 글 = 말머리 + 제목 둘 다, 피드 글 = 둘 다 빈 값. 옛 줄은 전부 빈 값이라 그대로 통과.
    alter table public.posts add constraint posts_board_shape_check check ((board_cat is null) = (title is null));
  end if;
end $$;
create index if not exists posts_board_list_idx on public.posts(created_at desc, id desc) where board_cat is not null and status = 'ACTIVE';
create index if not exists posts_board_best_idx on public.posts(best_at desc, id desc) where best_at is not null;

alter table public.comments
  add column if not exists parent_id uuid references public.comments(id) on delete set null;
create index if not exists comments_parent_idx on public.comments(parent_id) where parent_id is not null;

-- 2. 비공개 표 ---------------------------------------------------------------------------------------------
-- 막는 말(운영만 읽고 씀). 낱말은 board_norm 으로 줄인 꼴(소문자 · 빈칸 · 기호 뺌)로 둠.
create table if not exists runningbom_private.board_banned_words (
  word text primary key check (char_length(word) between 1 and 40),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table runningbom_private.board_banned_words enable row level security;
revoke all on runningbom_private.board_banned_words from public, anon, authenticated;

-- 베스트 보류 · 운영 결정. HOLD = 새 계정 추천이 절반 넘어 미룸(운영이 봄) · APPROVED = 운영이 올려도 된다고 함 · DEMOTED = 운영이 내림(다시 안 올라감).
create table if not exists runningbom_private.board_best_state (
  post_id uuid primary key references public.posts(id) on delete cascade,
  state text not null check (state in ('HOLD', 'APPROVED', 'DEMOTED')),
  decided_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table runningbom_private.board_best_state enable row level security;
revoke all on runningbom_private.board_best_state from public, anon, authenticated;

-- 3. 도우미(전부 runningbom_private · 밖에서 못 부름) ------------------------------------------------------------
-- 정해 둔 한도(62-6 표). 바꾸려면 이 함수만.
create or replace function runningbom_private.board_limit(p_key text) returns integer
language sql immutable set search_path = '' as $$
  select case p_key
    when 'post_per_min' then 1 when 'post_per_day' then 10
    when 'new_post_per_day' then 2 when 'new_comment_per_day' then 20
    when 'comment_per_min' then 10 when 'recommend_per_min' then 20
    when 'new_days' then 7 when 'count_min_days' then 3 when 'best_window_days' then 7 when 'demote_margin' then 2
    when 'page' then 20 when 'page_max' then 50 when 'comments_page' then 50 when 'comments_page_max' then 100 end
$$;

create or replace function runningbom_private.board_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('board.enabled') or (auth.uid() is not null and public.is_admin());
$$;

create or replace function runningbom_private.board_require_on() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not runningbom_private.board_on() then perform runningbom_private.fail('BOARD_OFF', '게시판 준비 중'); end if;
end $$;

create or replace function runningbom_private.board_best_n() returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select least(100, greatest(2, (f.payload ->> 'value')::integer)) from public.feature_flags f
                    where f.key = 'board.best_min_up' and f.payload ->> 'value' ~ '^\d{1,3}$'), 5);
$$;

-- 가입한 때(auth.users) 기준 계정 나이.
create or replace function runningbom_private.board_joined(p_user uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select u.created_at from auth.users u where u.id = p_user;
$$;
create or replace function runningbom_private.board_is_new(p_user uuid, p_at timestamptz default now()) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(runningbom_private.board_joined(p_user) > p_at - make_interval(days => runningbom_private.board_limit('new_days')), true);
$$;
-- 링크를 눌러지게 보여도 되나(글을 쓸 때 가입 7일이 지난 계정).
create or replace function runningbom_private.board_link_ok(p_user uuid, p_at timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select not runningbom_private.board_is_new(p_user, p_at);
$$;

-- 막는 말 비교용: 소문자 · 빈칸 · 기호 · 숫자 사이 끼운 것 뺌.
create or replace function runningbom_private.board_norm(p text) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(coalesce(p, ''), '[[:space:][:punct:]·ㆍ‧•_]+', '', 'g'));
$$;
create or replace function runningbom_private.board_has_banned(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p is not null and exists (select 1 from runningbom_private.board_banned_words w
                                    where position(w.word in runningbom_private.board_norm(p)) > 0);
$$;
create or replace function runningbom_private.board_check_text(p_title text, p_body text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if runningbom_private.board_has_banned(p_title) or runningbom_private.board_has_banned(p_body) then
    perform runningbom_private.fail('BANNED_WORD', '다시 써 주세요');
  end if;
end $$;

-- 내가 볼 수 있는 글쓴이 · 내가 신고하지 않은 것(신고한 글 · 댓글은 나에게 바로 안 보임).
create or replace function runningbom_private.board_seen(p_author uuid, p_type text, p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_view_user(p_author)
     and (auth.uid() is null or not exists (select 1 from public.reports r
            where r.reporter_id = auth.uid() and r.target_type = p_type and r.target_id = p_id));
$$;

-- 회원 확인(추천용 — 소통 규칙 동의는 글 · 댓글 쓸 때만 봄).
create or replace function runningbom_private.board_member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where user_id = v_uid) then perform runningbom_private.fail('PROFILE_REQUIRED', '가입 마무리 필요'); end if;
  if runningbom_private.is_sanctioned(v_uid) then perform runningbom_private.fail('SANCTIONED', '이용 제한 중'); end if;
  return v_uid;
end $$;

-- 줄 모양 하나(목록 · 찾기 · 글). 손님에게는 사용자 id 를 안 줌(빈 값). 메일 · 위치 칸 없음.
create or replace function runningbom_private.board_rows(p_ids uuid[], p_pinned boolean)
returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.board_cat, p.title,
         case when auth.uid() is null then null else p.author_id end,
         pr.nickname, pr.avatar_color, runningbom_private.level_for(p.author_id),
         p.created_at, p.edited_at, p.up_count, p.comment_count, p.best_at, coalesce(p_pinned, false),
         auth.uid() is not null and exists (select 1 from public.reactions r where r.post_id = p.id and r.user_id = auth.uid() and r.kind = 'CHEER'),
         coalesce(p.author_id = auth.uid(), false),
         runningbom_private.board_link_ok(p.author_id, p.created_at)
    from unnest(coalesce(p_ids, '{}'::uuid[])) with ordinality u(pid, ord)
    join public.posts p on p.id = u.pid
    left join public.profiles pr on pr.user_id = p.author_id
   order by u.ord;
$$;

-- 추천 수 · 베스트 다시 셈(추천 · 상태가 바뀔 때마다 트리거가 부름).
--   up_count   = 글쓴이 말고 누른 추천 전부(화면 ▲ 숫자).
--   세는 추천  = 올린 지 7일 안에 누른 것 · 누를 때 가입 3일이 지난 계정 · 지금 제재 중이 아닌 계정.
--   베스트     = 세는 추천 ≥ N(board.best_min_up) · 올린 지 7일 안 · 운영이 내리지 않음.
--   보류       = 세는 추천 중 누를 때 가입 7일 안 계정이 절반을 넘으면 → 베스트를 미루고 신고함(review_queue BOARD_BEST)으로. 운영이 APPROVED 로 바꾸면 올라감.
--   내림       = 세는 추천 < N − 2 · 글이 ACTIVE 가 아님 · 운영이 DEMOTED.
create or replace function runningbom_private.board_recount(p_post uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v record; v_total integer; v_counted integer; v_new integer; v_n integer; v_state text;
begin
  select p.id, p.author_id, p.created_at, p.status, p.board_cat, p.best_at into v from public.posts p where p.id = p_post for update;
  if not found or v.board_cat is null then return; end if;
  select count(*) into v_total from public.reactions r where r.post_id = p_post and r.kind = 'CHEER' and r.user_id <> v.author_id;
  select count(*), count(*) filter (where u.created_at > r.created_at - make_interval(days => runningbom_private.board_limit('new_days')))
    into v_counted, v_new
    from public.reactions r join auth.users u on u.id = r.user_id
   where r.post_id = p_post and r.kind = 'CHEER' and r.user_id <> v.author_id
     and r.created_at <= v.created_at + make_interval(days => runningbom_private.board_limit('best_window_days'))
     and u.created_at <= r.created_at - make_interval(days => runningbom_private.board_limit('count_min_days'))
     and not runningbom_private.is_sanctioned(r.user_id);
  v_n := runningbom_private.board_best_n();
  select s.state into v_state from runningbom_private.board_best_state s where s.post_id = p_post;
  if v.best_at is null then
    if v.status = 'ACTIVE' and v_counted >= v_n and v_state is distinct from 'DEMOTED'
       and now() <= v.created_at + make_interval(days => runningbom_private.board_limit('best_window_days')) then
      if v_new * 2 > v_counted and v_state is distinct from 'APPROVED' then
        insert into runningbom_private.board_best_state(post_id, state) values (p_post, 'HOLD') on conflict (post_id) do nothing;
        perform runningbom_private.queue_review('BOARD_BEST', p_post, '베스트 보류: 새 계정 추천이 절반 넘음', 1);
        update public.posts set up_count = v_total where id = p_post and up_count is distinct from v_total;
        return;
      end if;
      update public.posts set up_count = v_total, best_at = now() where id = p_post;
      if v_state = 'HOLD' then   -- 오래된 계정 추천이 더 와서 절반 아래로 → 보류 풀림
        delete from runningbom_private.board_best_state where post_id = p_post and state = 'HOLD';
        delete from runningbom_private.review_queue where target_type = 'BOARD_BEST' and target_id = p_post;
      end if;
      return;
    end if;
  elsif v.status <> 'ACTIVE' or v_counted < v_n - runningbom_private.board_limit('demote_margin') or v_state = 'DEMOTED' then
    update public.posts set up_count = v_total, best_at = null where id = p_post;
    return;
  end if;
  update public.posts set up_count = v_total where id = p_post and up_count is distinct from v_total;
end $$;

-- 4. 지키미(트리거) -------------------------------------------------------------------------------------------
-- 4-1. 게시판 글: 막는 말(제목 · 본문 — 직접 고침 길도)
create or replace function runningbom_private.board_guard_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.board_cat is not null then
    if tg_op = 'INSERT' or new.title is distinct from old.title or new.body is distinct from old.body then
      perform runningbom_private.board_check_text(case when tg_op = 'INSERT' or new.title is distinct from old.title then new.title end,
                                                  case when tg_op = 'INSERT' or new.body is distinct from old.body then new.body end);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists board_guard_post on public.posts;
create trigger board_guard_post before insert or update of title, body on public.posts
  for each row execute function runningbom_private.board_guard_post();

-- 4-2. 가려지거나 지워진 글은 베스트에서 바로 내림
create or replace function runningbom_private.board_unbest() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.best_at := null;
  return new;
end $$;
drop trigger if exists board_unbest on public.posts;
create trigger board_unbest before update of status on public.posts
  for each row when (new.best_at is not null and new.status <> 'ACTIVE') execute function runningbom_private.board_unbest();

-- 4-3. 게시판 댓글(직접 넣는 길도): 스위치 · 새 계정 하루 20 · 막는 말 · 답글은 같은 글의 맨 위 댓글에만
create or replace function runningbom_private.board_guard_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_cat text; v_parent record; n integer;
begin
  select p.board_cat into v_cat from public.posts p where p.id = new.post_id;
  if v_cat is null then
    if new.parent_id is not null then perform runningbom_private.fail('INVALID_INPUT', '답글은 게시판만'); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      perform runningbom_private.board_require_on();
      if runningbom_private.board_is_new(new.author_id) then
        select count(*) into n from public.comments c join public.posts p on p.id = c.post_id
         where c.author_id = new.author_id and p.board_cat is not null and c.created_at > now() - interval '1 day';
        if n >= runningbom_private.board_limit('new_comment_per_day') then
          perform runningbom_private.fail('NEW_ACCOUNT_LIMIT', '가입 7일 안에는 하루 댓글 20개까지');
        end if;
      end if;
    end if;
    perform runningbom_private.board_check_text(null, new.body);
  elsif new.body is distinct from old.body then
    perform runningbom_private.board_check_text(null, new.body);
  end if;
  if new.parent_id is not null and (tg_op = 'INSERT' or new.parent_id is distinct from old.parent_id) then
    select c.id, c.post_id, c.parent_id into v_parent from public.comments c where c.id = new.parent_id;
    if not found or v_parent.post_id <> new.post_id then perform runningbom_private.fail('NOT_FOUND', '댓글 없음'); end if;
    new.parent_id := coalesce(v_parent.parent_id, v_parent.id);   -- 답글의 답글 → 같은 맨 위 댓글(1단)
  end if;
  return new;
end $$;
drop trigger if exists board_guard_comment on public.comments;
create trigger board_guard_comment before insert or update of body, parent_id on public.comments
  for each row execute function runningbom_private.board_guard_comment();

-- 4-4. 게시판 댓글 수 맞추기
create or replace function runningbom_private.board_comment_count() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post uuid := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
begin
  update public.posts p set comment_count = (select count(*) from public.comments c where c.post_id = p.id and c.status = 'ACTIVE')
   where p.id = v_post and p.board_cat is not null;
  return null;
end $$;
drop trigger if exists board_comment_count on public.comments;
create trigger board_comment_count after insert or delete or update of status on public.comments
  for each row execute function runningbom_private.board_comment_count();

-- 4-5. 추천(= reactions CHEER, 게시판 글만 — 피드 응원은 그대로). 직접 넣는 길도 같은 규칙.
create or replace function runningbom_private.board_guard_reaction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_author uuid; v_cat text; n integer;
begin
  select p.author_id, p.board_cat into v_author, v_cat from public.posts p where p.id = new.post_id;
  if v_cat is null then return new; end if;
  if new.kind <> 'CHEER' then perform runningbom_private.fail('INVALID_INPUT', '게시판은 추천만'); end if;
  if new.user_id = v_author then perform runningbom_private.fail('OWN_POST', '내 글은 추천 못 함'); end if;
  if auth.uid() is not null then
    perform runningbom_private.board_require_on();
    if tg_op = 'INSERT' then
      select count(*) into n from public.reactions r join public.posts p on p.id = r.post_id
       where r.user_id = new.user_id and p.board_cat is not null and r.created_at > now() - interval '1 minute';
      if n >= runningbom_private.board_limit('recommend_per_min') then perform runningbom_private.fail('RECOMMEND_RATE_LIMIT', '잠시 쉬었다 추천'); end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists board_guard_reaction on public.reactions;
create trigger board_guard_reaction before insert or update on public.reactions
  for each row execute function runningbom_private.board_guard_reaction();

create or replace function runningbom_private.board_reaction_count() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post uuid := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
begin
  if exists (select 1 from public.posts p where p.id = v_post and p.board_cat is not null) then
    perform runningbom_private.board_recount(v_post);
  end if;
  return null;
end $$;
drop trigger if exists board_reaction_count on public.reactions;
create trigger board_reaction_count after insert or update or delete on public.reactions
  for each row execute function runningbom_private.board_reaction_count();

-- 5. 읽기(손님도) ------------------------------------------------------------------------------------------
-- 목록. p_tab: latest(최신 · 첫 쪽 맨 위에 공지 2개까지 pinned) · best(베스트가 된 때 최신 순).
-- p_cat: 빈 값 = 전체(공지는 맨 위 고정으로만) · 질문/잡담/훈련/장비/대회 · 공지(공지 전체).
-- 더 보기: 마지막 줄의 created_at · id(best 는 best_at · id)를 p_before · p_before_id 로. 20줄(최대 50).
create or replace function public.list_board(
  p_cat text default null, p_tab text default 'latest', p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare v_tab text := coalesce(p_tab, 'latest'); v_lim integer; v_ids uuid[];
        v_max_id constant uuid := 'ffffffff-ffff-ffff-ffff-ffffffffffff';
begin
  perform runningbom_private.board_require_on();
  if v_tab not in ('latest', 'best') or (p_cat is not null and p_cat not in ('질문', '잡담', '훈련', '장비', '대회', '공지')) then
    perform runningbom_private.fail('INVALID_INPUT', '보기 확인');
  end if;
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('page')), 1), runningbom_private.board_limit('page_max'));
  if v_tab = 'latest' and p_cat is null and p_before is null then
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.created_at as at from public.posts p
       where p.board_cat = '공지' and p.status = 'ACTIVE' and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.created_at desc, p.id desc limit 2) x;
    return query select * from runningbom_private.board_rows(v_ids, true);
  end if;
  if v_tab = 'best' then
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.best_at as at from public.posts p
       where p.best_at is not null and p.board_cat is not null and p.status = 'ACTIVE'
         and (p_cat is null or p.board_cat = p_cat)
         and (p_before is null or (p.best_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
         and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.best_at desc, p.id desc limit v_lim) x;
  else
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.created_at as at from public.posts p
       where p.board_cat is not null and p.status = 'ACTIVE'
         and (case when p_cat is null then p.board_cat <> '공지' else p.board_cat = p_cat end)
         and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
         and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.created_at desc, p.id desc limit v_lim) x;
  end if;
  return query select * from runningbom_private.board_rows(v_ids, false);
end $$;

-- 제목 찾기(두 글자부터 · 40자까지). 최신 순 · 더 보기는 list_board 와 같음.
create or replace function public.search_board(
  p_query text, p_cat text default null, p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare v_q text := regexp_replace(trim(coalesce(p_query, '')), '\s+', ' ', 'g'); v_lim integer; v_ids uuid[]; v_like text;
        v_max_id constant uuid := 'ffffffff-ffff-ffff-ffff-ffffffffffff';
begin
  perform runningbom_private.board_require_on();
  if char_length(v_q) < 2 then perform runningbom_private.fail('SEARCH_TOO_SHORT', '두 글자부터'); end if;
  if char_length(v_q) > 40 or (p_cat is not null and p_cat not in ('질문', '잡담', '훈련', '장비', '대회', '공지')) then
    perform runningbom_private.fail('INVALID_INPUT', '찾는 말 확인');
  end if;
  v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('page')), 1), runningbom_private.board_limit('page_max'));
  select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
    select p.id as pid, p.created_at as at from public.posts p
     where p.board_cat is not null and p.status = 'ACTIVE'
       and (p_cat is null or p.board_cat = p_cat)
       and p.title ilike v_like
       and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
       and runningbom_private.board_seen(p.author_id, 'POST', p.id)
     order by p.created_at desc, p.id desc limit v_lim) x;
  return query select * from runningbom_private.board_rows(v_ids, false);
end $$;

-- 글 하나(본문 포함). 없거나 · 가려졌거나 · 차단한 사이 · 내가 신고한 글 → NOT_FOUND.
create or replace function public.get_board_post(p_post_id uuid)
returns table (
  id uuid, cat text, title text, body text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  recommended boolean, mine boolean, link_ok boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.board_require_on();
  if not exists (select 1 from public.posts p where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE'
                   and runningbom_private.board_seen(p.author_id, 'POST', p.id)) then
    perform runningbom_private.fail('NOT_FOUND', '글 없음');
  end if;
  return query
  select r.id, r.cat, r.title, p.body, r.author_id, r.author_nickname, r.author_color, r.author_level,
         r.created_at, r.edited_at, r.up_count, r.comment_count, r.best_at, r.recommended, r.mine, r.link_ok
    from runningbom_private.board_rows(array[p_post_id], false) r
    join public.posts p on p.id = r.id;
end $$;

-- 댓글(오래된 순 · 맨 위 댓글 50개씩 + 그 답글 전부). 줄 순서 = 맨 위 댓글 → 그 답글들.
-- 답글이 달린 맨 위 댓글이 지워졌거나 · 가려졌거나 · 안 보이는 사이면 자리만(deleted = true · 글쓴이 · 본문 빈 값).
-- 더 보기: 마지막 "맨 위 댓글"(parent_id 빈 줄)의 created_at · id 를 p_after · p_after_id 로.
create or replace function public.list_board_comments(
  p_post_id uuid, p_after timestamptz default null, p_after_id uuid default null, p_limit integer default 50
) returns table (
  id uuid, post_id uuid, parent_id uuid, author_id uuid, author_nickname text, author_color text, author_level integer,
  body text, created_at timestamptz, edited_at timestamptz, deleted boolean, is_post_author boolean, mine boolean, link_ok boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare v_author uuid; v_lim integer;
        v_min_id constant uuid := '00000000-0000-0000-0000-000000000000';
begin
  perform runningbom_private.board_require_on();
  select p.author_id into v_author from public.posts p
   where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE' and runningbom_private.board_seen(p.author_id, 'POST', p.id);
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('comments_page')), 1), runningbom_private.board_limit('comments_page_max'));
  return query
  with roots as (
    select c.id as rid, c.created_at as rat,
           (c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id)) as shown
      from public.comments c
     where c.post_id = p_post_id and c.parent_id is null
       and (p_after is null or (c.created_at, c.id) > (p_after, coalesce(p_after_id, v_min_id)))
       and ((c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id))
            or exists (select 1 from public.comments x where x.parent_id = c.id and x.status = 'ACTIVE'
                         and runningbom_private.board_seen(x.author_id, 'COMMENT', x.id)))
     order by c.created_at, c.id
     limit v_lim
  ), lines as (
    select r.rid, r.rat, 0 as lvl, c.*, r.shown from roots r join public.comments c on c.id = r.rid
    union all
    select r.rid, r.rat, 1 as lvl, c.*, true from roots r join public.comments c on c.parent_id = r.rid
     where c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id)
  )
  select l.id, l.post_id, l.parent_id,
         case when not l.shown or auth.uid() is null then null else l.author_id end,
         case when l.shown then pr.nickname end, case when l.shown then pr.avatar_color end,
         case when l.shown then runningbom_private.level_for(l.author_id) end,
         case when l.shown then l.body end, l.created_at, l.edited_at, not l.shown,
         l.shown and l.author_id = v_author, l.shown and coalesce(l.author_id = auth.uid(), false),
         l.shown and runningbom_private.board_link_ok(l.author_id, l.created_at)
    from lines l left join public.profiles pr on pr.user_id = l.author_id
   order by l.rat, l.rid, l.lvl, l.created_at, l.id;
end $$;

-- 6. 쓰기(회원) ---------------------------------------------------------------------------------------------
-- 글쓰기 → { id, masked, warning }. 공지는 운영만.
create or replace function public.create_board_post(p_cat text, p_title text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_title text := regexp_replace(trim(coalesce(p_title, '')), '\s+', ' ', 'g'); v_body text := trim(coalesce(p_body, ''));
        v_id uuid := gen_random_uuid(); v_saved text; v_saved_title text; r record; n integer;
begin
  perform runningbom_private.board_require_on();
  v_uid := runningbom_private.require_feed_writer();
  if p_cat is null or p_cat not in ('질문', '잡담', '훈련', '장비', '대회', '공지')
     or char_length(v_title) not between 2 and 60 or char_length(v_body) not between 1 and 2000 then
    perform runningbom_private.fail('INVALID_INPUT', '말머리 · 제목 2~60자 · 본문 2,000자까지');
  end if;
  if p_cat = '공지' and not public.is_admin() then perform runningbom_private.fail('NOTICE_ADMIN_ONLY', '공지는 운영만'); end if;
  perform runningbom_private.board_check_text(v_title, v_body);
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 1));
  select count(*) into n from public.posts where author_id = v_uid and board_cat is not null and created_at > now() - interval '1 minute';
  if n >= runningbom_private.board_limit('post_per_min') then perform runningbom_private.fail('POST_RATE_LIMIT', '1분에 글 1개'); end if;
  select count(*) into n from public.posts where author_id = v_uid and board_cat is not null and created_at > now() - interval '1 day';
  if runningbom_private.board_is_new(v_uid) and n >= runningbom_private.board_limit('new_post_per_day') then
    perform runningbom_private.fail('NEW_ACCOUNT_LIMIT', '가입 7일 안에는 하루 글 2개까지');
  end if;
  if n >= runningbom_private.board_limit('post_per_day') then perform runningbom_private.fail('POST_RATE_LIMIT', '오늘은 글을 더 올릴 수 없어요'); end if;
  if exists (select 1 from public.posts where author_id = v_uid and body = v_body and created_at > now() - interval '1 hour') then
    perform runningbom_private.fail('POST_DUPLICATE', '같은 글이 이미 있어요');
  end if;
  select * into r from runningbom_private.mask_and_log('posts', v_id::text, 'title', v_uid, v_title);
  v_saved_title := r.o_text;
  if char_length(v_saved_title) not between 2 and 60 then v_saved_title := left(rpad(v_saved_title, 2, '*'), 60); end if;
  insert into public.posts(id, author_id, kind, body, visibility, board_cat, title)
  values (v_id, v_uid, 'GENERAL', v_body, 'PUBLIC', p_cat, v_saved_title)
  returning body into v_saved;
  return jsonb_build_object('id', v_id, 'masked', v_saved is distinct from v_body or v_saved_title is distinct from v_title,
                            'warning', case when v_saved is distinct from v_body or v_saved_title is distinct from v_title then '연락처는 톡방 안에서만' end);
end $$;

-- 내 글 고치기(말머리 · 제목 · 본문 — 빈 값은 그대로) → { id, masked, warning }
create or replace function public.update_board_post(p_post_id uuid, p_cat text default null, p_title text default null, p_body text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v record; v_cat text; v_title text; v_body text; v_saved text; v_saved_title text; r record;
begin
  perform runningbom_private.board_require_on();
  v_uid := runningbom_private.require_feed_writer();
  select p.board_cat, p.title, p.body into v from public.posts p
   where p.id = p_post_id and p.author_id = v_uid and p.board_cat is not null and p.status = 'ACTIVE' for update;
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  v_cat := coalesce(p_cat, v.board_cat);
  v_title := case when p_title is null then v.title else regexp_replace(trim(p_title), '\s+', ' ', 'g') end;
  v_body := case when p_body is null then v.body else trim(p_body) end;
  if v_cat not in ('질문', '잡담', '훈련', '장비', '대회', '공지') or char_length(v_title) not between 2 and 60 or char_length(v_body) not between 1 and 2000 then
    perform runningbom_private.fail('INVALID_INPUT', '말머리 · 제목 2~60자 · 본문 2,000자까지');
  end if;
  if (v_cat = '공지') <> (v.board_cat = '공지') and not public.is_admin() then perform runningbom_private.fail('NOTICE_ADMIN_ONLY', '공지는 운영만'); end if;
  perform runningbom_private.board_check_text(v_title, v_body);
  v_saved_title := v_title;
  if v_title is distinct from v.title then
    select * into r from runningbom_private.mask_and_log('posts', p_post_id::text, 'title', v_uid, v_title);
    v_saved_title := r.o_text;
    if char_length(v_saved_title) not between 2 and 60 then v_saved_title := left(rpad(v_saved_title, 2, '*'), 60); end if;
  end if;
  update public.posts set board_cat = v_cat, title = v_saved_title, body = v_body, edited_at = now()
   where id = p_post_id returning body into v_saved;
  return jsonb_build_object('id', p_post_id, 'masked', v_saved is distinct from v_body or v_saved_title is distinct from v_title,
                            'warning', case when v_saved is distinct from v_body or v_saved_title is distinct from v_title then '연락처는 톡방 안에서만' end);
end $$;

-- 댓글 · 답글(500자). p_parent_id 가 답글이면 같은 맨 위 댓글에 붙음(1단) → { id, parent_id, masked, warning }
create or replace function public.add_board_comment(p_post_id uuid, p_body text, p_parent_id uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_body text := trim(coalesce(p_body, '')); v_id uuid; v_parent uuid; v_saved text; n integer;
begin
  perform runningbom_private.board_require_on();
  v_uid := runningbom_private.require_feed_writer();
  if char_length(v_body) not between 1 and 500 then perform runningbom_private.fail('INVALID_INPUT', '댓글 500자까지'); end if;
  if not exists (select 1 from public.posts p where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE'
                   and public.can_interact_with_post(p.id) and runningbom_private.board_seen(p.author_id, 'POST', p.id)) then
    perform runningbom_private.fail('NOT_FOUND', '글 없음');
  end if;
  if p_parent_id is not null then
    select coalesce(c.parent_id, c.id) into v_parent from public.comments c
     where c.id = p_parent_id and c.post_id = p_post_id and c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id);
    if not found then perform runningbom_private.fail('NOT_FOUND', '댓글 없음'); end if;
  end if;
  perform runningbom_private.board_check_text(null, v_body);
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 1));
  select count(*) into n from public.comments where author_id = v_uid and created_at > now() - interval '1 minute';
  if n >= runningbom_private.board_limit('comment_per_min') then perform runningbom_private.fail('COMMENT_RATE_LIMIT', '잠시 쉬었다 남겨 주세요'); end if;
  insert into public.comments(post_id, author_id, body, parent_id) values (p_post_id, v_uid, v_body, v_parent)
  returning id, body into v_id, v_saved;
  return jsonb_build_object('id', v_id, 'parent_id', v_parent, 'masked', v_saved is distinct from v_body,
                            'warning', case when v_saved is distinct from v_body then '연락처는 톡방 안에서만' end);
end $$;

-- 추천(p_on = true 누름 · false 취소) → { recommended, up_count, best }
create or replace function public.recommend_post(p_post_id uuid, p_on boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_author uuid; v_up integer; v_best timestamptz;
begin
  perform runningbom_private.board_require_on();
  v_uid := runningbom_private.board_member();
  select p.author_id into v_author from public.posts p
   where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE'
     and public.can_interact_with_post(p.id) and runningbom_private.board_seen(p.author_id, 'POST', p.id);
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  if v_author = v_uid then perform runningbom_private.fail('OWN_POST', '내 글은 추천 못 함'); end if;
  if coalesce(p_on, true) then
    insert into public.reactions(post_id, user_id, kind) values (p_post_id, v_uid, 'CHEER')
    on conflict (post_id, user_id) do nothing;
  else
    delete from public.reactions where post_id = p_post_id and user_id = v_uid;
  end if;
  select p.up_count, p.best_at into v_up, v_best from public.posts p where p.id = p_post_id;
  return jsonb_build_object('recommended', coalesce(p_on, true), 'up_count', v_up, 'best', v_best is not null);
end $$;

-- 쓰기 전 막는 말 미리 보기(목록은 안 줌) → { ok, field: 'title' | 'body' | null }
create or replace function public.board_text_ok(p_title text default null, p_body text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if char_length(coalesce(p_title, '')) > 200 or char_length(coalesce(p_body, '')) > 4000 then perform runningbom_private.fail('INVALID_INPUT', '글 길이 확인'); end if;
  return jsonb_build_object('ok', not (runningbom_private.board_has_banned(p_title) or runningbom_private.board_has_banned(p_body)),
    'field', case when runningbom_private.board_has_banned(p_title) then 'title' when runningbom_private.board_has_banned(p_body) then 'body' end);
end $$;

-- 7. 운영 ------------------------------------------------------------------------------------------------
-- 베스트 결정: approve(보류 풀고 올림) · demote(내림 · 다시 안 올라감) · reset(결정 지우고 규칙대로 다시 셈)
create or replace function public.admin_board_best(p_post_id uuid, p_action text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_best timestamptz;
begin
  v_admin := runningbom_private.require_admin();
  if p_action not in ('approve', 'demote', 'reset') then raise exception 'invalid action' using errcode = '22023'; end if;
  if not exists (select 1 from public.posts where id = p_post_id and board_cat is not null) then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  if p_action = 'reset' then
    delete from runningbom_private.board_best_state where post_id = p_post_id;
  else
    insert into runningbom_private.board_best_state(post_id, state, decided_by, updated_at)
    values (p_post_id, case p_action when 'approve' then 'APPROVED' else 'DEMOTED' end, v_admin, now())
    on conflict (post_id) do update set state = excluded.state, decided_by = excluded.decided_by, updated_at = now();
  end if;
  if p_action = 'approve' then
    update public.posts set best_at = coalesce(best_at, now()) where id = p_post_id and status = 'ACTIVE';
  elsif p_action = 'demote' then
    update public.posts set best_at = null where id = p_post_id;
  else
    perform runningbom_private.board_recount(p_post_id);
  end if;
  delete from runningbom_private.review_queue where target_type = 'BOARD_BEST' and target_id = p_post_id;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'BOARD_BEST_' || upper(p_action), 'POST', p_post_id::text, '{}'::jsonb);
  select best_at into v_best from public.posts where id = p_post_id;
  return jsonb_build_object('best', v_best is not null, 'best_at', v_best);
end $$;

-- 막는 말 더하기 · 빼기 → 지금 목록 전부
create or replace function public.admin_board_banned_words(p_add text[] default '{}', p_remove text[] default '{}') returns text[]
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; w text; v text;
begin
  v_admin := runningbom_private.require_admin();
  foreach w in array coalesce(p_add, '{}'::text[]) loop
    v := runningbom_private.board_norm(w);
    if char_length(v) between 1 and 40 then
      insert into runningbom_private.board_banned_words(word, created_by) values (v, v_admin) on conflict (word) do nothing;
    end if;
  end loop;
  foreach w in array coalesce(p_remove, '{}'::text[]) loop
    delete from runningbom_private.board_banned_words where word = runningbom_private.board_norm(w);
  end loop;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'BOARD_BANNED_WORDS', 'MODERATION', null, jsonb_build_object('added', coalesce(array_length(p_add, 1), 0), 'removed', coalesce(array_length(p_remove, 1), 0)));
  return array(select b.word from runningbom_private.board_banned_words b order by b.word);
end $$;

-- 8. 피드에서 게시판 글 빼기(모양 · 이름 · 순서 그대로, 조건 한 줄만 더함) --------------------------------------------
create or replace function public.list_feed(
  p_scope text default 'all', p_region text default null, p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, author_id uuid, author_nickname text, author_color text, body text, topic text, region text,
  created_at timestamptz, edited_at timestamptz, run_km numeric, run_sec integer, run_pace_sec integer,
  cheer_count integer, comment_count integer, cheered boolean, mine boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if coalesce(p_scope, 'all') not in ('all', 'region', 'rooms', 'mine') or (p_scope = 'region' and p_region is null) then
    perform runningbom_private.fail('INVALID_INPUT', '보기 확인');
  end if;
  return query
  select p.id, p.author_id, pr.nickname, pr.avatar_color, p.body, p.topic, p.region, p.created_at, p.edited_at,
         p.run_km, p.run_sec, p.run_pace_sec,
         (select count(*)::integer from public.reactions r where r.post_id = p.id and r.kind = 'CHEER'),
         (select count(*)::integer from public.comments c where c.post_id = p.id and c.status = 'ACTIVE' and public.can_view_user(c.author_id)),
         exists (select 1 from public.reactions r where r.post_id = p.id and r.user_id = v_uid and r.kind = 'CHEER'),
         p.author_id = v_uid
    from public.posts p
    join public.profiles pr on pr.user_id = p.author_id
   where p.status = 'ACTIVE'
     and p.board_cat is null
     and (p.visibility = 'PUBLIC' or p.author_id = v_uid)
     and p.visibility <> 'CREW'
     and public.can_view_user(p.author_id)
     and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
     and case coalesce(p_scope, 'all')
           when 'mine' then p.author_id = v_uid
           when 'region' then p.region = p_region
           when 'rooms' then exists (select 1 from public.chat_members a join public.chat_members b on b.room_id = a.room_id
                                      where a.user_id = v_uid and b.user_id = p.author_id)
           else true end
   order by p.created_at desc, p.id desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
end $$;
revoke all on function public.list_feed(text, text, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.list_feed(text, text, timestamptz, uuid, integer) to authenticated;

create or replace view public.public_posts with (security_invoker = true) as
select p.id, p.author_id, a.nickname as author_nickname, p.body, p.kind, p.visibility, p.created_at, p.edited_at,
 coalesce((select jsonb_object_agg(grouped.kind, grouped.reaction_count) from (select r.kind, count(*)::integer as reaction_count from public.reactions r where r.post_id = p.id group by r.kind) grouped), '{}'::jsonb) as reaction_counts,
 (select count(*)::integer from public.comments c where c.post_id = p.id and c.status = 'ACTIVE') as comment_count,
 p.topic, p.region, a.handle as author_handle,
 coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'object_path', m.object_path, 'width', m.width, 'height', m.height, 'alt', m.alt) order by m.position) from public.post_media m where m.post_id = p.id), '[]'::jsonb) as media,
 p.context_key,
 case when ctx.kind = 'race' then jsonb_build_object('kind', 'race', 'raceId', ctx.race_id, 'raceDate', ctx.race_date, 'label', ctx.label)
 when ctx.kind = 'shoe' then jsonb_build_object('kind', 'shoe', 'shoeId', ctx.shoe_id, 'label', ctx.label) else null end as post_context
from public.posts p
cross join lateral runningbom_private.post_author(p.author_id) a
left join public.community_contexts ctx on ctx.context_key = p.context_key
where p.status = 'ACTIVE' and p.visibility = 'PUBLIC' and p.board_cat is null;
grant select on public.public_posts to anon, authenticated;

-- 9. 권한 -------------------------------------------------------------------------------------------------
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, n.nspname as ns, p.proname as name
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where (n.nspname = 'runningbom_private' and p.proname in ('board_limit', 'board_on', 'board_require_on', 'board_best_n', 'board_joined', 'board_is_new',
              'board_link_ok', 'board_norm', 'board_has_banned', 'board_check_text', 'board_seen', 'board_member', 'board_rows', 'board_recount',
              'board_guard_post', 'board_unbest', 'board_guard_comment', 'board_comment_count', 'board_guard_reaction', 'board_reaction_count'))
        or (n.nspname = 'public' and p.proname in ('list_board', 'search_board', 'get_board_post', 'list_board_comments', 'create_board_post',
              'update_board_post', 'add_board_comment', 'recommend_post', 'board_text_ok', 'admin_board_best', 'admin_board_banned_words'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.ns = 'public' then
      execute format('grant execute on function %s to authenticated', f.sig);   -- admin_* 는 안에서 is_admin() 확인
      if f.name in ('list_board', 'search_board', 'get_board_post', 'list_board_comments') then
        execute format('grant execute on function %s to anon', f.sig);          -- 읽기는 손님도
      end if;
    end if;
  end loop;
end $$;

commit;
