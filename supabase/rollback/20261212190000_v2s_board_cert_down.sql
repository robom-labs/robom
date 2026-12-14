-- 되돌리기: 20261212190000_v2s_board_cert.sql — 새 함수 · 트리거를 지우고 스위치를 끔. 자료는 하나도 지우지 않음.
-- 남김: posts.card 칸 · 그 제약 2개(posts_card_check · posts_card_cat_check) · 안의 자료 · 비공개 표 2(board_cert_routes 길 모양 · board_route_log 확인자료 6개월)
--   · 스위치 줄(꺼진 채). 되돌린 뒤에는 길 모양을 읽는 함수가 없어 아무에게도 안 보임.
-- list_board · search_board · get_board_post · list_board_comments: ⑲(20261212130000_v2s_board) 원문 그대로(줄 끝 card 칸 없음 · 인증 스위치 확인 없음).
-- guard_social_insert: 2026-10 member_chat_automation 원문 그대로.
-- 말머리 제약 · 본문 제약: 인증 글이 하나도 없으면 ⑲ · 2026-10 모양 그대로 되돌림. 있으면 넓힌 제약을 남김(줄이 깨지지 않게) — NOTICE 로 알림.
--   (되돌린 뒤 남은 인증 글은 ⑲ 목록의 "전체"에 카드 없이 보여요. 숨기려면 운영이 board.enabled 를 끄거나 글을 가림.)
begin;
update public.feature_flags set enabled = false, updated_at = now() where key in ('board.cert.enabled', 'board.cert.route') and enabled;

drop trigger if exists board_cert_guard on public.posts;
drop trigger if exists board_cert_clear on public.posts;
drop trigger if exists board_route_log on public.posts;
drop trigger if exists board_lbs_withdrawn on public.user_consents;
drop trigger if exists board_route_log on runningbom_private.board_cert_routes;
drop policy if exists posts_cert_switch_gate on public.posts;
drop trigger if exists board_cert_lock on public.comments;
drop trigger if exists board_cert_lock on public.reactions;
do $$ begin
  if to_regclass('public.user_consent_events') is not null then
    execute 'drop trigger if exists board_lbs_withdrawn on public.user_consent_events';
  end if;
end $$;

drop function if exists public.create_board_cert_post(text, text, jsonb);
drop function if exists public.update_board_cert_post(uuid, text, text, boolean);
drop function if exists public.drop_my_board_routes();
drop function if exists public.board_cert_route_ok();
drop function if exists public.board_categories();

-- ⑲ 원문 그대로(20261212130000_v2s_board.sql)
drop function if exists public.list_board(text, text, timestamptz, uuid, integer);
drop function if exists public.search_board(text, text, timestamptz, uuid, integer);
drop function if exists public.get_board_post(uuid);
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

do $$
declare f text;
begin
  foreach f in array array['public.list_board(text,text,timestamptz,uuid,integer)', 'public.search_board(text,text,timestamptz,uuid,integer)', 'public.get_board_post(uuid)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated, anon', f);
  end loop;
end $$;

-- ⑲ 원문 그대로(20261212130000_v2s_board.sql · 같은 인자라 권한 그대로)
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

-- 2026-10 member_chat_automation 원문 그대로
create or replace function runningbom_private.guard_social_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor uuid; n integer; content text;
begin
 if tg_table_name='chat_messages' then actor:=new.sender_id;else actor:=new.author_id;end if;
 if actor is distinct from auth.uid() or not runningbom_private.member_can_write() or not exists(select 1 from public.member_handles where user_id=actor) then raise exception 'verified sign-in and member handle required';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
 content:=trim(new.body);
 if tg_table_name='chat_messages' then
  select count(*) into n from public.chat_messages where sender_id=actor and created_at>now()-interval '30 seconds';
  if n>=6 then raise exception '메시지를 잠시 쉬었다 보내 주세요.';end if;
  if exists(select 1 from public.chat_messages where sender_id=actor and body=content and created_at>now()-interval '5 minutes') then raise exception '같은 내용을 반복해서 보낼 수 없어요.';end if;
 elsif tg_table_name='posts' then
  select count(*) into n from public.posts where author_id=actor and created_at>now()-interval '1 minute';
  if n>=3 then raise exception '글을 잠시 쉬었다 올려 주세요.';end if;
  if exists(select 1 from public.posts where author_id=actor and body=content and created_at>now()-interval '1 hour') then raise exception '같은 글이 이미 올라와 있어요.';end if;
 else
  select count(*) into n from public.comments where author_id=actor and created_at>now()-interval '1 minute';
  if n>=10 then raise exception '댓글을 잠시 쉬었다 남겨 주세요.';end if;
 end if;
 new.body:=content;
 return new;
