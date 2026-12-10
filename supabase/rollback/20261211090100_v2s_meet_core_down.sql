-- 되돌리기: 20261211090100_v2s_meet_core.sql — 다시 만든 함수 8개를 v24 그대로 되돌리고, 새 함수·트리거를 지움.
-- 남기는 것(지우면 자료가 사라짐): meetups · chat_rooms 의 새 칸과 제약·색인(pace_groups_ok 는 제약이 써서 남김) ·
--   새로 생긴 방(동네 · 정모 · 대회 · 주제)과 멤버 · 스위치 줄(meet.room_min_members · meet.crew_quiet_close).
--   되돌린 뒤의 옛 함수는 새 칸을 모름: 정모 방(kind crew)은 옛 한도 셈에 들어가고, 새 칸 인원·최소 인원은 안 봄(옛 칸 4~30 · 3명).
-- 순서: 20261211090300 → 20261211090200 → 이 파일 → 20261211090000 의 _down.
begin;

drop trigger if exists v2s_room_quiet_reset on public.chat_messages;
drop function if exists runningbom_private.v2s_room_quiet_reset();
drop function if exists public.list_room_groups(text);
drop function if exists public.admin_create_topic_room(text, text);
drop function if exists public.join_race_room(text, boolean);
drop function if exists public.admin_upsert_race_room(text, text, date, text, text);
drop function if exists public.join_dong_room(text, boolean);
drop function if exists public.create_meetup_at(jsonb);

