-- v2s(대개편 v2 · 13 서버 2차) 모임·톡방 핵심 — 더하기만(MASTER_PLAN_V2 ⑥-6 · ⑥-7 · 3-11 · 3-12 · ⑮)
--
-- 규칙(WORK_PACKAGES_V2 2장 10): 있는 표·칸·제약·자료는 지우지도 바꾸지도 않음. 넓혀야 하면 새 칸.
--   같은 이름·인자로 다시 만든 함수는 스위치가 꺼져 있으면(기본) 옛 동작과 똑같음. 새 칸이 빈 옛 줄도 옛 동작.
--
-- 1. 톡방 1명부터 — 스위치 meet.room_min_members(기본 꺼짐 = 옛 3명, 켜면 payload.min 명 · 1~3).
--    다시 만듦: recount_room · meet_guard_chat_message · create_crew_room · join_room · meet_sweep.
--    혼자일 때 도배 막기: 지금 규칙(30초 6개 · 5분 같은 말)에 "방에 나 혼자일 때 1분 3개"를 더함(SOLO_RATE_LIMIT).
-- 2. 정모 새 칸(meetups): pin_lat · pin_lon · pin_label · pace_groups · distance_m2 · capacity2 · min_members2 · going_count2.
--    (기획안의 `distance_m` 은 이미 있는 칸(1~50km 제약)이라 새 칸 이름을 distance_m2 로 함.)
--    새 함수 create_meetup_at(p jsonb): 지도 핀 또는 정모 장소 · 페이스 조 여러 개 · 거리 0.5~100km · 인원 2~100 · 최소 2~10.
--    안에서 옛 create_meetup 을 그대로 불러 검사(시간·한도·제재·장소)를 한 벌로 지키고, 옛 칸에는 옛 제약 안의 값을 넣음.
--    핀 정모의 meet_place_id(옛 칸, 비울 수 없음) = 핀에서 가장 가까운 정모 장소("기준 장소"). 화면은 pin_* 가 있으면 핀을 보여 줌.
--    다시 만듦: recount_meetup · join_meetup · leave_meetup(새 칸이 빈 옛 정모는 옛 동작).
-- 3. 방 5종: chat_rooms 새 칸 room_type(빈 값 = 옛 kind 로 읽음) · race_id · race_date · meetup_id · quiet_notice_at.
--    동네(시·군·구, 처음 들어갈 때 생김) · 정모(정모마다, 참석자만) · 크루 · 대회(운영 씨앗) · 주제(운영).
--    목록 함수 list_room_groups: 내 방 · 우리 동네 · 정모·대회 · 주제 4묶음 + 마지막 말 + 안 읽은 수.
--    닫히는 때(⑮): 정모 방 = 정모 3일 뒤 · 대회 방 = 대회 14일 뒤 · 크루 방 30일 조용하면 7일 예고 뒤(스위치 meet.crew_quiet_close, 기본 꺼짐).
--    닫힘 = 새 말만 막음(읽기는 그대로, 지금 규칙). 톡을 지우지 않음.
-- 되돌리기: supabase/rollback/20261211090100_v2s_meet_core_down.sql
begin;

-- 0. 스위치(전부 기본 꺼짐) ------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('meet.room_min_members', false, '{"min":1,"note":"켜면 방이 min명(1~3)부터 열림 · 끄면 옛 3명"}'),
  ('meet.crew_quiet_close', false, '{"days":30,"notice_days":7,"note":"크루 방이 days일 조용하면 notice_days일 예고 뒤 닫힘"}')
on conflict (key) do nothing;

-- 방이 열리는 최소 인원: 스위치 꺼짐 = 3(옛 규칙), 켜짐 = payload.min(1~3, 없으면 1).
create or replace function runningbom_private.room_min_members() returns integer
language sql stable security definer set search_path = '' as $$
  select case when coalesce(f.enabled, false)
              then least(3, greatest(1, case when f.payload ->> 'min' ~ '^[0-9]{1,2}$' then (f.payload ->> 'min')::integer else 1 end))
              else 3 end
  from (select (select x.enabled from public.feature_flags x where x.key = 'meet.room_min_members') as enabled,
               (select x.payload from public.feature_flags x where x.key = 'meet.room_min_members') as payload) f;
$$;
revoke all on function runningbom_private.room_min_members() from public, anon, authenticated;

