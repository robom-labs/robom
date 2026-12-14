-- 되돌리기: 20261211100000_v2s_feed2.sql — 새 함수 7개 · activities 트리거(저절로 올리기)를 지움. 옛 피드 함수(ov13 7개)는 안 건드렸으니 그대로.
-- 남기는 것(자료가 사라지지 않게):
--   · posts.auto_posted 칸(저절로 올라온 글 표시 — 지우면 어떤 글이 저절로 올라왔는지 모름)
--   · feed_prefs 표(회원이 고른 값 · 본인 외 아무도 못 읽음, 쓰는 함수 없음)
--   · 스위치 줄 feed.auto_post_runs(꺼진 채)
--   · attach_feed_photo 로 붙인 사진 줄(post_media — 옛 표, 앱이 쓰던 길과 같은 모양)
-- 정말 지워야 하면(백업 뒤): drop table if exists public.feed_prefs; alter table public.posts drop column if exists auto_posted;
--   delete from public.feature_flags where key = 'feed.auto_post_runs';
begin;
drop trigger if exists zz_feed_auto_post on public.activities;
drop function if exists runningbom_private.feed_auto_post_activity();
drop function if exists runningbom_private.feed_auto_post_body(text, numeric, integer);
drop function if exists public.list_feed2(text, text, timestamptz, uuid, integer);
drop function if exists public.remove_feed_photo(uuid);
drop function if exists public.attach_feed_photo(uuid, text, integer, integer, integer, text);
drop function if exists public.set_feed_prefs(boolean, text);
drop function if exists public.get_feed_prefs();
update public.feature_flags set enabled = false, updated_at = now() where key = 'feed.auto_post_runs' and enabled;
commit;
