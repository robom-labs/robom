-- 되돌리기 ⑧ 20261210090700_ov13_safety_realtime — 차단·신고 횟수 트리거, 방 채널 실시간, 안 읽은 수 함수 없앰.
begin;
drop trigger if exists blocks_rate_guard on public.blocks;
drop function if exists runningbom_private.blocks_rate_guard();
drop trigger if exists chat_reports_rate_guard on public.chat_reports;
drop function if exists runningbom_private.chat_reports_rate_guard();
drop trigger if exists zz_room_broadcast on public.chat_messages;
drop function if exists runningbom_private.broadcast_chat_message();
do $$ begin
  if to_regclass('realtime.messages') is not null then execute 'drop policy if exists robom_room_channel_read on realtime.messages'; end if;
end $$;
drop function if exists public.count_my_unread_by_room();
delete from public.feature_flags where key = 'meet.room_broadcast';
commit;