-- 방 종류(새 칸이 빈 옛 방은 옛 kind 로): official → 동네(시·도 방) · crew → 크루 · legacy → 주제
create or replace function runningbom_private.room_type_of(p_kind text, p_room_type text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(p_room_type, case p_kind when 'official' then 'dong' when 'crew' then 'crew' else 'topic' end);
$$;
revoke all on function runningbom_private.room_type_of(text, text) from public, anon, authenticated;

-- 새 방 id: 방 id 제약('^[a-z-]{2,30}$')은 그대로 → 머리글자 + 영문 소문자 20자.
create or replace function runningbom_private.v2s_new_room_id(p_prefix text) returns text
language plpgsql volatile set search_path = '' as $$
declare v text;
begin
  if p_prefix !~ '^[a-z]-$' then raise exception 'bad room prefix' using errcode = '22023'; end if;
  loop
    v := p_prefix || (select string_agg(chr(97 + floor(random() * 26)::integer), '') from generate_series(1, 20));
    exit when not exists (select 1 from public.chat_rooms where id = v);
  end loop;
  return v;
end $$;
revoke all on function runningbom_private.v2s_new_room_id(text) from public, anon, authenticated;

-- 페이스 조: 'walkrun'(걷뛰) 또는 m:ss 2:30~12:59, 1~6조, 겹침 없음.
create or replace function runningbom_private.pace_groups_ok(p text[]) returns boolean
language sql immutable set search_path = '' as $$
  select p is not null and cardinality(p) between 1 and 6
    and (select count(distinct x) = count(*) from unnest(p) x)
    and not exists (select 1 from unnest(p) x where not (case
          when x = 'walkrun' then true
          when x ~ '^([2-9]|1[0-2]):[0-5][0-9]$' then (split_part(x, ':', 1)::integer * 60 + split_part(x, ':', 2)::integer) between 150 and 779
          else false end));
$$;
revoke all on function runningbom_private.pace_groups_ok(text[]) from public, anon;
grant execute on function runningbom_private.pace_groups_ok(text[]) to authenticated;   -- check 제약이 부름

-- 1. 새 칸 -------------------------------------------------------------------------------------------------
alter table public.meetups
  add column if not exists pin_lat double precision,
  add column if not exists pin_lon double precision,
  add column if not exists pin_label text,
  add column if not exists pace_groups text[],
  add column if not exists distance_m2 integer,
  add column if not exists capacity2 smallint,
  add column if not exists min_members2 smallint,
  add column if not exists going_count2 smallint;

alter table public.chat_rooms
  add column if not exists room_type text,
  add column if not exists race_id text,
  add column if not exists race_date date,
  add column if not exists meetup_id uuid,
  add column if not exists quiet_notice_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'meetups_v2s_pin_check') then
    alter table public.meetups add constraint meetups_v2s_pin_check check (
      (pin_lat is null and pin_lon is null and pin_label is null)
      or (pin_lat between 33 and 39 and pin_lon between 124 and 132 and char_length(pin_label) between 2 and 40));
    alter table public.meetups add constraint meetups_v2s_pace_groups_check
      check (pace_groups is null or runningbom_private.pace_groups_ok(pace_groups));
    alter table public.meetups add constraint meetups_v2s_distance_check check (distance_m2 is null or distance_m2 between 500 and 100000);
    alter table public.meetups add constraint meetups_v2s_capacity_check check (capacity2 is null or capacity2 between 2 and 100);
    alter table public.meetups add constraint meetups_v2s_min_members_check
      check (min_members2 is null or (min_members2 between 2 and 10 and (capacity2 is null or min_members2 <= capacity2)));
    alter table public.meetups add constraint meetups_v2s_going_check check (going_count2 is null or going_count2 between 0 and 100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'chat_rooms_v2s_room_type_check') then
    alter table public.chat_rooms add constraint chat_rooms_v2s_room_type_check
      check (room_type is null or room_type in ('dong', 'meetup', 'crew', 'race', 'topic'));
    -- 운영이 만드는 방(동네·대회·주제) = official · 회원이 만드는 방(크루·정모) = crew
    alter table public.chat_rooms add constraint chat_rooms_v2s_type_kind_check
      check (room_type is null or (room_type in ('dong', 'race', 'topic')) = (kind = 'official'));
    alter table public.chat_rooms add constraint chat_rooms_v2s_race_check
      check ((race_id is null or race_id ~ '^[a-z0-9][a-z0-9-]{1,119}$') and (race_id is null or room_type = 'race'));
    alter table public.chat_rooms add constraint chat_rooms_v2s_meetup_check check (meetup_id is null or room_type = 'meetup');
    alter table public.chat_rooms add constraint chat_rooms_v2s_meetup_fkey
      foreign key (meetup_id) references public.meetups(id) on delete set null;
  end if;
end $$;
create unique index if not exists chat_rooms_v2s_dong_region on public.chat_rooms(region_code) where room_type = 'dong';
create unique index if not exists chat_rooms_v2s_race on public.chat_rooms(race_id) where room_type = 'race';
create unique index if not exists chat_rooms_v2s_meetup on public.chat_rooms(meetup_id) where room_type = 'meetup';
create index if not exists chat_rooms_v2s_type_idx on public.chat_rooms(room_type, status) where room_type is not null;