end;$$;

drop function if exists runningbom_private.board_route_log_write();
drop function if exists runningbom_private.board_cert_clear();
drop function if exists runningbom_private.board_cert_guard();
drop function if exists runningbom_private.board_lbs_withdrawn();
drop function if exists runningbom_private.board_strip_routes(uuid, text);
drop function if exists runningbom_private.board_card_rows(uuid[], boolean);
drop function if exists runningbom_private.board_card_view(jsonb, text, uuid, jsonb);
drop function if exists runningbom_private.board_card_clean(jsonb, uuid, uuid);
drop function if exists runningbom_private.board_card_noroute(jsonb);
drop function if exists runningbom_private.board_card_text(jsonb, text, uuid, uuid);
drop function if exists runningbom_private.board_card_find_bad(jsonb, integer);
drop function if exists runningbom_private.board_json_bytes(jsonb);
drop function if exists runningbom_private.board_num_in(jsonb, numeric, numeric, boolean);
drop function if exists runningbom_private.board_near(numeric, numeric, numeric);
drop function if exists runningbom_private.board_day_ok(text);
drop function if exists runningbom_private.board_card_key_bad(text);
drop function if exists runningbom_private.board_lbs_ok(uuid);
drop function if exists runningbom_private.board_cert_lock();
drop function if exists runningbom_private.posts_cert_gate_open();
drop function if exists runningbom_private.board_cert_require_on();
drop function if exists runningbom_private.board_cert_on();
drop function if exists runningbom_private.board_cats();
drop function if exists runningbom_private.board_cert_limit(text);
drop index if exists public.posts_cert_author_idx;

do $do$
begin
  if exists (select 1 from public.posts where board_cat = '러닝인증') then
    raise notice 'run-cert posts exist: posts_board_cat_check keeps 러닝인증';
  else
    alter table public.posts drop constraint if exists posts_board_cat_check;
    alter table public.posts add constraint posts_board_cat_check
      check (board_cat is null or board_cat in ('질문', '잡담', '훈련', '장비', '대회', '공지'));
  end if;
  if exists (select 1 from public.posts where body = '') then
    raise notice 'posts with empty body exist: posts_body_cert_check stays (posts_body_check not restored)';
  else
    if not exists (select 1 from pg_constraint where conname = 'posts_body_check' and conrelid = 'public.posts'::regclass) then
      alter table public.posts add constraint posts_body_check check (char_length(body) between 1 and 2000);
    end if;
    alter table public.posts drop constraint if exists posts_body_cert_check;
  end if;
end $do$;

commit;

-- 정말 다 지울 때만(DB 백업 · 피리님 확인 뒤 · 인증 글의 카드 자료 · 길 기록이 사라짐):
--   update public.posts set card = null where card is not null;
--   alter table public.posts drop constraint if exists posts_card_cat_check, drop constraint if exists posts_card_check, drop column if exists card;
--   drop table if exists runningbom_private.board_cert_routes;   -- 길 모양
--   drop table if exists runningbom_private.board_route_log;     -- 확인자료(법정 6개월 보관 — 지우기 전에 기간 확인)
--   delete from public.feature_flags where key in ('board.cert.enabled', 'board.cert.route');
