-- 되돌리기: 20261212180000_v2s_board_post_gone.sql — 트리거 · 함수만 지움.
-- 이미 함께 지워진 댓글(상태 AUTHOR_DELETED · REMOVED)은 그대로 둠: 어떤 댓글이 글과 함께 지워졌는지 · 스스로 지웠는지 따로 적지 않아서
-- 되돌리면 글쓴이가 스스로 지운 댓글까지 살릴 수 있음. 그 글들은 지워진 글이라 댓글은 어차피 안 보임.
begin;
drop trigger if exists board_post_gone on public.posts;
drop function if exists runningbom_private.board_post_gone();
commit;
