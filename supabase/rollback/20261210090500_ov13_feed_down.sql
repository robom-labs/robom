-- 되돌리기 ⑥ 20261210090500_ov13_feed — 피드 서버 함수·연락처 가림 트리거 끄기. 글·댓글·응원은 남김(앱 피드 그대로).
begin;
drop trigger if exists zz_mask_contacts on public.posts;
drop trigger if exists zz_mask_contacts on public.comments;
drop function if exists runningbom_private.mask_social_body();
drop function if exists public.create_feed_post(text, text, text, uuid, numeric, integer);
drop function if exists public.list_feed(text, text, timestamptz, uuid, integer);
drop function if exists public.cheer_post(uuid, boolean);
drop function if exists public.add_feed_comment(uuid, text);
drop function if exists public.list_feed_comments(uuid, timestamptz, integer);
drop function if exists public.delete_feed_post(uuid);
drop function if exists public.delete_feed_comment(uuid);
drop function if exists runningbom_private.require_feed_writer();
commit;
-- 완전히(가린 원문 기록·글의 달린 기록 칸이 사라짐 — 백업 먼저):
--   delete from runningbom_private.masked_originals where source_table in ('posts', 'comments');
--   alter table runningbom_private.masked_originals drop constraint if exists masked_originals_source_table_check;
--   alter table runningbom_private.masked_originals add constraint masked_originals_source_table_check check (source_table in ('chat_messages', 'chat_rooms', 'meetups'));
--   drop index if exists public.posts_activity_idx;
--   alter table public.posts drop column if exists run_km, drop column if exists run_sec, drop column if exists run_pace_sec, drop column if exists activity_id;
