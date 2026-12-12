-- 되돌리기: 20261212160000_v2s_board_notify.sql — 트리거 · 함수를 지움. 알림 줄은 하나도 지우지 않음.
-- meet_notifications.kind 제약: board_comment · board_reply 줄이 하나도 없으면 옛 17개 모양 그대로 되돌림(= 바탕과 같음).
--   이미 그 줄이 있으면 넓힌 제약을 남김(줄을 지우지 않으려고) — NOTICE 로 알림. 넓은 제약은 옛 줄 · 옛 함수에 아무 영향 없음.
-- 20261212130000_v2s_board 되돌리기와 어느 순서로 해도 됨(이 트리거는 board_* 도우미를 부르지 않음).
begin;
drop trigger if exists board_notify_comment on public.comments;
drop function if exists runningbom_private.board_notify_comment();
drop function if exists runningbom_private.board_notify_one(uuid, text, uuid, text, uuid, uuid, timestamptz);

do $$
begin
  if exists (select 1 from public.meet_notifications where kind in ('board_comment', 'board_reply')) then
    raise notice 'meet_notifications 에 게시판 알림 줄이 있어 넓힌 kind 제약을 남김(줄은 그대로)';
  else
    alter table public.meet_notifications drop constraint if exists meet_notifications_kind_check;
    alter table public.meet_notifications add constraint meet_notifications_kind_check check (kind in (
      'meetup_confirmed', 'meetup_cancelled', 'room_opened', 'room_paused', 'room_closed',
      'room_close_notice', 'room_kicked', 'room_muted', 'room_leader_changed', 'sanction', 'meetup_join_ban',
      'appeal_result', 'place_request_result',
      'meetup_reminder',          -- 정모 24시간 전(참석자)
      'room_member_joined',       -- 크루방 새 멤버(방장·부방장)
      'room_recruit_expiring',    -- 모집 중 크루방 48시간 안 자동 닫힘(멤버)
      'meetup_at_risk'));         -- 출발 6시간 안 3명 미만 → 2시간 전 자동 취소 예고(연 사람)
  end if;
end $$;
commit;

-- 줄까지 지우려면(백업 + 피리님 OK 뒤에만):
--   delete from public.meet_notifications where kind in ('board_comment', 'board_reply');
--   그다음 위 파일을 다시 돌리면 제약도 옛 모양으로 돌아감.
