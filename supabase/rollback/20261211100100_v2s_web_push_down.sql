-- 되돌리기: 20261211100100_v2s_web_push.sql — 새 함수 17개 · meetups 트리거(내 동네 새 정모)를 지움. 있던 표 · 함수는 안 건드렸으니 그대로.
-- 남기는 것(자료가 사라지지 않게 · 밖에서 못 읽음):
--   · runningbom_private.push_subscriptions(브라우저 구독) · app_push_devices(앱 기기) · notify_prefs(알림 고르기) · push_outbox(보낼 줄) — RLS 켬 · 권한 없음 · 부르는 함수 없음
--   · 스위치 줄 notify.web_push_enqueue · notify.app_push_enqueue · notify.web_push_cleanup(꺼진 채)
-- 정말 지워야 하면(백업 뒤 — 구독이 사라지면 브라우저마다 다시 "알림 받기"를 눌러야 함):
--   drop table if exists runningbom_private.push_outbox; drop table if exists runningbom_private.push_subscriptions;
--   drop table if exists runningbom_private.app_push_devices; drop table if exists runningbom_private.notify_prefs;
--   delete from public.feature_flags where key in ('notify.web_push_enqueue', 'notify.app_push_enqueue', 'notify.web_push_cleanup');
begin;
drop trigger if exists zz_push_dong_meetup on public.meetups;
drop function if exists runningbom_private.push_on_meetup_insert();
drop function if exists runningbom_private.push_cleanup(timestamptz, boolean);
drop function if exists runningbom_private.push_enqueue_premium_open(text, text);
drop function if exists runningbom_private.push_enqueue_good_time(text, date, text, text);
drop function if exists runningbom_private.push_enqueue_race_open(text, text, text);
drop function if exists runningbom_private.push_enqueue_dong_meetup(uuid);
drop function if exists runningbom_private.push_enqueue_meetup_eve(timestamptz);
drop function if exists runningbom_private.push_enqueue(text, text, text, text, text, uuid[], timestamptz);
drop function if exists public.app_push_unregister(text);
drop function if exists public.app_push_register(text, text, text, text[]);
drop function if exists public.set_notify_prefs(boolean, boolean, boolean, boolean, boolean, integer);
drop function if exists public.get_notify_prefs(text);
drop function if exists public.push_unsubscribe(text, text);
drop function if exists public.push_subscribe(text, text, text, text[], text);
drop function if exists runningbom_private.notify_prefs_json(uuid);
drop function if exists runningbom_private.push_any_on();
drop function if exists runningbom_private.push_endpoint_ok(text);
update public.feature_flags set enabled = false, updated_at = now() where key in ('notify.web_push_enqueue', 'notify.app_push_enqueue', 'notify.web_push_cleanup') and enabled;
commit;
