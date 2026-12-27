-- 20261227098000 되돌리기. 이미 지운 파일은 돌아오지 않음.
begin;
drop function if exists public.feed_photo_trash_take(integer);
alter table if exists runningbom_private.talk_photo_worker drop column if exists feed_from;
commit;
