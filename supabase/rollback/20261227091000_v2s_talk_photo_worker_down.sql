-- 20261227091000 되돌리기. 되풀이 예약을 만들었으면 먼저 select cron.unschedule('talk-photo-trash');
-- photo_trash_take 는 20261227090000 의 것과 이름이 같아 남겨 둠(그쪽을 되돌리면 같이 없어짐).
begin;
drop function if exists runningbom_private.talk_photo_trash_tick();
drop function if exists public.photo_trash_claim(text);
drop table if exists runningbom_private.talk_photo_worker;
commit;
