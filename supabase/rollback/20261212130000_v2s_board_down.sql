-- 되돌리기: 20261212130000_v2s_board.sql — 새 함수 · 트리거를 지우고 스위치를 끔. 자료는 하나도 지우지 않음.
-- 남김: posts 새 칸 5 · comments.parent_id · 비공개 표 2(막는 말 · 베스트 보류) · 스위치 줄(꺼진 채) · 그 안 자료.
-- list_feed · public_posts: 게시판 글이 하나도 없으면 ov13 모양 그대로 되돌림(= 바탕 next 와 같음).
--   게시판 글이 이미 있으면 "board_cat 이 빈 글만" 조건을 남김(되돌린 뒤 게시판 글이 피드 · 손님 글 목록에 섞이지 않게) — NOTICE 로 알림.
begin;
update public.feature_flags set enabled = false, updated_at = now() where key in ('board.enabled', 'board.best_min_up') and enabled;

drop trigger if exists board_guard_post on public.posts;
drop trigger if exists board_unbest on public.posts;
drop trigger if exists board_guard_comment on public.comments;
drop trigger if exists board_comment_count on public.comments;
drop trigger if exists board_guard_reaction on public.reactions;
drop trigger if exists board_reaction_count on public.reactions;

drop function if exists public.admin_board_banned_words(text[], text[]);
drop function if exists public.admin_board_best(uuid, text);
drop function if exists public.board_text_ok(text, text);
drop function if exists public.recommend_post(uuid, boolean);
drop function if exists public.add_board_comment(uuid, text, uuid);
drop function if exists public.update_board_post(uuid, text, text, text);
drop function if exists public.create_board_post(text, text, text);
drop function if exists public.list_board_comments(uuid, timestamptz, uuid, integer);
drop function if exists public.get_board_post(uuid);
drop function if exists public.search_board(text, text, timestamptz, uuid, integer);
drop function if exists public.list_board(text, text, timestamptz, uuid, integer);

drop function if exists runningbom_private.board_reaction_count();
drop function if exists runningbom_private.board_guard_reaction();
drop function if exists runningbom_private.board_comment_count();
drop function if exists runningbom_private.board_guard_comment();
drop function if exists runningbom_private.board_unbest();
drop function if exists runningbom_private.board_guard_post();
drop function if exists runningbom_private.board_recount(uuid);
drop function if exists runningbom_private.board_rows(uuid[], boolean);
drop function if exists runningbom_private.board_member();
drop function if exists runningbom_private.board_seen(uuid, text, uuid);
drop function if exists runningbom_private.board_check_text(text, text);
drop function if exists runningbom_private.board_has_banned(text);
drop function if exists runningbom_private.board_norm(text);
drop function if exists runningbom_private.board_link_ok(uuid, timestamptz);
drop function if exists runningbom_private.board_is_new(uuid, timestamptz);
drop function if exists runningbom_private.board_joined(uuid);
drop function if exists runningbom_private.board_best_n();
drop function if exists runningbom_private.board_require_on();
drop function if exists runningbom_private.board_on();
drop function if exists runningbom_private.board_limit(text);

do $do$
begin
  if exists (select 1 from public.posts where board_cat is not null) then
    raise notice 'board posts exist: list_feed · public_posts keep the "board_cat is null" filter';
    return;
  end if;
  -- ov13_feed(20261210090500) 원문 그대로
  execute $f$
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
end $$
$f$;
  revoke all on function public.list_feed(text, text, timestamptz, uuid, integer) from public, anon, authenticated;
  grant execute on function public.list_feed(text, text, timestamptz, uuid, integer) to authenticated;
  -- ov13_profiles_privacy(20261210090000) 원문 그대로
  execute $v$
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
where p.status = 'ACTIVE' and p.visibility = 'PUBLIC'
$v$;
  grant select on public.public_posts to anon, authenticated;
end $do$;
commit;
-- 완전히(게시판 글 · 댓글 답글 연결 · 막는 말 · 베스트 결정이 사라짐 — 백업 먼저, 피리님 확인 뒤에만. 이 파일은 하지 않음):
--   delete from public.posts where board_cat is not null;   -- 게시판 글(댓글 · 추천은 연결로 같이 지워짐)
--   alter table public.comments drop column if exists parent_id;
--   alter table public.posts drop constraint if exists posts_board_shape_check, drop column if exists best_at, drop column if exists comment_count,
--     drop column if exists up_count, drop column if exists title, drop column if exists board_cat;
--   drop table if exists runningbom_private.board_best_state, runningbom_private.board_banned_words;
--   delete from public.feature_flags where key in ('board.enabled', 'board.best_min_up');
