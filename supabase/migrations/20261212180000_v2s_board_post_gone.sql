-- v2s ⑲ 게시판: 글이 지워지면 그 글의 댓글 · 답글도 함께 지움(상태만 바꿈 · 줄은 남김). 더하기만. 20261212130000_v2s_board 다음.
--
-- 언제: 게시판 글(board_cat 있음)의 상태가 AUTHOR_DELETED(글쓴이가 지움) 또는 REMOVED(운영이 지움)로 바뀔 때.
-- 무엇: 그 글의 ACTIVE 댓글 · 답글 전부를 글과 같은 상태로(AUTHOR_DELETED → AUTHOR_DELETED · REMOVED → REMOVED).
-- 그대로 두는 것
--   · 이미 QUARANTINED(신고로 가려짐) · REMOVED · AUTHOR_DELETED 인 댓글 — 신고 처리(review_queue · reports · report_decisions)는 지금 그대로.
--   · reports 줄 · masked_originals · 알림 줄 — 아무것도 지우지 않음(줄도 지우지 않음).
--   · QUARANTINED 로 가는 글(신고 3명 · 운영 확인 대기) — 지운 것이 아니라 보류. 그 글의 댓글은 이미 어디서도 안 보임
--     (comments 읽기 정책 · can_view_post 가 글 ACTIVE 를 요구).
--   · 피드 글(board_cat 빈 값) — 옛 동작 그대로.
-- 되살리기: 지금 저장소에는 지운 글 · 운영이 지운 글을 ACTIVE 로 되돌리는 길이 없어서 댓글 되살리기도 두지 않음.
-- 댓글 수(posts.comment_count)는 20261212130000 의 board_comment_count 트리거가 줄마다 다시 셈 → 0.
-- 알림(20261212160000 board_notify_comment)은 댓글 insert 에만 걸려 있어서 이 상태 바꾸기로는 안 생김.
-- 되돌리기: supabase/rollback/20261212180000_v2s_board_post_gone_down.sql (이미 지운 댓글은 그대로 둠)
begin;

create or replace function runningbom_private.board_post_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.board_cat is not null and new.status in ('AUTHOR_DELETED', 'REMOVED') and old.status is distinct from new.status then
    update public.comments c set status = new.status
     where c.post_id = new.id and c.status = 'ACTIVE';
  end if;
  return null;
end $$;
revoke all on function runningbom_private.board_post_gone() from public, anon, authenticated;
drop trigger if exists board_post_gone on public.posts;
create trigger board_post_gone after update of status on public.posts
  for each row execute function runningbom_private.board_post_gone();

commit;