-- 2. 1명부터 ------------------------------------------------------------------------------------------------
-- 멤버 수를 다시 세고 상태를 맞춤(옛 3 → room_min_members()). 스위치 꺼짐이면 옛 함수와 같음.
create or replace function runningbom_private.recount_room(p_room text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; n integer; v_next text; u record; v_min integer := runningbom_private.room_min_members();
begin
  select * into r from public.chat_rooms where id = p_room for update;
  if not found then return null; end if;
  select count(*) into n from public.chat_members where room_id = p_room;
  v_next := r.status;
  if r.kind <> 'legacy' then
    if r.status in ('recruiting', 'paused') and n >= v_min then v_next := 'open';
    elsif r.status = 'open' and n < v_min then v_next := 'paused';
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

-- 톡 보내기 지킴(옛 3 → room_min_members()) + 혼자일 때 1분 3개. 스위치 꺼짐이면 혼자인 방은 앞에서 막혀 옛 동작과 같음.
create or replace function runningbom_private.meet_guard_chat_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_role text; v_muted timestamptz; n integer; v_min integer;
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
  v_min := runningbom_private.room_min_members();
  if r.status <> 'open' then
    perform runningbom_private.fail('ROOM_NOT_OPEN', case r.status when 'recruiting' then v_min::text || '명 모이면 열림'
      when 'paused' then v_min::text || '명 미만 · 대화 멈춤' else '닫힌 방' end);
  end if;
  select count(*) into n from public.chat_members where room_id = new.room_id;
  if n < v_min then perform runningbom_private.fail('ROOM_NEEDS_3', v_min::text || '명 이상 방만 대화'); end if;   -- 옛 이름 그대로
  if v_muted is not null and v_muted > now() then
    perform runningbom_private.fail('MUTED', '말 막힘 · ' || to_char(v_muted at time zone 'Asia/Seoul', 'MM.DD HH24:MI') || '까지');
  end if;
  -- 혼자인 방: 1분에 3개까지(30초 6개 · 5분 같은 말은 앞 트리거 chat_message_guard 가 그대로 지킴)
  if n = 1 then
    perform pg_advisory_xact_lock(hashtextextended('solo:' || new.sender_id::text, 15));
    if (select count(*) from public.chat_messages m where m.room_id = new.room_id and m.sender_id = new.sender_id
          and m.created_at > now() - interval '1 minute') >= 3 then
      perform runningbom_private.fail('SOLO_RATE_LIMIT', '혼자인 방은 1분에 3개까지');
    end if;
  end if;
  return new;
end $$;

-- 크루방 만들기: 옛 함수 + (1) 한도는 크루 방만 셈(정모 방은 안 셈) (2) 만든 뒤 recount_room — 스위치 꺼짐이면 1명이라 모집 중 그대로.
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
  -- 한도(늘 켜짐, 무료 1·3 / 프리미엄 5·30, null = 무제한). 크루 방만 셈(room_type 이 빈 옛 방 = 크루).
  select count(*) into v_owned from public.chat_rooms
  where owner_id = v_uid and kind = 'crew' and coalesce(room_type, 'crew') = 'crew' and status <> 'closed';
  v_limit := runningbom_private.limit_for(v_uid, 'crew_rooms_owned');
  if v_limit is not null and v_owned >= v_limit then
    perform runningbom_private.fail('LIMIT_CREW_ROOMS_OWNED', '운영 크루방 한도');
  end if;
  select count(*) into v_joined from public.chat_members m join public.chat_rooms r on r.id = m.room_id
  where m.user_id = v_uid and r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' and r.status <> 'closed';
  v_limit := runningbom_private.limit_for(v_uid, 'chat_rooms');
  if v_limit is not null and v_joined >= v_limit then
    perform runningbom_private.fail('LIMIT_CHAT_ROOMS', '톡방 한도');
  end if;

  v_id := runningbom_private.new_room_id();
  insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, sido, region_code, description, rules,
                                member_count, recruit_deadline, room_type)
  values (v_id, trim(p_title), 'crew', false, 'recruiting', v_uid, v_sido, p_region_code,
          coalesce(p_description, ''), coalesce(p_rules, ''), 1, now() + interval '7 days', 'crew');
  insert into public.chat_members(room_id, user_id, role) values (v_id, v_uid, 'leader');
  perform runningbom_private.record_community_rules();
  perform runningbom_private.log_room_action(v_id, v_uid, null, 'create');
  perform runningbom_private.recount_room(v_id);   -- 1명부터 켜져 있으면 바로 열림
  return (select jsonb_build_object('room_id', r.id, 'status', r.status, 'recruit_deadline', r.recruit_deadline,
            'title', r.title, 'masked', r.masked, 'mask_kinds', to_jsonb(r.mask_kinds))
          from public.chat_rooms r where r.id = v_id);
end $$;

-- 방 들어가기: 옛 함수 + (1) 한도는 크루 방만 셈 (2) 정모 방은 그 정모 참석자만.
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
  if r.room_type = 'meetup' and not exists (select 1 from public.meetup_members x
      where x.meetup_id = r.meetup_id and x.user_id = v_uid and x.status in ('going', 'attended')) then
    perform runningbom_private.fail('MEETUP_ROOM_ONLY', '정모 참석자만');
  end if;
  -- 한도: 크루방만 셈. 공식 동네방·옛 방·대회·주제·정모 방은 만 19세만 보면 들어감(§15-5).
  if r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' then
    perform pg_advisory_xact_lock(hashtextextended('room-join:' || v_uid::text, 9));
    select count(*) into v_joined from public.chat_members m join public.chat_rooms x on x.id = m.room_id
    where m.user_id = v_uid and x.kind = 'crew' and coalesce(x.room_type, 'crew') = 'crew' and x.status <> 'closed';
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

-- 3. 정모 ------------------------------------------------------------------------------------------------
-- 참석 수: 옛 칸(0~30)은 30에서 자름, 새 칸 going_count2 는 새 정모(capacity2 있음)만. 돌려줌 = 실제 참석 수.
create or replace function runningbom_private.recount_meetup(p_meetup uuid) returns integer
language sql security definer set search_path = '' as $$
  with c as (select count(*)::integer as n from public.meetup_members x
             where x.meetup_id = p_meetup and x.status in ('going', 'attended'))
  update public.meetups m set going_count = least(c.n, 30),
         going_count2 = case when m.capacity2 is not null then c.n else m.going_count2 end
  from c where m.id = p_meetup
  returning coalesce(m.going_count2, m.going_count)::integer;
$$;

