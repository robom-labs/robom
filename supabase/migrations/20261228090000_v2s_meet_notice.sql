-- 정모 알림 두 가지. 더하기만(표와 자료는 안 고침).
--   1) 회원이 탈퇴를 누르면: 그 회원이 연 앞으로의 정모는 바로 취소로 바뀌고 참석하는 사람에게 취소 알림.
--      그 회원이 참석하던 앞으로의 정모는 자리를 비움. 남은 것은 계정이 지워지는 순간 한 번 더 봄.
--   2) 하루 앞 알림의 장소: 지도에서 고른 곳이면 그 이름(pin_label). 취소 예고의 사람 수는 그 정모의 최소 인원으로 봄.
-- 다시 쓰는 함수: runningbom_private.meet_notify_sweep(20261207110000). 부르는 예약과 돌려주는 모양은 그대로.
-- 먼저 있어야 하는 것: 20261211090100. 20261227* 와는 어느 쪽이 먼저여도 됨.
-- 되돌리기: supabase/rollback/20261228090000_v2s_meet_notice_down.sql
begin;

-- 1. 탈퇴 ----------------------------------------------------------------------------------------------------
create or replace function runningbom_private.meet_close_for(p_user uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare m record; n integer := 0;
begin
  for m in select x.id, x.title from public.meetups x
           where x.host_id = p_user and x.status in ('recruiting', 'confirmed') and x.starts_at > now() order by x.id for update loop
    update public.meetups set status = 'cancelled', cancel_reason = 'host' where id = m.id;
    perform runningbom_private.notify(u.user_id, 'meetup_cancelled', m.id::text, jsonb_build_object('title', m.title, 'reason', 'host'))
    from public.meetup_members u where u.meetup_id = m.id and u.status = 'going' and u.user_id <> p_user;
    n := n + 1;
  end loop;
  for m in select x.id from public.meetups x
           where x.host_id <> p_user and x.status in ('recruiting', 'confirmed') and x.starts_at > now()
             and exists (select 1 from public.meetup_members u where u.meetup_id = x.id and u.user_id = p_user and u.status = 'going')
           order by x.id for update loop
    update public.meetup_members set status = 'cancelled', updated_at = now() where meetup_id = m.id and user_id = p_user and status = 'going';
    perform runningbom_private.recount_meetup(m.id);
    perform runningbom_private.v2s_sync_meetup_room(m.id, p_user, false);
  end loop;
  return n;
end $$;

-- 알림이 안 되더라도 탈퇴는 그대로 됨.
create or replace function runningbom_private.meet_on_deletion_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform runningbom_private.meet_close_for(new.user_id);
  exception when others then raise warning 'meet_close_for: %', sqlstate;
  end;
  return new;
end $$;
drop trigger if exists meet_on_deletion_request on public.deletion_jobs;
create trigger meet_on_deletion_request after insert on public.deletion_jobs
  for each row execute function runningbom_private.meet_on_deletion_request();

create or replace function runningbom_private.meet_before_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform runningbom_private.notify(u.user_id, 'meetup_cancelled', old.id::text, jsonb_build_object('title', old.title, 'reason', 'host'))
    from public.meetup_members u where u.meetup_id = old.id and u.status = 'going' and u.user_id <> old.host_id;
  exception when others then raise warning 'meet_before_gone: %', sqlstate;
  end;
  return old;
end $$;
drop trigger if exists meet_before_gone on public.meetups;
create trigger meet_before_gone before delete on public.meetups for each row
  when (old.status in ('recruiting', 'confirmed') and old.starts_at > now()) execute function runningbom_private.meet_before_gone();

-- 2. 하루 앞 알림 ----------------------------------------------------------------------------------------------
create or replace function runningbom_private.meet_notify_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; u record; v_rem integer := 0; v_risk integer := 0; v_exp integer := 0; v_place text;
begin
  for x in select m.id, m.title, m.starts_at, m.host_id, m.status, m.meet_place_id, m.pin_label,
                  coalesce(m.going_count2, m.going_count)::integer as going, coalesce(m.min_members2, m.min_members)::integer as need
           from public.meetups m
           where m.status in ('recruiting', 'confirmed') and m.starts_at > p_now and m.starts_at <= p_now + interval '24 hours' loop
    v_place := coalesce(x.pin_label, (select p.name from public.meet_places p where p.id = x.meet_place_id));
    for u in select mm.user_id from public.meetup_members mm where mm.meetup_id = x.id and mm.status = 'going'
             and not exists (select 1 from public.meet_notifications n where n.user_id = mm.user_id and n.kind = 'meetup_reminder' and n.ref_id = x.id::text) loop
      perform runningbom_private.notify(u.user_id, 'meetup_reminder', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'place', v_place));
      v_rem := v_rem + 1;
    end loop;
    if x.status = 'recruiting' and x.going < x.need and x.starts_at <= p_now + interval '6 hours' and x.starts_at > p_now + interval '2 hours'
       and not exists (select 1 from public.meet_notifications n where n.user_id = x.host_id and n.kind = 'meetup_at_risk' and n.ref_id = x.id::text) then
      perform runningbom_private.notify(x.host_id, 'meetup_at_risk', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'going', x.going, 'need', x.need, 'cancel_at', x.starts_at - interval '2 hours'));
      v_risk := v_risk + 1;
    end if;
  end loop;
  for x in select r.id, r.title, r.recruit_deadline, r.member_count from public.chat_rooms r
           where r.kind = 'crew' and r.status = 'recruiting' and r.recruit_deadline > p_now and r.recruit_deadline <= p_now + interval '48 hours' loop
    for u in select m.user_id from public.chat_members m where m.room_id = x.id
             and not exists (select 1 from public.meet_notifications n where n.user_id = m.user_id and n.kind = 'room_recruit_expiring' and n.ref_id = x.id) loop
      perform runningbom_private.notify(u.user_id, 'room_recruit_expiring', x.id,
        jsonb_build_object('title', x.title, 'close_at', x.recruit_deadline, 'members', x.member_count));
      v_exp := v_exp + 1;
    end loop;
  end loop;
  return jsonb_build_object('reminders', v_rem, 'at_risk', v_risk, 'recruit_expiring', v_exp);
end $$;

revoke all on function runningbom_private.meet_close_for(uuid), runningbom_private.meet_on_deletion_request(), runningbom_private.meet_before_gone(),
  runningbom_private.meet_notify_sweep(timestamptz) from public, anon, authenticated;
grant execute on function runningbom_private.meet_notify_sweep(timestamptz) to service_role;

commit;
