-- 20261228091000 되돌리기. 사이트의 MEET_PIN_ANYWHERE_ON 이 켜져 있으면 먼저 끔. 그동안 열린 정모는 그대로.
begin;
drop trigger if exists meetups_vz_rules on public.meetups;
drop function if exists runningbom_private.meet_rules();
delete from public.feature_flags where key = 'meet.pin_anywhere';
commit;
