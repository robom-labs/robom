-- 되돌리기: 20261227090000_v2s_talk_more.sql
-- 없어지는 것: 답장 이음 · 투표와 고른 것 · 위치 · 사진 기록 · 친구 · 자리 알림 · 정모 고친 기록. 말 본문(「사진」 「투표: …」)은 chat_messages 에 남음.
-- 먼저: 스위치 일곱을 끄고, 통 runningbom-talk 의 파일을 Storage API 로 비움(표에서 지우지 않음). 빈 통은 그 뒤 화면에서 지움.
-- 남기는 것: meet_notifications.kind 의 넓힌 값(이미 보낸 알림 줄이 있어서).
begin;
drop policy if exists runningbom_talk_upload on storage.objects;
drop policy if exists runningbom_talk_read on storage.objects;
drop trigger if exists talk_photo_reported on public.chat_reports;
drop trigger if exists zz_seat_alert_fire on public.meetups;
drop trigger if exists friend_cut_on_block on public.blocks;
drop function if exists public.send_reply(text, text, uuid), public.send_poll(text, text, text[], boolean), public.vote_poll(uuid, integer[]), public.close_poll(uuid),
  public.send_place(text, double precision, double precision, text), public.send_photo(text, text, integer, integer), public.message_extras(uuid[]),
  public.admin_decide_talk_photo(uuid, boolean), public.edit_meetup(uuid, jsonb), public.set_seat_alert(uuid, boolean), public.my_seat_alerts(),
  public.set_friend(uuid, boolean), public.my_friends(),
  public.photo_trash_take(integer), public.photo_trash_done(text[]);
drop table if exists runningbom_private.talk_replies, runningbom_private.talk_photos, runningbom_private.talk_photo_trash, runningbom_private.talk_poll_votes,
  runningbom_private.talk_polls, runningbom_private.talk_places, runningbom_private.meetup_edits, runningbom_private.meetup_seat_alerts, runningbom_private.friends;
drop function if exists runningbom_private.need_flag(text), runningbom_private.clean_line(text, integer, integer, text), runningbom_private.talk_sees(uuid),
  runningbom_private.talk_put(text, uuid, text), runningbom_private.talk_photo_gone(), runningbom_private.talk_photo_expire(), runningbom_private.talk_photo_reported(), runningbom_private.seat_alert_fire(),
  runningbom_private.friend_cut_on_block(), runningbom_private.chat_photo_upload_ok(text), runningbom_private.chat_photo_read_ok(text);
delete from public.feature_flags where key in ('talk.reply', 'talk.photo', 'talk.poll', 'talk.place', 'meet.edit', 'meet.seat_alert', 'friend.on');
commit;
