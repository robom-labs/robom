-- v2s ⑲ 정모 "눈에 띄는 것"(pin_hint) · 핀 10m · 여러 동네 정모 목록 · 손님용 정모 수 — 더하기만(REVISION_v24 §62-5 · WORK_PACKAGES_V2 9-5 19-S2)
--
-- 규칙(WORK_PACKAGES_V2 2장 10 · 13): 있는 표 · 칸 · 자료는 지우지도 바꾸지도 않음(있던 줄의 핀 값도 그대로).
--   새 칸 하나 · 새 트리거 하나 · 새 함수 둘 · 같은 이름 · 같은 인자로 다시 만든 함수 하나.
-- 위치: 정모 핀은 사람 위치가 아니라 모이는 장소(지금 규칙 그대로). 이 파일은 회원 위치 칸을 하나도 더하지 않고, 함수 인자에 위도 · 경도가 없음.
--
-- 1. meetups.pin_hint text(빈 값 허용 · 1~40자) — 정모 카드 · 상세에서 장소 이름 아래 한 줄("편의점 앞 · 2번 출구" · "남문 앞").
--    핀 정모도, 정모 장소를 고른 정모도 씀. 화면 입력은 30자.
-- 2. 핀 정밀도: 새로 적히는 핀은 소수 넷째 자리(약 10m).
--    create_meetup_at 이 넷째 자리로 줄이고, 다른 길로 핀이 적혀도 트리거 meetups_v2s_pin_round(insert · pin 칸 update 때만)가 줄임.
--    있던 줄은 건드리지 않음(핀 칸을 다시 쓸 때만 줄어듦).
-- 3. create_meetup_at(p jsonb) 다시 만듦(같은 이름 · 같은 인자): 눈에 띄는 것을 받음 — 핀이면 pin.hint, 장소 고르기면 hint(둘 다면 INVALID_INPUT).
--    hint 가 없거나 null · 빈 글이면 옛 동작과 똑같음(돌려주는 모양에 hint 키를 안 붙임). 있으면 돌려주는 값 맨 위 hint(핀이면 pin.hint 도).
--    장소 이름과 같은 검사: 빈칸 줄이기 · 40자 · 연락처 · 집 주소 · 돈 → PIN_HINT · PIN_HINT_PRIVATE.
-- 4. list_meetups_in(p_region_codes text[], p_from, p_limit): 기기가 기준점 둘레로 고른 시 · 군 · 구 1~30곳의 정모(모집 중 · 확정, 날짜순, 200개까지).
--    좌표는 받지 않음(거리 · 거르기는 기기 안). security invoker = 옛 표 읽기와 같은 RLS(meetups_read: 회원 · 만 19세 · 숨김 X · 차단 X).
--    핀은 소수 넷째 자리로 줄여 내줌(있던 줄도). 손님(anon)은 못 부름(옛 정모 표도 손님은 못 읽음).
-- 5. meetup_counts_in(p_region_codes text[], p_from date, p_days int): 손님도 부름 — 동네 · 날짜별 정모 "수"만
--    ("구로구 이번 주 정모 5개" → 가입하고 보기). 제목 · 시각 · 핀 · 연 사람 · id 는 안 내줌. 손님은 나이를 모르니 내용은 여전히 못 봄.
-- 스위치: 없음(새 칸이 비면 옛 동작). 운영 적용 전에는 화면이 "눈에 띄는 것" 칸을 숨김(WORK_PACKAGES_V2 9-5).
-- 되돌리기: supabase/rollback/20261212140000_v2s_meet_pin_hint_down.sql
begin;

-- 1. 새 칸 -------------------------------------------------------------------------------------------------
alter table public.meetups add column if not exists pin_hint text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'meetups_v2s_pin_hint_check') then
    alter table public.meetups add constraint meetups_v2s_pin_hint_check
      check (pin_hint is null or char_length(pin_hint) between 1 and 40);
  end if;
end $$;

-- 2. 핀 정밀도: 새로 적히는 핀은 소수 넷째 자리 ---------------------------------------------------------------
-- 정모 표는 회원이 직접 못 씀(update · insert 권한 없음) → 지금 핀을 적는 길은 create_meetup_at 하나. 다른 길이 생겨도 여기서 줄임.
create or replace function runningbom_private.v2s_meetup_pin_round() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.pin_lat is not null then new.pin_lat := round(new.pin_lat::numeric, 4)::double precision; end if;
  if new.pin_lon is not null then new.pin_lon := round(new.pin_lon::numeric, 4)::double precision; end if;
  return new;
end $$;
revoke all on function runningbom_private.v2s_meetup_pin_round() from public, anon, authenticated;
drop trigger if exists meetups_v2s_pin_round on public.meetups;
create trigger meetups_v2s_pin_round before insert or update of pin_lat, pin_lon on public.meetups
  for each row execute function runningbom_private.v2s_meetup_pin_round();

