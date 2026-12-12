-- v2s ⑲ 게시판 알림 — 내 글에 댓글(board_comment) · 내 댓글에 답글(board_reply). 더하기만. 20261212130000_v2s_board 다음.
--
-- 더하는 것
--   meet_notifications.kind 검사 제약: 지금 17개 + 'board_comment' · 'board_reply'(넓히기만 — NOT VALID 로 붙이고 VALIDATE).
--   트리거 board_notify_comment(comments after insert) + 함수 runningbom_private.board_notify_comment() · board_notify_one(…).
-- 누구에게
--   board_comment: 글쓴이 — 그 글에 새 댓글 · 답글이 달리면.
--   board_reply  : 맨 위 댓글 쓴 사람 — 그 댓글에 답글이 달리면(답글의 답글도 서버가 맨 위 댓글로 붙이므로 맨 위 댓글 쓴 사람).
--                  글쓴이가 그 맨 위 댓글도 썼으면 한 줄만(board_reply).
-- 안 보내는 때
--   board.enabled 꺼짐 · 피드 글(board_cat 빈 값) · 내가 쓴 댓글(나 자신) · 받는 사람과 쓴 사람이 어느 쪽으로든 차단한 사이(blocks)
--   · 글이 ACTIVE 가 아님 · 새 댓글이 ACTIVE 가 아님 · 답글이 달린 맨 위 댓글이 ACTIVE 가 아님(지운 댓글 쓴 사람에게는 안 보냄).
-- 1시간 묶음: 받는 사람 · 글마다 1시간에 한 줄. 1시간 안에 또 오면 새 줄을 만들지 않고 그 줄을 고침
--   (payload 의 comments · replies 수 + last_at · last_comment_id · last_nickname, read_at 은 비워 다시 "안 읽음").
--   pushed_at · created_at 은 그대로 → 푸시(pushed_at 빈 줄을 보내는 쪽)는 1시간에 한 번만 나감. 답글이 오면 kind 를 board_reply 로 올림(내리지 않음).
--   ref_id = 글 id. payload = { post_id, title, comments, replies, last_at, last_comment_id, last_nickname } (본문은 안 넣음).
-- board_* 도우미(20261212130000)를 부르지 않음 → 게시판 되돌리기와 어느 순서로 되돌려도 댓글 쓰기가 깨지지 않음.
-- 되돌리기: supabase/rollback/20261212160000_v2s_board_notify_down.sql (알림 줄은 지우지 않음)
begin;

-- 1. 알림 종류 넓히기(같은 이름 제약 · 값 더하기만) -------------------------------------------------------------
alter table public.meet_notifications drop constraint if exists meet_notifications_kind_check;
alter table public.meet_notifications add constraint meet_notifications_kind_check check (kind in (
  'meetup_confirmed', 'meetup_cancelled', 'room_opened', 'room_paused', 'room_closed',
  'room_close_notice', 'room_kicked', 'room_muted', 'room_leader_changed', 'sanction', 'meetup_join_ban',
  'appeal_result', 'place_request_result',
  'meetup_reminder', 'room_member_joined', 'room_recruit_expiring', 'meetup_at_risk',
  'board_comment',            -- ⑲ 내 글에 새 댓글 · 답글(글쓴이)
  'board_reply'))             -- ⑲ 내 댓글에 답글(맨 위 댓글 쓴 사람)
  not valid;
alter table public.meet_notifications validate constraint meet_notifications_kind_check;

-- 2. 한 사람에게 한 줄(1시간 묶음) ---------------------------------------------------------------------------
create or replace function runningbom_private.board_notify_one(
  p_user uuid, p_kind text, p_post uuid, p_title text, p_comment uuid, p_by uuid, p_at timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_reply boolean := p_kind = 'board_reply'; v_nick text;
begin
  if p_user is null or p_user = p_by then return; end if;
  if exists (select 1 from public.blocks b
              where (b.blocker_id = p_user and b.blocked_id = p_by) or (b.blocker_id = p_by and b.blocked_id = p_user)) then
    return;
  end if;
  select pr.nickname into v_nick from public.profiles pr where pr.user_id = p_by;
  perform pg_advisory_xact_lock(hashtextextended('board_notify:' || p_user::text || ':' || p_post::text, 0));
  select n.id into v_id from public.meet_notifications n
   where n.user_id = p_user and n.kind in ('board_comment', 'board_reply') and n.ref_id = p_post::text
     and n.created_at > now() - interval '1 hour'
   order by n.created_at desc, n.id desc limit 1;
  if v_id is null then
    insert into public.meet_notifications(user_id, kind, ref_id, payload)
    values (p_user, p_kind, p_post::text, jsonb_build_object(
      'post_id', p_post, 'title', left(coalesce(p_title, ''), 60),
      'comments', 1, 'replies', case when v_reply then 1 else 0 end,
      'last_at', p_at, 'last_comment_id', p_comment, 'last_nickname', left(coalesce(v_nick, ''), 20)));
  else
    update public.meet_notifications n
       set kind = case when v_reply then 'board_reply' else n.kind end,
           read_at = null,
           payload = n.payload || jsonb_build_object(
             'title', left(coalesce(p_title, ''), 60),
             'comments', coalesce((n.payload ->> 'comments')::integer, 0) + 1,
             'replies', coalesce((n.payload ->> 'replies')::integer, 0) + case when v_reply then 1 else 0 end,
             'last_at', p_at, 'last_comment_id', p_comment, 'last_nickname', left(coalesce(v_nick, ''), 20))
     where n.id = v_id;
  end if;
end $$;
revoke all on function runningbom_private.board_notify_one(uuid, text, uuid, text, uuid, uuid, timestamptz) from public, anon, authenticated;

-- 3. 댓글이 들어오면(함수 add_board_comment · 직접 넣는 길 모두) --------------------------------------------------
create or replace function runningbom_private.board_notify_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post record; v_parent uuid;
begin
  if new.status <> 'ACTIVE' or not runningbom_private.flag_on('board.enabled') then return null; end if;
  select p.id, p.author_id, p.title, p.board_cat, p.status into v_post from public.posts p where p.id = new.post_id;
  if not found or v_post.board_cat is null or v_post.status <> 'ACTIVE' then return null; end if;
  if new.parent_id is not null then
    select c.author_id into v_parent from public.comments c where c.id = new.parent_id and c.status = 'ACTIVE';
    perform runningbom_private.board_notify_one(v_parent, 'board_reply', v_post.id, v_post.title, new.id, new.author_id, new.created_at);
  end if;
  if v_parent is distinct from v_post.author_id then
    perform runningbom_private.board_notify_one(v_post.author_id, 'board_comment', v_post.id, v_post.title, new.id, new.author_id, new.created_at);
  end if;
  return null;
end $$;
revoke all on function runningbom_private.board_notify_comment() from public, anon, authenticated;
drop trigger if exists board_notify_comment on public.comments;
create trigger board_notify_comment after insert on public.comments
  for each row execute function runningbom_private.board_notify_comment();

commit;
