-- 차단하거나 내보낸 뒤의 정모. 더하기만(있는 함수와 표는 안 고침).
--   1) 연 사람과 참석하는 사람 사이에 차단이 생기면: 참석이 취소되고 자리가 빔. 누가 차단했는지와 상관없이 같음.
--   2) 톡방에서 내보내면(다시 못 들어옴): 그 방의 정모와, 그 방이 딸린 정모의 참석이 취소됨. 그 방의 정모에 새로 참석도 못 함.
--      내보낸 사람이 연 정모는 그대로 두고 방과의 연결만 뗌.
--   3) 참석하는 사람끼리의 차단은 아무도 안 뺌.
--   온도와 노쇼에는 안 셈. 차단이나 내보내기를 푼다고 참석이 저절로 돌아오지는 않음(다시 참석하면 됨).
-- 70초 지난 것만 2분마다 봄: 화면의 실행 취소(1분) 안에 되돌리면 아무 일도 없음.
-- 알림: 있는 종류 meetup_cancelled 에 reason = 'removed'. 스스로 차단한 사람에게는 안 보냄. 차단이나 내보내기라는 말은 안 적음.
-- 먼저 있어야 하는 것: 20261212100000. 20261227* 와는 어느 쪽이 먼저여도 됨.
-- 되돌리기: supabase/rollback/20261228092000_v2s_meet_part_ways_down.sql
begin;

create or replace function runningbom_private.meet_barred(p_meetup uuid, p_user uuid, p_before timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_room_bans b where b.user_id = p_user and b.lifted_at is null and b.created_at <= p_before
    and (b.room_id = (select m.room_id from public.meetups m where m.id = p_meetup)
      or b.room_id in (select r.id from public.chat_rooms r where r.meetup_id = p_meetup and r.room_type = 'meetup')));
$$;

create or replace function runningbom_private.meet_part_ways(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; m public.meetups%rowtype; v_before timestamptz := p_now - interval '70 seconds'; v_out integer := 0; v_unlinked integer := 0; v_self boolean; v_block boolean;
begin
  for x in select mm.meetup_id, mm.user_id from public.meetups t join public.meetup_members mm on mm.meetup_id = t.id
           where t.status in ('recruiting', 'confirmed') and t.starts_at > p_now and mm.status = 'going' and not mm.is_host
             and (exists (select 1 from public.blocks b where b.blocker_id = t.host_id and b.blocked_id = mm.user_id and b.created_at <= v_before)
               or exists (select 1 from public.blocks b where b.blocker_id = mm.user_id and b.blocked_id = t.host_id and b.created_at <= v_before)
               or (t.room_id is not null and exists (select 1 from public.chat_room_bans b where b.room_id = t.room_id and b.user_id = mm.user_id and b.lifted_at is null and b.created_at <= v_before))
               or exists (select 1 from public.chat_rooms r join public.chat_room_bans b on b.room_id = r.id
                          where r.meetup_id = t.id and r.room_type = 'meetup' and b.user_id = mm.user_id and b.lifted_at is null and b.created_at <= v_before))
           order by mm.meetup_id, mm.user_id limit 500 loop
    select * into m from public.meetups where id = x.meetup_id for update skip locked;
    if not found or m.status not in ('recruiting', 'confirmed') or m.starts_at <= p_now then continue; end if;   -- 지금 쓰는 중이면 다음 번에
    v_self := exists (select 1 from public.blocks b where b.blocker_id = x.user_id and b.blocked_id = m.host_id and b.created_at <= v_before);
    v_block := v_self or exists (select 1 from public.blocks b where b.blocker_id = m.host_id and b.blocked_id = x.user_id and b.created_at <= v_before);
    if not v_block and not runningbom_private.meet_barred(m.id, x.user_id, v_before) then continue; end if;       -- 그 사이에 풀림
    update public.meetup_members set status = 'cancelled', updated_at = now() where meetup_id = m.id and user_id = x.user_id and status = 'going';
    if not found then continue; end if;
    delete from runningbom_private.talk_meetup_leaders where meetup_id = m.id and user_id = x.user_id;
    perform runningbom_private.recount_meetup(m.id);
    perform runningbom_private.v2s_sync_meetup_room(m.id, x.user_id, false);
    if not v_self then
      perform runningbom_private.notify(x.user_id, 'meetup_cancelled', m.id::text, jsonb_build_object('title', m.title, 'starts_at', m.starts_at, 'reason', 'removed'));
    end if;
    v_out := v_out + 1;
  end loop;
  update public.meetups t set room_id = null
  where t.status in ('recruiting', 'confirmed') and t.starts_at > p_now and t.room_id is not null
    and exists (select 1 from public.chat_room_bans b where b.room_id = t.room_id and b.user_id = t.host_id and b.lifted_at is null and b.created_at <= v_before);
  get diagnostics v_unlinked = row_count;
  return jsonb_build_object('left', v_out, 'unlinked', v_unlinked);
end $$;

create or replace function runningbom_private.meet_join_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if runningbom_private.meet_barred(new.meetup_id, new.user_id, now()) then perform runningbom_private.fail('MEETUP_NOT_OPEN', '참석 마감'); end if;
  return new;
end $$;
drop trigger if exists meet_join_gate on public.meetup_members;
create trigger meet_join_gate before insert or update of status on public.meetup_members for each row
  when (new.status = 'going' and not new.is_host) execute function runningbom_private.meet_join_gate();

revoke all on function runningbom_private.meet_barred(uuid, uuid, timestamptz), runningbom_private.meet_part_ways(timestamptz), runningbom_private.meet_join_gate()
  from public, anon, authenticated;
grant execute on function runningbom_private.meet_part_ways(timestamptz) to service_role;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('runningbom-meet-part-ways', '*/2 * * * *', 'select runningbom_private.meet_part_ways()');
  end if;
end $$;

commit;
