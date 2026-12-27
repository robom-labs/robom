-- 20261227094000 되돌리기. 예약을 만들었으면 먼저 select cron.unschedule('runningbom-push');
begin;
drop trigger if exists zz_push_on_talk on public.chat_messages;
drop trigger if exists zz_push_on_meet on public.meet_notifications;
drop function if exists public.set_talk_push(boolean, boolean), public.push_claim(text), public.push_take(integer), public.push_done(bigint[], bigint[]),
  runningbom_private.push_on_talk(), runningbom_private.push_on_meet(), runningbom_private.push_tick(), runningbom_private.push_when(timestamptz);
drop table if exists runningbom_private.push_worker;
delete from runningbom_private.push_outbox where topic in ('talk', 'meetup_news');
drop index if exists runningbom_private.push_outbox_device_ref_idx;
alter table runningbom_private.push_outbox drop column if exists ref_id;
alter table runningbom_private.push_outbox drop constraint if exists push_outbox_topic_check;
alter table runningbom_private.push_outbox add constraint push_outbox_topic_check check (topic in ('good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open'));
alter table runningbom_private.notify_prefs drop column if exists talk, drop column if exists meetup_news;
commit;