-- runningbom_private.recount_room: v24_meet_safety 그대로(줄 660~684)
create or replace function runningbom_private.recount_room(p_room text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; n integer; v_next text; u record;
begin
  select * into r from public.chat_rooms where id = p_room for update;
  if not found then return null; end if;
  select count(*) into n from public.chat_members where room_id = p_room;
  v_next := r.status;
  if r.kind <> 'legacy' then
    if r.status in ('recruiting', 'paused') and n >= 3 then v_next := 'open';
    elsif r.status = 'open' and n < 3 then v_next := 'paused';
    end if;
  end if;
  update public.chat_rooms set member_count = n, status = v_next,
    opened_at = case when v_next = 'open' and r.status <> 'open' then coalesce(r.opened_at, now()) else opened_at end
  where id = p_room;
  if v_next <> r.status then
    perform runningbom_private.log_room_action(p_room, null, null, case v_next when 'open' then 'open' else 'pause' end);
    for u in select user_id from public.chat_members where room_id = p_room loop
      perform runningbom_private.notify(u.user_id, case v_next when 'open' then 'room_opened' else 'room_paused' end, p_room,
        jsonb_build_object('title', r.title));
    end loop;
  end if;
  return v_next;
end $$;

-- runningbom_private.meet_guard_chat_message: v24_meet_safety 그대로(줄 908~950)
create or replace function runningbom_private.meet_guard_chat_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_role text; v_muted timestamptz; n integer;
begin
  select * into r from public.chat_rooms where id = new.room_id;
  if not found then perform runningbom_private.fail('ROOM_NOT_FOUND'); end if;
  if runningbom_private.is_sanctioned(new.sender_id) then
    perform runningbom_private.fail('SANCTIONED', '이용 제한 중 · 보내기 막힘');
  end if;
  -- 이모티콘: 쓰는 세트·그림인지, 같은 방에서 내 마지막 3개가 모두 이모티콘이면 막음(연속 3개까지).
  if new.sticker_id is not null then
    if not exists (select 1 from public.stickers s join public.sticker_sets ss on ss.id = s.set_id
                   where s.id = new.sticker_id and s.status = 'ACTIVE' and ss.status = 'ACTIVE') then
      perform runningbom_private.fail('STICKER_NOT_AVAILABLE');
    end if;
    if (select count(*) filter (where x.sticker_id is not null) = 3 and count(*) = 3
        from (select m.sticker_id from public.chat_messages m
              where m.room_id = new.room_id and m.sender_id = new.sender_id
              order by m.created_at desc limit 3) x) then
      perform runningbom_private.fail('STICKER_LIMIT', '이모티콘 연속 3개까지');
    end if;
  end if;
  -- 옛 앱 방: 스위치를 켜기 전에는 가림·제재·이모티콘 한도만(앱 0.23.8 톡 화면이 깨지지 않게).
  if r.kind = 'legacy' and not runningbom_private.flag_on('meet.legacy_rooms_enforce') then
    return new;
  end if;
  if not runningbom_private.meet_age_ok_for(new.sender_id) then
    perform runningbom_private.fail('MEET_AGE_REQUIRED', '만 19세부터');
  end if;
  select m.role, m.muted_until into v_role, v_muted from public.chat_members m
  where m.room_id = new.room_id and m.user_id = new.sender_id;
  if v_role is null then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  if r.status <> 'open' then
    perform runningbom_private.fail('ROOM_NOT_OPEN', case r.status when 'recruiting' then '3명 모이면 열림'
      when 'paused' then '3명 미만 · 대화 멈춤' else '닫힌 방' end);
  end if;
  select count(*) into n from public.chat_members where room_id = new.room_id;
  if n < 3 then perform runningbom_private.fail('ROOM_NEEDS_3', '3명 이상 방만 대화'); end if;   -- 1:1 막기
  if v_muted is not null and v_muted > now() then
    perform runningbom_private.fail('MUTED', '말 막힘 · ' || to_char(v_muted at time zone 'Asia/Seoul', 'MM.DD HH24:MI') || '까지');
  end if;
  return new;
end $$;

-- public.create_crew_room: v24_meet_safety 그대로(줄 1192~1241)
create or replace function public.create_crew_room(p_title text, p_description text default '', p_rules text default '',
  p_region_code text default null, p_rules_agreed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_id text; v_sido text; v_owned integer; v_joined integer; v_created timestamptz; v_limit integer;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p_rules_agreed is not true then perform runningbom_private.fail('RULES_REQUIRED', '규칙 3줄 동의 필요'); end if;
  if char_length(trim(coalesce(p_title, ''))) not between 2 and 30 then raise exception 'invalid title' using errcode = '22023'; end if;
  if char_length(coalesce(p_description, '')) > 300 or char_length(coalesce(p_rules, '')) > 300 then raise exception 'invalid text' using errcode = '22023'; end if;
  if p_region_code is not null then
    select sido into v_sido from public.regions where code = p_region_code;
    if v_sido is null then raise exception 'invalid region' using errcode = '22023'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('room-create:' || v_uid::text, 8));
  -- 조건(스위치 crew.create_conditions 를 켰을 때만)
  if runningbom_private.flag_on('crew.create_conditions') then
    select created_at into v_created from auth.users where id = v_uid;
    if v_created > now() - interval '14 days' then perform runningbom_private.fail('ACCOUNT_TOO_NEW', '가입 14일부터'); end if;
    if runningbom_private.level_for(v_uid) < 5 and runningbom_private.runs_for(v_uid) < 10 then
      perform runningbom_private.fail('LEVEL_OR_RUNS', 'Lv.5 또는 기록 10번부터');
    end if;
    if runningbom_private.temp_for(v_uid) < 37.0 then perform runningbom_private.fail('TEMP_TOO_LOW', '37.0°부터'); end if;
    if runningbom_private.recent_sanction(v_uid, 90) then perform runningbom_private.fail('RECENT_SANCTION', '최근 90일 제재 없음 필요'); end if;
  end if;
  -- 한도(늘 켜짐)
  -- 한도(늘 켜짐, 무료 1·3 / 프리미엄 5·30, null = 무제한)
  select count(*) into v_owned from public.chat_rooms where owner_id = v_uid and kind = 'crew' and status <> 'closed';
  v_limit := runningbom_private.limit_for(v_uid, 'crew_rooms_owned');
  if v_limit is not null and v_owned >= v_limit then
    perform runningbom_private.fail('LIMIT_CREW_ROOMS_OWNED', '운영 크루방 한도');
  end if;
  select count(*) into v_joined from public.chat_members m join public.chat_rooms r on r.id = m.room_id
  where m.user_id = v_uid and r.kind = 'crew' and r.status <> 'closed';
  v_limit := runningbom_private.limit_for(v_uid, 'chat_rooms');
  if v_limit is not null and v_joined >= v_limit then
    perform runningbom_private.fail('LIMIT_CHAT_ROOMS', '톡방 한도');
  end if;

  v_id := runningbom_private.new_room_id();
  insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, sido, region_code, description, rules,
                                member_count, recruit_deadline)
  values (v_id, trim(p_title), 'crew', false, 'recruiting', v_uid, v_sido, p_region_code,
          coalesce(p_description, ''), coalesce(p_rules, ''), 1, now() + interval '7 days');
  insert into public.chat_members(room_id, user_id, role) values (v_id, v_uid, 'leader');
  perform runningbom_private.record_community_rules();
  perform runningbom_private.log_room_action(v_id, v_uid, null, 'create');
  return (select jsonb_build_object('room_id', r.id, 'status', r.status, 'recruit_deadline', r.recruit_deadline,
            'title', r.title, 'masked', r.masked, 'mask_kinds', to_jsonb(r.mask_kinds))
          from public.chat_rooms r where r.id = v_id);
