-- 되돌리기: 20261212140000_v2s_meet_pin_hint.sql — 새 함수 list_meetups_in · meetup_counts_in · 핀 반올림 트리거를 지우고,
--   create_meetup_at 을 20261211090100_v2s_meet_core 그대로 되돌림.
-- 남기는 것(지우면 자료가 사라짐): meetups.pin_hint 칸과 제약 meetups_v2s_pin_hint_check · 이미 적힌 "눈에 띄는 것" 글 · 넷째 자리로 적힌 핀 값.
--   되돌린 뒤의 옛 함수는 pin.hint · hint 를 모름(pin.hint 는 저장 안 함 · 맨 위 hint 는 INVALID_INPUT) · 새 핀은 다시 여섯째 자리.
--   옛 표 읽기에는 칸이 그대로 보임(같은 RLS).
-- 순서: 이 파일 하나(다른 v2s 파일보다 먼저 되돌림 — 20261211090100 의 _down 이 create_meetup_at 을 지우므로).
begin;

drop function if exists public.meetup_counts_in(text[], date, integer);
drop function if exists public.list_meetups_in(text[], timestamptz, integer);
drop trigger if exists meetups_v2s_pin_round on public.meetups;
drop function if exists runningbom_private.v2s_meetup_pin_round();

-- public.create_meetup_at: 20261211090100_v2s_meet_core 그대로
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

-- 정말 칸까지 지울 때만(백업 · 피리님 확인 뒤, 자료가 사라짐):
--   alter table public.meetups drop constraint if exists meetups_v2s_pin_hint_check;
--   alter table public.meetups drop column if exists pin_hint;

commit;