-- 정모 방 멤버를 참석과 맞춤(정모 방이 있을 때만).
create or replace function runningbom_private.v2s_sync_meetup_room(p_meetup uuid, p_user uuid, p_in boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_room text;
begin
  select r.id into v_room from public.chat_rooms r where r.meetup_id = p_meetup and r.room_type = 'meetup' and r.status <> 'closed';
  if v_room is null then return; end if;
  if p_in then
    if exists (select 1 from public.chat_room_bans b where b.room_id = v_room and b.user_id = p_user and b.lifted_at is null) then return; end if;
    insert into public.chat_members(room_id, user_id, role) values (v_room, p_user, 'member') on conflict do nothing;
  else
    delete from public.chat_members where room_id = v_room and user_id = p_user and role <> 'leader';
  end if;
  perform runningbom_private.recount_room(v_room);
end $$;
revoke all on function runningbom_private.v2s_sync_meetup_room(uuid, uuid, boolean) from public, anon, authenticated;

-- 참석: 옛 함수 + 자리 = coalesce(새 칸, 옛 칸) + 정모 방이 있으면 같이 들어감.
create or replace function public.join_meetup(p_meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype; v_ban timestamptz; v_prev text; v_n integer;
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
  if coalesce(m.going_count2, m.going_count) >= coalesce(m.capacity2, m.capacity) then perform runningbom_private.fail('MEETUP_FULL', '자리 없음'); end if;
  insert into public.meetup_members(meetup_id, user_id, status) values (p_meetup_id, v_uid, 'going')
  on conflict (meetup_id, user_id) do update set status = 'going', updated_at = now();
  v_n := runningbom_private.recount_meetup(p_meetup_id);
  perform runningbom_private.v2s_sync_meetup_room(p_meetup_id, v_uid, true);
  return jsonb_build_object('meetup_id', p_meetup_id, 'going_count', v_n);
end $$;

-- 참석 취소: 옛 함수 + 정모 방이 있으면 같이 나감.
create or replace function public.leave_meetup(p_meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.meetups%rowtype; v_late boolean; v_n integer;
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
  v_n := runningbom_private.recount_meetup(p_meetup_id);
  perform runningbom_private.v2s_sync_meetup_room(p_meetup_id, v_uid, false);
  return jsonb_build_object('left', true, 'late', v_late, 'going_count', v_n);
end $$;

-- 새 정모 열기(⑮ 2단계 화면이 부름). p = {
--   place_id?: uuid(정모 장소) | pin?: { lat, lon, label }  — 둘 중 하나
--   region_code?: '서울 마포구'(핀일 때 화면이 아는 동네, 없거나 틀리면 가장 가까운 동네)
--   starts_at: ISO 시각, title, description?, beginner_welcome?, room_id?(크루 방 정모)
--   pace_groups?: ['5:30','6:30','walkrun'] (2:30~12:59 · 걷뛰, 1~6조) · distance_m?: 500~100000
--   capacity: 2~100(연 사람 포함) · min_members?: 2~10(기본 2, capacity 이하) · with_room?: true 면 정모 방도 만듦 }
create or replace function public.create_meetup_at(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid; k text; v_place uuid; v_lat double precision; v_lon double precision; v_label text; v_region text; v_sido text;
  v_paces text[]; v_dist integer; v_cap integer; v_min integer; v_starts timestamptz; v_res jsonb; v_id uuid; v_room text;
  v_old_pace text; v_title text; mk record; v_with_room boolean;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p is null or jsonb_typeof(p) <> 'object' then perform runningbom_private.fail('INVALID_INPUT', '정모 정보를 다시 확인'); end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('place_id', 'pin', 'region_code', 'starts_at', 'title', 'description', 'beginner_welcome', 'room_id',
                 'pace_groups', 'distance_m', 'capacity', 'min_members', 'with_room') then
      perform runningbom_private.fail('INVALID_INPUT', '모르는 칸 ' || left(k, 30));
    end if;
  end loop;
  if (p ? 'place_id' and jsonb_typeof(p -> 'place_id') <> 'null') = (p ? 'pin' and jsonb_typeof(p -> 'pin') <> 'null') then
    perform runningbom_private.fail('MEETUP_PLACE_REQUIRED', '지도에서 장소 하나');
  end if;
  -- 시각
  begin
    v_starts := (p ->> 'starts_at')::timestamptz;
  exception when others then v_starts := null;
  end;
  if v_starts is null then perform runningbom_private.fail('INVALID_INPUT', '날짜·시각을 다시 확인'); end if;
  if jsonb_typeof(p -> 'title') is distinct from 'string' or char_length(trim(p ->> 'title')) not between 2 and 40 then
    perform runningbom_private.fail('INVALID_INPUT', '제목 2~40자');
  end if;
  -- 인원
  v_cap := case when jsonb_typeof(p -> 'capacity') = 'number' and (p ->> 'capacity') ~ '^[0-9]{1,3}$' then (p ->> 'capacity')::integer end;
  if v_cap is null or v_cap not between 2 and 100 then perform runningbom_private.fail('MEETUP_CAPACITY', '최대 인원 2~100명'); end if;
  if p ? 'min_members' and jsonb_typeof(p -> 'min_members') <> 'null' then
    v_min := case when jsonb_typeof(p -> 'min_members') = 'number' and (p ->> 'min_members') ~ '^[0-9]{1,2}$' then (p ->> 'min_members')::integer end;
  else
    v_min := 2;
  end if;
  if v_min is null or v_min not between 2 and 10 or v_min > v_cap then
    perform runningbom_private.fail('MEETUP_MIN_MEMBERS', '최소 인원 2~10명 · 최대 인원 이하');
  end if;
  -- 거리
  if p ? 'distance_m' and jsonb_typeof(p -> 'distance_m') <> 'null' then
    v_dist := case when jsonb_typeof(p -> 'distance_m') = 'number' and (p ->> 'distance_m') ~ '^[0-9]{1,6}$' then (p ->> 'distance_m')::integer end;
    if v_dist is null or v_dist not between 500 and 100000 then perform runningbom_private.fail('MEETUP_DISTANCE', '거리 0.5~100km'); end if;
  end if;
  -- 페이스 조
  if p ? 'pace_groups' and jsonb_typeof(p -> 'pace_groups') <> 'null' then
    if jsonb_typeof(p -> 'pace_groups') <> 'array'
       or exists (select 1 from jsonb_array_elements(p -> 'pace_groups') e where jsonb_typeof(e) <> 'string') then
      perform runningbom_private.fail('MEETUP_PACE', '페이스 2:30~12:59 · 6조까지');
    end if;
    v_paces := array(select e from jsonb_array_elements_text(p -> 'pace_groups') with ordinality t(e, i) order by i);
    if not runningbom_private.pace_groups_ok(v_paces) then perform runningbom_private.fail('MEETUP_PACE', '페이스 2:30~12:59 · 6조까지'); end if;
    v_old_pace := (select x from unnest(v_paces) x where x ~ '^[3-9]:[0-5][0-9]$' limit 1);   -- 옛 칸(3:00~9:59)에 들어가는 첫 조
  end if;
  v_with_room := case when jsonb_typeof(p -> 'with_room') = 'boolean' then (p ->> 'with_room')::boolean else false end;

  -- 장소: 정모 장소 고르기 또는 지도 핀
  if p ? 'place_id' and jsonb_typeof(p -> 'place_id') <> 'null' then
    if (p ->> 'place_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      perform runningbom_private.fail('MEETUP_PLACE_NOT_PUBLIC', '공공장소만');
    end if;
    v_place := (p ->> 'place_id')::uuid;   -- 쓰는 장소인지는 옛 검사(meetups_validate)가 봄
  else
    if jsonb_typeof(p -> 'pin') <> 'object' or jsonb_typeof(p -> 'pin' -> 'lat') <> 'number' or jsonb_typeof(p -> 'pin' -> 'lon') <> 'number'
       or jsonb_typeof(p -> 'pin' -> 'label') <> 'string' then
      perform runningbom_private.fail('INVALID_INPUT', '지도에서 장소를 다시 찍어 주세요');
    end if;
    v_lat := (p -> 'pin' ->> 'lat')::double precision;
    v_lon := (p -> 'pin' ->> 'lon')::double precision;
    if v_lat not between 33 and 39 or v_lon not between 124 and 132 then perform runningbom_private.fail('PIN_OUT_OF_AREA', '국내 지도 안에서만'); end if;
    v_label := regexp_replace(trim(p -> 'pin' ->> 'label'), '\s+', ' ', 'g');
    if char_length(v_label) not between 2 and 40 then perform runningbom_private.fail('PIN_LABEL', '장소 이름 2~40자'); end if;
    select * into mk from runningbom_private.mask_contacts(v_label);
    if cardinality(mk.o_kinds) > 0 or mk.o_money then perform runningbom_private.fail('PIN_LABEL_PRIVATE', '공공장소 이름만(연락처·집 주소 X)'); end if;
    v_lat := round(v_lat::numeric, 6)::double precision;
    v_lon := round(v_lon::numeric, 6)::double precision;
    -- 동네: 화면이 준 값이 맞으면 그대로, 아니면 동네 중심이 가장 가까운 곳
    select g.code into v_region from public.regions g where g.code = p ->> 'region_code';
    if v_region is null then
      select g.code into v_region from public.regions g
      order by (g.lat - v_lat) ^ 2 + ((g.lon - v_lon) * cos(radians(v_lat))) ^ 2 limit 1;
    end if;
    -- 기준 장소(옛 칸 meet_place_id): 같은 동네에서 가장 가까운 정모 장소, 없으면 전국에서 가장 가까운 곳
    select mp.id into v_place from public.meet_places mp join public.meet_place_categories c on c.category = mp.category and c.allowed
    where mp.status = 'ACTIVE' and mp.region_code = v_region
    order by (mp.lat - v_lat) ^ 2 + ((mp.lon - v_lon) * cos(radians(v_lat))) ^ 2 limit 1;
    if v_place is null then
      select mp.id into v_place from public.meet_places mp join public.meet_place_categories c on c.category = mp.category and c.allowed
      where mp.status = 'ACTIVE'
      order by (mp.lat - v_lat) ^ 2 + ((mp.lon - v_lon) * cos(radians(v_lat))) ^ 2 limit 1;
    end if;
    if v_place is null then perform runningbom_private.fail('MEET_PLACES_EMPTY', '정모 장소 준비 중'); end if;
  end if;

  -- 옛 함수로 열기(시각 · 3시간~2주 · 한도 · 제재 · 온도 · 크루 방 · 장소 검사를 그대로). 옛 칸에는 옛 제약 안의 값.
  v_res := public.create_meetup(v_place, v_starts, least(greatest(v_cap, 4), 30), p ->> 'title', coalesce(p ->> 'description', ''),
             case when v_dist between 1000 and 50000 then v_dist end, v_old_pace,
             case when jsonb_typeof(p -> 'beginner_welcome') = 'boolean' then (p ->> 'beginner_welcome')::boolean else false end,
             nullif(p ->> 'room_id', ''));
  v_id := (v_res ->> 'meetup_id')::uuid;
  update public.meetups set pin_lat = v_lat, pin_lon = v_lon, pin_label = v_label,
         region_code = coalesce(v_region, region_code), pace_groups = v_paces, distance_m2 = v_dist,
         capacity2 = v_cap, min_members2 = v_min, going_count2 = 1
  where id = v_id
  returning title, region_code into v_title, v_region;

  -- 정모 방(바라면): 연 사람이 방장, 참석하면 저절로 들어오고 취소하면 나감. 정모 3일 뒤 닫힘.
  if v_with_room then
    select g.sido into v_sido from public.regions g where g.code = v_region;
    v_room := runningbom_private.v2s_new_room_id('m-');
    insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, sido, region_code, description, rules,
                                  member_count, room_type, meetup_id)
    values (v_room, left(v_title, 40), 'crew', false, 'recruiting', v_uid, v_sido, v_region, '', '', 1, 'meetup', v_id);
    insert into public.chat_members(room_id, user_id, role) values (v_room, v_uid, 'leader');
    perform runningbom_private.log_room_action(v_room, v_uid, null, 'create');
    perform runningbom_private.recount_room(v_room);
  end if;

  return (select jsonb_build_object('meetup_id', m.id, 'status', m.status, 'masked', m.masked, 'mask_kinds', to_jsonb(m.mask_kinds),
            'meet_place_id', m.meet_place_id, 'region_code', m.region_code, 'room_id', v_room,
            'pin', case when m.pin_lat is null then null else jsonb_build_object('lat', m.pin_lat, 'lon', m.pin_lon, 'label', m.pin_label) end)
          from public.meetups m where m.id = v_id);
end $$;
revoke all on function public.create_meetup_at(jsonb) from public, anon, authenticated;
grant execute on function public.create_meetup_at(jsonb) to authenticated;

-- 4. 방 5종 ------------------------------------------------------------------------------------------------
-- 동네 방(시·군·구): 처음 들어가는 사람이 있을 때 생김. 운영 방(official)이라 방장 없음 · 한도 밖.
create or replace function public.join_dong_room(p_region_code text, p_rules_agreed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; g public.regions%rowtype; v_room text;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p_rules_agreed is not true then perform runningbom_private.fail('RULES_REQUIRED', '규칙 3줄 동의 필요'); end if;
  select * into g from public.regions where code = p_region_code;
  if not found then perform runningbom_private.fail('INVALID_REGION', '동네를 다시 골라 주세요'); end if;
  perform pg_advisory_xact_lock(hashtextextended('dong-room:' || g.code, 14));
  select id into v_room from public.chat_rooms where room_type = 'dong' and region_code = g.code;
  if v_room is null then
    v_room := runningbom_private.v2s_new_room_id('d-');
    insert into public.chat_rooms(id, title, kind, is_official, status, sido, region_code, description, room_type)
    values (v_room, g.label || ' 러너', 'official', true, 'paused', g.sido, g.code, g.label || ' 동네 방', 'dong');
    perform runningbom_private.log_room_action(v_room, null, null, 'create');
  end if;
  return public.join_room(v_room, true);
end $$;
revoke all on function public.join_dong_room(text, boolean) from public, anon, authenticated;
grant execute on function public.join_dong_room(text, boolean) to authenticated;

-- 대회 방: 운영이 만듦(씨앗 20261211090200 · 대회 자료 갱신 때 서비스 열쇠로). 회원은 들어가기만.
create or replace function public.admin_upsert_race_room(p_race_id text, p_title text, p_race_date date,
  p_sido text default null, p_region_code text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v_room text;
begin
  if auth.uid() is not null then perform runningbom_private.require_admin(); end if;   -- 서비스 열쇠·migration 은 통과
  if p_race_id !~ '^[a-z0-9][a-z0-9-]{1,119}$' then raise exception 'invalid race id' using errcode = '22023'; end if;
  if char_length(trim(coalesce(p_title, ''))) not between 2 and 60 then raise exception 'invalid title' using errcode = '22023'; end if;
  if p_race_date is null then raise exception 'race date required' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('race-room:' || p_race_id, 14));
  select id into v_room from public.chat_rooms where room_type = 'race' and race_id = p_race_id;
  if v_room is null then
    v_room := runningbom_private.v2s_new_room_id('r-');
    insert into public.chat_rooms(id, title, kind, is_official, status, sido, region_code, description, room_type, race_id, race_date)
    values (v_room, trim(p_title), 'official', true, 'paused', p_sido,
            (select g.code from public.regions g where g.code = p_region_code), '', 'race', p_race_id, p_race_date);
    perform runningbom_private.log_room_action(v_room, auth.uid(), null, 'create');
  else
    update public.chat_rooms set title = trim(p_title), race_date = p_race_date, sido = coalesce(p_sido, sido)
    where id = v_room and status <> 'closed';
  end if;
  return v_room;
end $$;
revoke all on function public.admin_upsert_race_room(text, text, date, text, text) from public, anon, authenticated;
grant execute on function public.admin_upsert_race_room(text, text, date, text, text) to authenticated;   -- 안에서 운영자만

create or replace function public.join_race_room(p_race_id text, p_rules_agreed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_room text;
begin
  perform runningbom_private.require_meet_ready();
  select id into v_room from public.chat_rooms where room_type = 'race' and race_id = p_race_id;
  if v_room is null then perform runningbom_private.fail('ROOM_NOT_FOUND', '대회 방 준비 중'); end if;
  return public.join_room(v_room, p_rules_agreed);
end $$;
revoke all on function public.join_race_room(text, boolean) from public, anon, authenticated;
grant execute on function public.join_race_room(text, boolean) to authenticated;

-- 주제 방: 운영자만.
create or replace function public.admin_create_topic_room(p_title text, p_description text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare v_room text;
begin
  perform runningbom_private.require_admin();
  if char_length(trim(coalesce(p_title, ''))) not between 2 and 30 then raise exception 'invalid title' using errcode = '22023'; end if;
  if char_length(coalesce(p_description, '')) > 300 then raise exception 'invalid text' using errcode = '22023'; end if;
  v_room := runningbom_private.v2s_new_room_id('t-');
  insert into public.chat_rooms(id, title, kind, is_official, status, description, room_type)
  values (v_room, trim(p_title), 'official', true, 'paused', coalesce(p_description, ''), 'topic');
  perform runningbom_private.log_room_action(v_room, auth.uid(), null, 'create');
  return v_room;
end $$;
revoke all on function public.admin_create_topic_room(text, text) from public, anon, authenticated;
grant execute on function public.admin_create_topic_room(text, text) to authenticated;   -- 안에서 운영자만

-- 톡방 목록 4묶음(⑮): mine 내 방 · dong 우리 동네 · meetup_race 정모·대회 · topic 주제.
--   들어간 방만 마지막 말·안 읽은 수(안 들어간 방은 사람 수만 — 글 내용은 멤버만 봄, 지금 규칙).
--   우리 동네 = p_region_code(없으면 내 프로필 동네)의 동네 방(아직 없으면 room_id 가 빈 줄 → join_dong_room) + 시·도 방 + 같은 시·도 크루 방.
--   정모·대회 = 내가 참석하는 정모의 방 + 내 대회(my_races)의 대회 방.
create or replace function public.list_room_groups(p_region_code text default null)
returns table (grp text, room_id text, title text, room_type text, status text, member_count integer, joined boolean,
               unread integer, last_body text, last_sender text, last_at timestamptz, region_code text, sido text,
               meetup_id uuid, meetup_starts_at timestamptz, race_id text, race_date date, closes_at timestamptz, sort_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid; g public.regions%rowtype;
begin
  v_uid := runningbom_private.require_meet_ready();
  select * into g from public.regions x where x.code = coalesce(p_region_code, (select p.region_code from public.profiles p where p.user_id = v_uid));

  return query
  with mine as (
    select m.room_id, m.last_read_at, m.joined_at from public.chat_members m where m.user_id = v_uid
  ),
  pick as (
    -- 내 방
    select 'mine'::text as grp, r.id, 1 as ord from public.chat_rooms r join mine on mine.room_id = r.id
    union all
    -- 우리 동네
    select 'dong', r.id, case when r.room_type = 'dong' then 1 when r.kind = 'official' then 2 when r.region_code = g.code then 3 else 4 end
    from public.chat_rooms r
    where g.code is not null and r.status <> 'closed'
      and ((r.room_type = 'dong' and r.region_code = g.code)
           or (r.kind = 'official' and r.room_type is null and r.sido = g.sido)
           or (r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' and r.sido = g.sido
               and (r.owner_id is null or public.can_view_user(r.owner_id))))
    union all
    -- 정모·대회
    select 'meetup_race', r.id, 1 from public.chat_rooms r
    where r.room_type = 'meetup' and exists (select 1 from public.meetup_members x
            where x.meetup_id = r.meetup_id and x.user_id = v_uid and x.status in ('going', 'attended'))
    union all
    select 'meetup_race', r.id, 2 from public.chat_rooms r join public.my_races y on y.race_id = r.race_id and y.user_id = v_uid
    where r.room_type = 'race'
    union all
    -- 주제
    select 'topic', r.id, 1 from public.chat_rooms r
    where r.status <> 'closed' and runningbom_private.room_type_of(r.kind, r.room_type) = 'topic'
      and runningbom_private.can_see_room(r.kind, r.status, r.id)
  ),
  ranked as (
    select p.grp, p.id, p.ord, row_number() over (partition by p.grp order by p.ord, r.member_count desc, r.id) as rn
    from pick p join public.chat_rooms r on r.id = p.id
  )
  select k.grp, r.id, r.title, runningbom_private.room_type_of(r.kind, r.room_type), r.status, r.member_count,
         (mine.room_id is not null),
         case when mine.room_id is null then null else (select count(*)::integer from (
            select 1 from public.chat_messages c
             where c.room_id = r.id and c.status = 'ACTIVE' and c.sender_id <> v_uid
               and (mine.last_read_at is null or c.created_at > mine.last_read_at)
               and public.can_view_user(c.sender_id)
             limit 99) z) end,
         case when mine.room_id is null then null else left(lm.body, 80) end,
         case when mine.room_id is null then null else lp.nickname end,
         case when mine.room_id is null then null else lm.created_at end,
         r.region_code, r.sido, r.meetup_id, mu.starts_at, r.race_id, r.race_date,
         case r.room_type when 'meetup' then mu.starts_at + interval '3 days'
                          when 'race' then ((r.race_date + 14)::timestamp at time zone 'Asia/Seoul')
                          else r.close_at end,
         coalesce(case when mine.room_id is null then null else lm.created_at end, mine.joined_at, r.created_at)
  from ranked k
  join public.chat_rooms r on r.id = k.id
  left join mine on mine.room_id = r.id
  left join public.meetups mu on mu.id = r.meetup_id
  left join lateral (select c.body, c.created_at, c.sender_id from public.chat_messages c
                     where mine.room_id is not null and c.room_id = r.id and c.status = 'ACTIVE' and public.can_view_user(c.sender_id)
                     order by c.created_at desc limit 1) lm on true
  left join public.profiles lp on lp.user_id = lm.sender_id
  where k.rn <= case k.grp when 'mine' then 200 when 'dong' then 30 when 'meetup_race' then 50 else 30 end
  union all
  -- 동네 방이 아직 없으면 빈 줄 하나(들어가기 = join_dong_room)
  select 'dong', null::text, g.label || ' 러너', 'dong', 'paused', 0, false, null::integer, null::text, null::text, null::timestamptz,
         g.code, g.sido, null::uuid, null::timestamptz, null::text, null::date, null::timestamptz, null::timestamptz
  where g.code is not null and not exists (select 1 from public.chat_rooms r where r.room_type = 'dong' and r.region_code = g.code)
  order by 1, 19 desc nulls last;
end $$;
revoke all on function public.list_room_groups(text) from public, anon, authenticated;
grant execute on function public.list_room_groups(text) to authenticated;

-- 5. 닫히는 때 ----------------------------------------------------------------------------------------------
-- 크루 방 조용함 예고를 새 말이 오면 거둠(스위치 meet.crew_quiet_close 로 예고한 방만).
create or replace function runningbom_private.v2s_room_quiet_reset() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.chat_rooms set close_at = null, quiet_notice_at = null
  where id = new.room_id and quiet_notice_at is not null and status <> 'closed';
  if found then perform runningbom_private.log_room_action(new.room_id, null, null, 'close_cancel', 'quiet_reset'); end if;
  return null;
end $$;
revoke all on function runningbom_private.v2s_room_quiet_reset() from public, anon, authenticated;
drop trigger if exists v2s_room_quiet_reset on public.chat_messages;
create trigger v2s_room_quiet_reset after insert on public.chat_messages
  for each row execute function runningbom_private.v2s_room_quiet_reset();

-- 5분마다: 옛 일 그대로 + (1) 정모 최소 인원 = coalesce(min_members2, 3), 참석 = coalesce(going_count2, going_count)
--   (2) 1명부터 켜짐: 모집 중·멈춤 방 중 인원이 찬 방을 열림으로(모집 7일 닫기보다 먼저)
--   (3) 정모 방: 정모 3일 뒤 닫힘 (4) 대회 방: 대회 14일 뒤 닫힘 (5) 크루 방 조용함 예고(스위치 meet.crew_quiet_close)
-- 크루방 옛 일(모집 7일 · 닫기 예고 · 방장 30일)은 room_type 이 빈 옛 방·크루 방에 그대로. 정모 방은 닫기 예고(close_at)만 같이 봄.
create or replace function runningbom_private.meet_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; u record; v_cancel integer := 0; v_confirm integer := 0; v_closed integer := 0; v_moved integer := 0; v_next uuid;
  v_opened integer := 0; v_auto_closed integer := 0; v_quiet integer := 0; v_min integer; v_days integer; v_notice integer; f public.feature_flags%rowtype;
begin
  for x in select * from public.meetups where status = 'recruiting' and starts_at <= p_now + interval '2 hours'
           order by starts_at for update skip locked loop
    if coalesce(x.going_count2, x.going_count) < coalesce(x.min_members2, 3) then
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

  if runningbom_private.flag_on('meet.room_min_members') then
    v_min := runningbom_private.room_min_members();
    for x in select r.id from public.chat_rooms r where r.kind <> 'legacy' and r.status in ('recruiting', 'paused')
             and r.member_count >= v_min order by r.id limit 500 loop
      if runningbom_private.recount_room(x.id) = 'open' then v_opened := v_opened + 1; end if;
    end loop;
  end if;

  for x in select * from public.chat_rooms where kind = 'crew'
           and ((status = 'recruiting' and recruit_deadline <= p_now) or (status <> 'closed' and close_at <= p_now))
           for update skip locked loop
    update public.chat_rooms set status = 'closed', closed_at = p_now where id = x.id;
    perform runningbom_private.log_room_action(x.id, null, null, 'close',
      case when x.status = 'recruiting' and x.recruit_deadline <= p_now then 'recruit_timeout'
           when x.quiet_notice_at is not null then 'quiet' else 'close_notice_done' end);
    for u in select user_id from public.chat_members where room_id = x.id loop
      perform runningbom_private.notify(u.user_id, 'room_closed', x.id, jsonb_build_object('title', x.title));
    end loop;
    v_closed := v_closed + 1;
  end loop;

  -- 정모 방 · 대회 방 닫기(닫힘 = 새 말만 막음, 읽기는 됨)
  for x in select r.id, r.title, r.room_type from public.chat_rooms r left join public.meetups m on m.id = r.meetup_id
           where r.status <> 'closed'
             and ((r.room_type = 'meetup' and (m.id is null or m.starts_at + interval '3 days' <= p_now))
                  or (r.room_type = 'race' and r.race_date + 14 <= (p_now at time zone 'Asia/Seoul')::date))
           for update of r skip locked loop
    update public.chat_rooms set status = 'closed', closed_at = p_now where id = x.id;
    perform runningbom_private.log_room_action(x.id, null, null, 'close', case x.room_type when 'meetup' then 'meetup_done' else 'race_done' end);
    for u in select user_id from public.chat_members where room_id = x.id loop
      perform runningbom_private.notify(u.user_id, 'room_closed', x.id, jsonb_build_object('title', x.title));
    end loop;
    v_auto_closed := v_auto_closed + 1;
  end loop;

  -- 크루 방 조용함: days 일 새 말이 없으면 notice_days 일 예고(새 말이 오면 예고 거둠)
  select * into f from public.feature_flags where key = 'meet.crew_quiet_close';
  if coalesce(f.enabled, false) then
    v_days := case when f.payload ->> 'days' ~ '^[0-9]{1,3}$' then greatest(7, (f.payload ->> 'days')::integer) else 30 end;
    v_notice := case when f.payload ->> 'notice_days' ~ '^[0-9]{1,2}$' then greatest(1, (f.payload ->> 'notice_days')::integer) else 7 end;
    for x in select r.id, r.title from public.chat_rooms r
             where r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' and r.status in ('open', 'paused')
               and r.close_at is null and r.created_at < p_now - make_interval(days => v_days)
               and not exists (select 1 from public.chat_messages c where c.room_id = r.id and c.created_at > p_now - make_interval(days => v_days))
             order by r.id limit 500 for update of r skip locked loop
      update public.chat_rooms set close_at = p_now + make_interval(days => v_notice), quiet_notice_at = p_now where id = x.id;
      perform runningbom_private.log_room_action(x.id, null, null, 'close_notice', 'quiet');
      for u in select user_id from public.chat_members where room_id = x.id loop
        perform runningbom_private.notify(u.user_id, 'room_close_notice', x.id, jsonb_build_object('title', x.title, 'reason', 'quiet', 'days', v_notice));
      end loop;
      v_quiet := v_quiet + 1;
    end loop;
  end if;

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
  return jsonb_build_object('meetups_cancelled', v_cancel, 'meetups_confirmed', v_confirm, 'rooms_closed', v_closed, 'leaders_moved', v_moved,
    'rooms_opened', v_opened, 'rooms_auto_closed', v_auto_closed, 'rooms_quiet_notice', v_quiet);
end $$;

commit;
