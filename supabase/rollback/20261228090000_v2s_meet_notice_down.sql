-- 20261228090000 되돌리기. 이미 보낸 알림과 이미 취소된 정모는 그대로 남음. meet_notify_sweep 은 20261207110000 그대로.
begin;
drop trigger if exists meet_on_deletion_request on public.deletion_jobs;
drop trigger if exists meet_before_gone on public.meetups;
drop function if exists runningbom_private.meet_on_deletion_request(), runningbom_private.meet_before_gone(), runningbom_private.meet_close_for(uuid);
create or replace function runningbom_private.meet_notify_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; u record; v_rem integer := 0; v_risk integer := 0; v_exp integer := 0; v_place text;
begin
  for x in select m.id, m.title, m.starts_at, m.host_id, m.going_count, m.status, m.meet_place_id from public.meetups m
           where m.status in ('recruiting', 'confirmed') and m.starts_at > p_now and m.starts_at <= p_now + interval '24 hours' loop
    select name into v_place from public.meet_places where id = x.meet_place_id;
    for u in select mm.user_id from public.meetup_members mm where mm.meetup_id = x.id and mm.status = 'going'
             and not exists (select 1 from public.meet_notifications n where n.user_id = mm.user_id and n.kind = 'meetup_reminder' and n.ref_id = x.id::text) loop
      perform runningbom_private.notify(u.user_id, 'meetup_reminder', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'place', v_place));
      v_rem := v_rem + 1;
    end loop;
    if x.status = 'recruiting' and x.going_count < 3 and x.starts_at <= p_now + interval '6 hours' and x.starts_at > p_now + interval '2 hours'
       and not exists (select 1 from public.meet_notifications n where n.user_id = x.host_id and n.kind = 'meetup_at_risk' and n.ref_id = x.id::text) then
      perform runningbom_private.notify(x.host_id, 'meetup_at_risk', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'going', x.going_count, 'cancel_at', x.starts_at - interval '2 hours'));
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
commit;
