-- 20261228094000 되돌리기. 멈춰 있던 정모는 다시 목록에 나옴. 들어온 정모 신고는 지우지 않음: 그래서 받는 종류(reports_target_type_check)는 넓힌 채로 둠.
begin;
drop policy if exists meetups_hold_gate on public.meetups;
drop trigger if exists meetup_hold_join on public.meetup_members;
drop trigger if exists report_restore on runningbom_private.report_decisions;
drop trigger if exists meet_notice_place on public.meet_notifications;
drop function if exists runningbom_private.meet_notice_place();
drop function if exists public.report_meetup(uuid, text, text);
drop function if exists public.cancel_meetup_report(uuid);
drop function if exists runningbom_private.meetup_report_queue(uuid);
drop function if exists public.my_held_meetups();
drop function if exists public.my_meetup_reports(integer);
drop table if exists runningbom_private.meetup_report_cancels;
drop function if exists runningbom_private.report_restore();
drop function if exists runningbom_private.meetup_hold_join();
drop function if exists runningbom_private.meetup_shown(uuid, uuid);
drop table if exists runningbom_private.meetup_holds;
create or replace function runningbom_private.quarantine_reported_message() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.message_id::text,3));
 if (select count(distinct reporter_id) from public.chat_reports where message_id=new.message_id)>=3 then
  update public.chat_messages set status='QUARANTINED' where id=new.message_id;
  insert into runningbom_private.review_queue(target_type,target_id,reason) values('CHAT',new.message_id,'서로 다른 확인된 회원 3명의 신고') on conflict do nothing;
 end if;
 return new;
end;$$;
revoke all on function runningbom_private.quarantine_reported_message() from public,anon,authenticated;
commit;