end $$;

-- public.join_room: v24_meet_safety 그대로(줄 1243~1277)
create or replace function public.join_room(p_room_id text, p_rules_agreed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; r public.chat_rooms%rowtype; v_joined integer; v_status text; v_limit integer;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p_rules_agreed is not true then perform runningbom_private.fail('RULES_REQUIRED', '규칙 3줄 동의 필요'); end if;
  select * into r from public.chat_rooms where id = p_room_id for update;
  if not found then perform runningbom_private.fail('ROOM_NOT_FOUND'); end if;
  if r.status = 'closed' then perform runningbom_private.fail('ROOM_CLOSED', '닫힌 방'); end if;
  if exists (select 1 from public.chat_members where room_id = p_room_id and user_id = v_uid) then
    return jsonb_build_object('room_id', p_room_id, 'status', r.status, 'already', true);
  end if;
  if exists (select 1 from public.chat_room_bans b where b.room_id = p_room_id and b.user_id = v_uid and b.lifted_at is null) then
    perform runningbom_private.fail('ROOM_BANNED', '이 방은 다시 못 들어감');
  end if;
  if r.owner_id is not null and exists (select 1 from public.blocks b
      where (b.blocker_id = v_uid and b.blocked_id = r.owner_id) or (b.blocker_id = r.owner_id and b.blocked_id = v_uid)) then
    perform runningbom_private.fail('ROOM_NOT_FOUND');
  end if;
  -- 한도: 크루방만 셈. 공식 동네방·옛 방은 만 19세만 보면 들어감(§15-5).
  if r.kind = 'crew' then
    perform pg_advisory_xact_lock(hashtextextended('room-join:' || v_uid::text, 9));
    select count(*) into v_joined from public.chat_members m join public.chat_rooms x on x.id = m.room_id
    where m.user_id = v_uid and x.kind = 'crew' and x.status <> 'closed';
    v_limit := runningbom_private.limit_for(v_uid, 'chat_rooms');   -- 무료 3 · 프리미엄 30 · null = 무제한
    if v_limit is not null and v_joined >= v_limit then
      perform runningbom_private.fail('LIMIT_CHAT_ROOMS', '톡방 한도');
    end if;
  end if;
  insert into public.chat_members(room_id, user_id, role) values (p_room_id, v_uid, 'member');
  perform runningbom_private.record_community_rules();
  v_status := runningbom_private.recount_room(p_room_id);
  return jsonb_build_object('room_id', p_room_id, 'status', v_status,
    'member_count', (select member_count from public.chat_rooms where id = p_room_id));
end $$;

-- runningbom_private.recount_meetup: v24_meet_safety 그대로(줄 686~691)
create or replace function runningbom_private.recount_meetup(p_meetup uuid) returns integer
language sql security definer set search_path = '' as $$
  update public.meetups m set going_count = (select count(*) from public.meetup_members x
    where x.meetup_id = p_meetup and x.status in ('going', 'attended'))
  where m.id = p_meetup returning m.going_count;
$$;

-- public.join_meetup: v24_meet_safety 그대로(줄 1376~1400)
create or replace function public.join_meetup(p_meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype; v_ban timestamptz; v_prev text;
begin
  v_uid := runningbom_private.require_meet_ready();
  v_ban := runningbom_private.meetup_join_banned_until(v_uid);
  if v_ban is not null then
    perform runningbom_private.fail('MEETUP_JOIN_BANNED', '정모 막힘 · ' || to_char(v_ban at time zone 'Asia/Seoul', 'MM.DD') || '까지');
  end if;
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found or m.status not in ('recruiting', 'confirmed') or m.starts_at <= now() then
    perform runningbom_private.fail('MEETUP_NOT_OPEN', '참석 마감');
  end if;
  if exists (select 1 from public.blocks b where (b.blocker_id = v_uid and b.blocked_id = m.host_id)
                                             or (b.blocker_id = m.host_id and b.blocked_id = v_uid)) then
    perform runningbom_private.fail('MEETUP_NOT_OPEN', '참석 마감');
  end if;
  select status into v_prev from public.meetup_members where meetup_id = p_meetup_id and user_id = v_uid;
  if v_prev = 'going' then return jsonb_build_object('meetup_id', p_meetup_id, 'already', true); end if;
  if v_prev = 'late_cancel' then perform runningbom_private.fail('MEETUP_REJOIN_BLOCKED', '늦은 취소 뒤 다시 참석 불가'); end if;
  if m.going_count >= m.capacity then perform runningbom_private.fail('MEETUP_FULL', '자리 없음'); end if;
  insert into public.meetup_members(meetup_id, user_id, status) values (p_meetup_id, v_uid, 'going')
  on conflict (meetup_id, user_id) do update set status = 'going', updated_at = now();
  return jsonb_build_object('meetup_id', p_meetup_id, 'going_count', runningbom_private.recount_meetup(p_meetup_id));
end $$;

-- public.leave_meetup: v24_meet_safety 그대로(줄 1403~1424)
create or replace function public.leave_meetup(p_meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.meetups%rowtype; v_late boolean;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
  if m.host_id = v_uid then perform runningbom_private.fail('HOST_USE_CANCEL', '방장은 정모 취소로'); end if;
  if not exists (select 1 from public.meetup_members where meetup_id = p_meetup_id and user_id = v_uid and status = 'going') then
    return jsonb_build_object('left', false);
  end if;
  if m.status not in ('recruiting', 'confirmed') or m.starts_at <= now() then
    perform runningbom_private.fail('MEETUP_NOT_OPEN', '출발 뒤 취소 불가');
  end if;
  v_late := now() > m.starts_at - interval '2 hours';
  update public.meetup_members set status = case when v_late then 'late_cancel' else 'cancelled' end, updated_at = now()
  where meetup_id = p_meetup_id and user_id = v_uid;
  if v_late then
    perform runningbom_private.temp_add(v_uid, -0.3, 'meetup_late_cancel', p_meetup_id::text, null, m.title);
  end if;
  return jsonb_build_object('left', true, 'late', v_late, 'going_count', runningbom_private.recount_meetup(p_meetup_id));
end $$;

-- runningbom_private.meet_sweep: v24_meet_safety 그대로(줄 2071~2120)
create or replace function runningbom_private.meet_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; u record; v_cancel integer := 0; v_confirm integer := 0; v_closed integer := 0; v_moved integer := 0; v_next uuid;
begin
  for x in select * from public.meetups where status = 'recruiting' and starts_at <= p_now + interval '2 hours'
           order by starts_at for update skip locked loop
    if x.going_count < 3 then
      update public.meetups set status = 'cancelled', cancel_reason = 'not_enough' where id = x.id;
      for u in select user_id from public.meetup_members where meetup_id = x.id and status = 'going' loop
        perform runningbom_private.notify(u.user_id, 'meetup_cancelled', x.id::text, jsonb_build_object('title', x.title, 'reason', 'not_enough'));
      end loop;
      v_cancel := v_cancel + 1;
    else
      update public.meetups set status = 'confirmed' where id = x.id;
      for u in select user_id from public.meetup_members where meetup_id = x.id and status = 'going' loop
        perform runningbom_private.notify(u.user_id, 'meetup_confirmed', x.id::text, jsonb_build_object('title', x.title));
      end loop;
      v_confirm := v_confirm + 1;
    end if;
  end loop;
  update public.meetups set status = 'completed' where status = 'confirmed' and attendance_checked_at is null
    and starts_at < p_now - interval '30 hours';   -- 출석 확인 안 함 = 온도 변화 없음

  for x in select * from public.chat_rooms where kind = 'crew'
           and ((status = 'recruiting' and recruit_deadline <= p_now) or (status <> 'closed' and close_at <= p_now))
           for update skip locked loop
    update public.chat_rooms set status = 'closed', closed_at = p_now where id = x.id;
    perform runningbom_private.log_room_action(x.id, null, null, 'close',
      case when x.status = 'recruiting' and x.recruit_deadline <= p_now then 'recruit_timeout' else 'close_notice_done' end);
    for u in select user_id from public.chat_members where room_id = x.id loop
      perform runningbom_private.notify(u.user_id, 'room_closed', x.id, jsonb_build_object('title', x.title));
    end loop;
    v_closed := v_closed + 1;
  end loop;

  for x in select r.id, m.user_id as leader_id from public.chat_rooms r
           join public.chat_members m on m.room_id = r.id and m.role = 'leader'
           where r.kind = 'crew' and r.status <> 'closed' and m.last_active_at < p_now - interval '30 days' loop
    v_next := runningbom_private.pick_successor(x.id, x.leader_id);
    if v_next is not null then
      update public.chat_members set role = 'member' where room_id = x.id and user_id = x.leader_id;
      update public.chat_members set role = 'leader' where room_id = x.id and user_id = v_next;
      update public.chat_rooms set owner_id = v_next where id = x.id;
      perform runningbom_private.log_room_action(x.id, null, v_next, 'auto_transfer', 'leader_inactive_30d');
      perform runningbom_private.notify(v_next, 'room_leader_changed', x.id, jsonb_build_object('auto', true));
      v_moved := v_moved + 1;
    end if;
  end loop;
  return jsonb_build_object('meetups_cancelled', v_cancel, 'meetups_confirmed', v_confirm, 'rooms_closed', v_closed, 'leaders_moved', v_moved);
end $$;

drop function if exists runningbom_private.v2s_sync_meetup_room(uuid, uuid, boolean);
drop function if exists runningbom_private.room_min_members();
drop function if exists runningbom_private.room_type_of(text, text);
drop function if exists runningbom_private.v2s_new_room_id(text);

-- 정말 지워야 할 때만(백업 뒤, 자료가 사라짐):
--   alter table public.meetups drop constraint if exists meetups_v2s_pin_check, drop constraint if exists meetups_v2s_pace_groups_check,
--     drop constraint if exists meetups_v2s_distance_check, drop constraint if exists meetups_v2s_capacity_check,
--     drop constraint if exists meetups_v2s_min_members_check, drop constraint if exists meetups_v2s_going_check;
--   alter table public.meetups drop column if exists pin_lat, drop column if exists pin_lon, drop column if exists pin_label,
--     drop column if exists pace_groups, drop column if exists distance_m2, drop column if exists capacity2,
--     drop column if exists min_members2, drop column if exists going_count2;
--   drop function if exists runningbom_private.pace_groups_ok(text[]);
--   (chat_rooms 새 칸은 새 방이 쓰므로 방을 먼저 정리한 뒤에만)
commit;
