-- 되돌리기: 20261211090300_v2s_room_channel_retention.sql — 방 정보 채널 트리거 · 톡 정리 함수를 지움. 스위치 줄은 남김(꺼진 채).
begin;
drop trigger if exists zz_room_broadcast_info on public.chat_rooms;
drop function if exists runningbom_private.broadcast_chat_room();
drop function if exists runningbom_private.chat_retention_sweep(timestamptz, boolean);
update public.feature_flags set enabled = false, updated_at = now() where key = 'meet.chat_retention' and enabled;
commit;