-- 3. create_meetup_at: 눈에 띄는 것 받기 · 핀 넷째 자리 ------------------------------------------------------
-- (20261211090100_v2s_meet_core 의 정의에서 hint 줄 · 'hint' 칸 이름 · 반올림 자리만 바꿈. 다른 줄은 그대로.)
-- 새 정모 열기(⑮ 2단계 화면이 부름). p = {
--   place_id?: uuid(정모 장소) | pin?: { lat, lon, label, hint? }  — 둘 중 하나
--   hint?: 정모 장소를 고를 때의 눈에 띄는 것(핀이면 pin.hint) — ⑲ 새로 · 고를 수 있음 · 1~40자 · 연락처 · 집 주소 X.
--          없거나 null 이거나 빈 글이면 옛 동작 그대로.
--   region_code?: '서울 마포구'(핀일 때 화면이 아는 동네, 없거나 틀리면 가장 가까운 동네)
--   starts_at: ISO 시각, title, description?, beginner_welcome?, room_id?(크루 방 정모)
--   pace_groups?: ['5:30','6:30','walkrun'] (2:30~12:59 · 걷뛰, 1~6조) · distance_m?: 500~100000
--   capacity: 2~100(연 사람 포함) · min_members?: 2~10(기본 2, capacity 이하) · with_room?: true 면 정모 방도 만듦 }
create or replace function public.create_meetup_at(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid; k text; v_place uuid; v_lat double precision; v_lon double precision; v_label text; v_region text; v_sido text;
  v_paces text[]; v_dist integer; v_cap integer; v_min integer; v_starts timestamptz; v_res jsonb; v_id uuid; v_room text;
  v_old_pace text; v_title text; mk record; v_with_room boolean; v_hint text; v_hint_j jsonb;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p is null or jsonb_typeof(p) <> 'object' then perform runningbom_private.fail('INVALID_INPUT', '정모 정보를 다시 확인'); end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('place_id', 'pin', 'region_code', 'starts_at', 'title', 'description', 'beginner_welcome', 'room_id',
                 'pace_groups', 'distance_m', 'capacity', 'min_members', 'with_room', 'hint') then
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

  -- ⑲ 눈에 띄는 것: 핀이면 pin.hint, 정모 장소 고르기면 hint(둘 다 보내면 INVALID_INPUT). 고를 수 있음.
  --   장소 이름과 같은 검사(빈칸 줄이기 · 40자 · 연락처 · 집 주소 · 돈 X). 화면 입력은 30자.
  if (p ? 'hint' and jsonb_typeof(p -> 'hint') <> 'null') and (jsonb_typeof(p -> 'pin') = 'object' and (p -> 'pin') ? 'hint'
      and jsonb_typeof(p -> 'pin' -> 'hint') <> 'null') then
    perform runningbom_private.fail('INVALID_INPUT', '눈에 띄는 것은 한 칸에');
  end if;
  v_hint_j := case when jsonb_typeof(p -> 'pin') = 'object' and jsonb_typeof(p -> 'pin' -> 'hint') is distinct from 'null'
                     and (p -> 'pin') ? 'hint' then p -> 'pin' -> 'hint'
                   when jsonb_typeof(p -> 'hint') is distinct from 'null' then p -> 'hint' end;
  if v_hint_j is not null then
    if jsonb_typeof(v_hint_j) <> 'string' then perform runningbom_private.fail('PIN_HINT', '눈에 띄는 것 40자까지'); end if;
    v_hint := nullif(regexp_replace(trim(v_hint_j #>> '{}'), '\s+', ' ', 'g'), '');
    if char_length(v_hint) > 40 then perform runningbom_private.fail('PIN_HINT', '눈에 띄는 것 40자까지'); end if;
    if v_hint is not null then
      select * into mk from runningbom_private.mask_contacts(v_hint);
      if cardinality(mk.o_kinds) > 0 or mk.o_money then perform runningbom_private.fail('PIN_HINT_PRIVATE', '공공장소 설명만(연락처·집 주소 X)'); end if;
    end if;
  end if;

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
    v_lat := round(v_lat::numeric, 4)::double precision;   -- ⑲ 소수 넷째 자리(약 10m) · 옛 함수는 여섯째
    v_lon := round(v_lon::numeric, 4)::double precision;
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
  update public.meetups set pin_lat = v_lat, pin_lon = v_lon, pin_label = v_label, pin_hint = v_hint,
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
            'pin', case when m.pin_lat is null then null else jsonb_build_object('lat', m.pin_lat, 'lon', m.pin_lon, 'label', m.pin_label)
                     || case when m.pin_hint is null then '{}'::jsonb else jsonb_build_object('hint', m.pin_hint) end end)
          || case when m.pin_hint is null then '{}'::jsonb else jsonb_build_object('hint', m.pin_hint) end
          from public.meetups m where m.id = v_id);
end $$;
revoke all on function public.create_meetup_at(jsonb) from public, anon, authenticated;
grant execute on function public.create_meetup_at(jsonb) to authenticated;

-- 4. 여러 동네 정모 목록 ------------------------------------------------------------------------------------
-- p_region_codes: '서울 마포구' 꼴 1~30곳(기기 안에서 기준점 둘레로 고름) · p_from: 이 시각부터(빈 값 = 지금) · p_limit: 1~200(기본 200).
-- 돌려주는 줄 = 옛 표 칸(api.ts MEETUP_COLUMNS) + 새 칸 + 기준 장소 이름 · 좌표(핀 없는 정모의 거리용) + 내 참석.
create or replace function public.list_meetups_in(p_region_codes text[], p_from timestamptz default null, p_limit integer default 200)
returns table (id uuid, host_id uuid, room_id text, meet_place_id uuid, region_code text, title text, description text,
               starts_at timestamptz, distance_m integer, pace_label text, beginner_welcome boolean, capacity smallint,
               going_count smallint, status text, masked boolean, attendance_checked_at timestamptz,
               pin_lat double precision, pin_lon double precision, pin_label text, pin_hint text,
               pace_groups text[], distance_m2 integer, capacity2 smallint, min_members2 smallint, going_count2 smallint,
               place_name text, place_category text, place_lat double precision, place_lon double precision, my_status text)
language plpgsql stable security invoker set search_path = '' as $$
#variable_conflict use_column
begin
  if p_region_codes is null or cardinality(p_region_codes) not between 1 and 30
     or exists (select 1 from unnest(p_region_codes) c where c is null or char_length(c) not between 2 and 40) then
    raise exception 'INVALID_INPUT' using errcode = 'P0001', hint = '동네 1~30곳';
  end if;
  return query
  select m.id, m.host_id, m.room_id, m.meet_place_id, m.region_code, m.title, m.description,
         m.starts_at, m.distance_m, m.pace_label, m.beginner_welcome, m.capacity,
         m.going_count, m.status, m.masked, m.attendance_checked_at,
         round(m.pin_lat::numeric, 4)::double precision, round(m.pin_lon::numeric, 4)::double precision, m.pin_label, m.pin_hint,
         m.pace_groups, m.distance_m2, m.capacity2, m.min_members2, m.going_count2,
         mp.name, mp.category, mp.lat, mp.lon,
         (select mm.status from public.meetup_members mm where mm.meetup_id = m.id and mm.user_id = (select auth.uid()))
  from public.meetups m
  left join public.meet_places mp on mp.id = m.meet_place_id
  where m.region_code = any(p_region_codes)
    and m.status in ('recruiting', 'confirmed')
    and m.starts_at >= coalesce(p_from, now())
  order by m.starts_at, m.id
  limit least(greatest(coalesce(p_limit, 200), 1), 200);
end $$;
revoke all on function public.list_meetups_in(text[], timestamptz, integer) from public, anon, authenticated;
grant execute on function public.list_meetups_in(text[], timestamptz, integer) to authenticated;


-- 5. 손님용 정모 수 ----------------------------------------------------------------------------------------
-- p_region_codes: 1~30곳 · p_from: 이 날(한국 날짜)부터 · p_days: 1~14일(정모는 2주 안에만 열림).
-- 내주는 것 = (동네, 한국 날짜, 요일 0=일~6=토, 정모 수) — 정모가 있는 칸만. 모집 중 · 확정만(숨김 · 취소 · 끝남 X).
-- 제목 · 시각 · 핀 · 장소 · 연 사람 · id 는 안 내줌. security definer(손님은 정모 표를 못 읽음) — 이 함수가 수만 셈.
create or replace function public.meetup_counts_in(p_region_codes text[], p_from date default current_date, p_days integer default 7)
returns table (region_code text, day date, weekday smallint, meetups integer)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_today date := (now() at time zone 'Asia/Seoul')::date; v_from date; v_days integer;
begin
  if p_region_codes is null or cardinality(p_region_codes) not between 1 and 30
     or exists (select 1 from unnest(p_region_codes) c where c is null or char_length(c) not between 2 and 40) then
    raise exception 'INVALID_INPUT' using errcode = 'P0001', hint = '동네 1~30곳';
  end if;
  v_from := coalesce(p_from, v_today);
  v_days := coalesce(p_days, 7);
  if v_days not between 1 and 14 or v_from not between v_today - 1 and v_today + 14 then
    raise exception 'INVALID_INPUT' using errcode = 'P0001', hint = '오늘부터 14일 안';
  end if;
  return query
  select m.region_code, (m.starts_at at time zone 'Asia/Seoul')::date as d,
         extract(dow from (m.starts_at at time zone 'Asia/Seoul'))::smallint, count(*)::integer
  from public.meetups m
  where m.region_code = any(p_region_codes)
    and m.status in ('recruiting', 'confirmed')
    and m.starts_at >= now()
    and (m.starts_at at time zone 'Asia/Seoul')::date >= v_from
    and (m.starts_at at time zone 'Asia/Seoul')::date < v_from + v_days
  group by 1, 2, 3
  order by 1, 2;
end $$;
revoke all on function public.meetup_counts_in(text[], date, integer) from public, anon, authenticated;
grant execute on function public.meetup_counts_in(text[], date, integer) to anon, authenticated;

commit;
