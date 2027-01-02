-- 정모 규칙을 표에서도 지킴(약관 제14조). 더하기만: 있던 정모와 함수는 안 고침.
--   정원 4~30명, 최소 3명(연 사람 포함). 새로 정하거나 바꿀 때만 봄. 있던 정모의 다른 칸을 고칠 때는 안 걸림.
--   지도에서 고른 곳: 스위치 meet.pin_anywhere 가 켜졌을 때만. 꺼져 있으면 로봄 장소 목록에서만.
-- 켜는 때: 약관을 고쳐 알린 뒤 시행일. 사이트의 MEET_PIN_ANYWHERE_ON 보다 먼저 켜고, 끌 때는 나중에 끔.
--   update public.feature_flags set enabled = true, updated_at = now() where key = 'meet.pin_anywhere';
-- 먼저 있어야 하는 것: 20261212140000. 20261227* 와는 어느 쪽이 먼저여도 됨(정모 고치기에도 같이 걸림).
-- 되돌리기: supabase/rollback/20261228091000_v2s_meet_rules_down.sql
begin;

insert into public.feature_flags(key, enabled, payload) values
  ('meet.pin_anywhere', false, '{"note":"지도에서 고른 곳으로 정모 열기. 약관 시행일에 켬"}') on conflict (key) do nothing;

create or replace function runningbom_private.meet_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.meetups%rowtype;
begin
  if tg_op = 'UPDATE' then o := old; end if;
  if new.capacity2 is not null and new.capacity2 is distinct from o.capacity2 and new.capacity2 not between 4 and 30 then
    perform runningbom_private.fail('MEETUP_CAPACITY', '최대 인원 4~30명');
  end if;
  -- 더 작게 온 값은 3으로 올림(값을 안 보내는 화면도 그대로 열림).
  if new.min_members2 is not null and new.min_members2 is distinct from o.min_members2 then new.min_members2 := greatest(new.min_members2, 3::smallint); end if;
  if new.pin_lat is not null and (new.pin_lat, new.pin_lon, new.pin_label) is distinct from (o.pin_lat, o.pin_lon, o.pin_label)
     and not runningbom_private.flag_on('meet.pin_anywhere') then
    perform runningbom_private.fail('MEETUP_PLACE_NOT_PUBLIC', '로봄 장소 목록에서만');
  end if;
  return new;
end $$;
revoke all on function runningbom_private.meet_rules() from public, anon, authenticated;
drop trigger if exists meetups_vz_rules on public.meetups;
create trigger meetups_vz_rules before insert or update of capacity2, min_members2, pin_lat, pin_lon, pin_label on public.meetups
  for each row execute function runningbom_private.meet_rules();

commit;
