-- v2s ⑱ 맞추기 — PC 에서 짜고 폰에서 바로(기기끼리 같은 자료). 더하기만: 있는 표·칸·제약·함수는 그대로, 새 표 7개 · 새 함수만.
--
-- 새 표(본인만 읽음 · 쓰기는 아래 서버 함수로만 · 손님 안 됨)
--   sync_lines     블록 줄(한 번의 운동). 하루에 여러 줄(아침/저녁 딱지는 선택) · 줄 안 블록 순서 = 그날 훈련 순서.
--                  blocks 모양은 site/lib/blocks/types.ts(가지 v2/blocks-types 25d7511)의 Block[] 그대로 — 서버는 크기 · 깊이 · 블록 종류 이름만 봄.
--   sync_items     내 것: day(내 하루 저장) · routine(내 루틴 = 동작 줄) · workout(내 훈련)
--   sync_favorites 즐겨찾기: course · workout (옛 saved_items(race · shoe)는 건드리지 않음)
--   sync_settings  운동 쪽 설정만(메트로놈 · 음성 · 넣기 기본값 등 — 정해 둔 이름만 받음)
--   sync_resume    이어 하기 자리(몇 번째 블록 · 구간 · 초 + 기기가 올린 작은 요약)
--   run_merges     합친 기록(타이머 줄 + 워치 줄을 한 카드로). activities 줄은 바꾸지 않음 → [따로 두기] = 이 줄만 끝냄.
--   sync_rest_days [오늘은 쉬기]로 정한 날(하루 한 줄 · rest 참/거짓). 연속 기록(lib/records activeStreak 의 restDays)이 이 날도 셈.
-- 두 기기 동시 고침: 줄마다 client_ms(기기 시각, 서버 시각 + 5초로 자름) · rev · updated_at(서버) · prev(바로 앞 한 벌).
--   더 늦은 client_ms 가 남음 · 늦게 온 옛 고침은 applied=false + 서버 줄을 돌려줌 · 되돌리기 1단계(prev 와 맞바꿈, 한 번 더 = 다시 하기).
--   가져오기: sync_pull(이 시각) → updated_at 이 그 뒤인 줄만(지운 줄은 deleted=true 로). 다음 번엔 next_since 를 넘김.
-- 서버에 두지 않는 것: 몸 자료(몸무게 · 키 · 나이 · 심박 최대값 …) · GPS 길 · 워치 원자료. jsonb 안 열쇠 이름으로도 막음(BODY_DATA_NOT_STORED).
-- 한도: 스위치 sync.limits(기본 꺼짐 = 아래 기본값, 켜면 payload 값 · 정해 둔 위 한도 안).
--   개수 한도(routines · workouts · favorites)의 무료 · 프리미엄 나누기: 스위치 sync.tier_limits(기본 꺼짐, 숫자 칸은 빈 값).
--   켜도 그 사람 등급의 숫자가 비어 있으면 위 기본 한도. 프리미엄 판정은 v24 runningbom_private.is_premium 그대로.
-- 되돌리기: supabase/rollback/20261212090000_v2s_sync_down.sql
begin;

-- 0. 스위치 · 한도 -----------------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('sync.limits', false, '{"line_bytes":16384,"item_bytes":16384,"max_depth":10,"lines_per_day":2,"blocks_per_line":12,"moves_per_routine":40,"routines":50,"workouts":50,"favorites":500,"batch":31,"date_back_days":400,"date_ahead_days":400,"resume_bytes":2000,"merge_gap_sec":600,"merge_overlap_pct":70,"note":"꺼짐 = 기본값, 켜면 payload 값(정해 둔 위 한도 안)"}')
on conflict (key) do nothing;

create or replace function runningbom_private.sync_limit(p_key text) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_def integer; v_lo integer; v_hi integer; v_on boolean; v_payload jsonb; v text;
begin
  select t.d, t.lo, t.hi into v_def, v_lo, v_hi from (values
    ('line_bytes', 16384, 1024, 65536), ('item_bytes', 16384, 1024, 65536), ('max_depth', 10, 4, 16),
    ('lines_per_day', 2, 1, 6), ('blocks_per_line', 12, 1, 40), ('moves_per_routine', 40, 1, 100),
    ('routines', 50, 0, 500), ('workouts', 50, 0, 500), ('favorites', 500, 0, 2000), ('batch', 31, 1, 100),
    ('date_back_days', 400, 7, 1000), ('date_ahead_days', 400, 7, 1000), ('resume_bytes', 2000, 200, 8000),
    ('merge_gap_sec', 600, 60, 3600), ('merge_overlap_pct', 70, 1, 99)) t(k, d, lo, hi)
  where t.k = p_key;
  if not found then raise exception 'unknown sync limit %', p_key using errcode = '22023'; end if;
  select f.enabled, f.payload into v_on, v_payload from public.feature_flags f where f.key = 'sync.limits';
  if coalesce(v_on, false) then
    v := v_payload ->> p_key;
    if v ~ '^\d{1,7}$' then return least(v_hi, greatest(v_lo, v::integer)); end if;
  end if;
  return v_def;
end $$;
revoke all on function runningbom_private.sync_limit(text) from public, anon, authenticated;

insert into public.feature_flags(key, enabled, payload) values
  ('sync.tier_limits', false, '{"free":{"routines":null,"workouts":null,"favorites":null},"premium":{"routines":null,"workouts":null,"favorites":null},"note":"켜면 그 등급 숫자(빈 값이면 sync.limits 기본)"}')
on conflict (key) do nothing;

-- 개수 한도(사람마다): 스위치 sync.tier_limits 가 켜져 있고 그 등급 숫자가 있으면 그 값(sync_limit 과 같은 위 한도 안), 아니면 sync_limit.
create or replace function runningbom_private.sync_count_limit(p_user uuid, p_key text) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_on boolean; v_payload jsonb; v text; v_hi integer;
begin
  if p_key not in ('routines', 'workouts', 'favorites') then raise exception 'unknown sync count limit %', p_key using errcode = '22023'; end if;
  select f.enabled, f.payload into v_on, v_payload from public.feature_flags f where f.key = 'sync.tier_limits';
  if coalesce(v_on, false) then
    v := v_payload -> (case when runningbom_private.is_premium(p_user) then 'premium' else 'free' end) ->> p_key;
    if v ~ '^\d{1,7}$' then
      v_hi := case p_key when 'favorites' then 2000 else 500 end;
      return least(v_hi, v::integer);
    end if;
  end if;
  return runningbom_private.sync_limit(p_key);
end $$;
revoke all on function runningbom_private.sync_count_limit(uuid, text) from public, anon, authenticated;

-- 1. 도우미 ---------------------------------------------------------------------------------------------
create or replace function runningbom_private.sync_id_ok(p text) returns boolean
language sql immutable set search_path = '' as $$ select coalesce(p ~ '^[A-Za-z0-9_-]{1,64}$', false) $$;
revoke all on function runningbom_private.sync_id_ok(text) from public, anon, authenticated;

-- 기기 시각(ms). 비면 서버 시각, 서버 시각 + 5초보다 늦으면 자름(시계가 빠른 기기가 늘 이기지 않게).
create or replace function runningbom_private.sync_ms(p bigint) returns bigint
language sql stable set search_path = '' as $$
  select least(case when p is null then (extract(epoch from now()) * 1000)::bigint else greatest(p, 0) end, (extract(epoch from now()) * 1000)::bigint + 5000)
$$;
revoke all on function runningbom_private.sync_ms(bigint) from public, anon, authenticated;

-- jsonb 하나 검사: 바이트 · 깊이 · 몸 자료/위치 열쇠. 문제 없으면 null.
create or replace function runningbom_private.sync_doc_problem(p_doc jsonb, p_max_bytes integer, p_max_depth integer) returns text
language plpgsql immutable set search_path = '' as $$
declare v_depth integer; v_bad boolean;
begin
  if p_doc is null then return 'INVALID_INPUT'; end if;
  if octet_length(p_doc::text) > p_max_bytes then return 'SYNC_TOO_BIG'; end if;
  with recursive walk(v, d, k) as (
    select p_doc, 1, null::text
    union all
    select c.v, w.d + 1, c.k
      from walk w
      cross join lateral (
        select e.value as v, e.key as k from jsonb_each(case when jsonb_typeof(w.v) = 'object' then w.v else '{}'::jsonb end) e
        union all
        select a.value, null::text from jsonb_array_elements(case when jsonb_typeof(w.v) = 'array' then w.v else '[]'::jsonb end) a
      ) c
     where w.d <= p_max_depth
  )
  select max(d), coalesce(bool_or(lower(regexp_replace(k, '[_\- ]', '', 'g')) ~
           '^(weight|weightkg|height|heightcm|age|birth|birthyear|birthday|bmi|bodyfat|bodyweight|hrmax|maxhr|heartratemax|restinghr|resthr|sex|gender|lat|lng|lon|latitude|longitude|latlng|coords|coordinates|polyline|gps|gpstrack|route|routepoints|trackpoints|points)$'), false)
    into v_depth, v_bad from walk;
  if v_depth > p_max_depth then return 'SYNC_TOO_DEEP'; end if;
  if v_bad then return 'BODY_DATA_NOT_STORED'; end if;
  return null;
end $$;
revoke all on function runningbom_private.sync_doc_problem(jsonb, integer, integer) from public, anon, authenticated;

-- 블록 배열: 배열 · 개수 · 블록마다 id(글자) + kind(7종류) · 크기 · 깊이 · 몸 자료.
create or replace function runningbom_private.sync_blocks_problem(p_blocks jsonb, p_max_bytes integer) returns text
language plpgsql stable set search_path = '' as $$
begin
  if p_blocks is null or jsonb_typeof(p_blocks) <> 'array' then return 'INVALID_INPUT'; end if;
  if jsonb_array_length(p_blocks) > runningbom_private.sync_limit('blocks_per_line') then return 'SYNC_TOO_MANY_BLOCKS'; end if;
  if exists (select 1 from jsonb_array_elements(p_blocks) b
              where jsonb_typeof(b) <> 'object' or jsonb_typeof(b -> 'id') is distinct from 'string'
                 or char_length(b ->> 'id') not between 1 and 64
                 or coalesce(b ->> 'kind', '') not in ('warmup', 'run', 'walk', 'drill', 'strength', 'cooldown', 'rest')) then
    return 'INVALID_INPUT';
  end if;
  return runningbom_private.sync_doc_problem(p_blocks, p_max_bytes, runningbom_private.sync_limit('max_depth'));
end $$;
revoke all on function runningbom_private.sync_blocks_problem(jsonb, integer) from public, anon, authenticated;

create or replace function runningbom_private.sync_fail(p_code text) returns void
language plpgsql set search_path = '' as $$
begin
  perform runningbom_private.fail(p_code, case p_code
    when 'SYNC_TOO_BIG' then '너무 큼'
    when 'SYNC_TOO_DEEP' then '너무 깊음'
    when 'SYNC_TOO_MANY_BLOCKS' then '블록 수 한도'
    when 'BODY_DATA_NOT_STORED' then '몸 자료 · 위치는 기기에만'
    when 'SYNC_DATE_RANGE' then '날짜 범위 밖'
    when 'SYNC_DAY_FULL' then '하루 줄 수 한도'
    when 'SYNC_ITEMS_FULL' then '저장 개수 한도'
    when 'SYNC_BATCH_LIMIT' then '한 번에 보내는 수 한도'
    when 'NOTHING_TO_REVERT' then '되돌릴 것 없음'
    when 'NOT_FOUND' then '없음'
    when 'RUNS_NOT_SAME' then '같은 달리기 아님'
    when 'RUN_ALREADY_MERGED' then '이미 합친 기록'
    else '입력 확인' end);
end $$;
revoke all on function runningbom_private.sync_fail(text) from public, anon, authenticated;

-- 2. 표 --------------------------------------------------------------------------------------------------
create table if not exists public.sync_lines (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  on_date date not null,
  slot text check (slot is null or slot in ('am', 'pm')),
  seq smallint not null default 0 check (seq between 0 and 9),
  name text check (name is null or char_length(name) between 1 and 40),
  blocks jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array'),
  schema_version smallint not null default 1 check (schema_version between 1 and 100),
  client_ms bigint not null check (client_ms >= 0),
  rev integer not null default 1 check (rev >= 1),
  prev jsonb,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists sync_lines_user_updated_idx on public.sync_lines(user_id, updated_at);
create index if not exists sync_lines_user_date_idx on public.sync_lines(user_id, on_date) where deleted_at is null;

create table if not exists public.sync_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('day', 'routine', 'workout')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  name text not null check (char_length(name) between 1 and 40),
  body jsonb not null check (jsonb_typeof(body) = 'object'),
  schema_version smallint not null default 1 check (schema_version between 1 and 100),
  client_ms bigint not null check (client_ms >= 0),
  rev integer not null default 1 check (rev >= 1),
  prev jsonb,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists sync_items_user_updated_idx on public.sync_items(user_id, updated_at);

create table if not exists public.sync_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('course', 'workout')),
  item_id text not null check (item_id ~ '^[a-zA-Z0-9_-]{1,150}$'),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);
create index if not exists sync_favorites_user_updated_idx on public.sync_favorites(user_id, updated_at);

create table if not exists public.sync_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 2000),
  rev integer not null default 1 check (rev >= 1),
  updated_at timestamptz not null default now()
);

create table if not exists public.sync_resume (
  user_id uuid primary key references auth.users(id) on delete cascade,
  line_id text not null check (line_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  on_date date not null,
  block_index smallint not null check (block_index between 0 and 99),
  step_index smallint not null check (step_index between 0 and 499),
  sec integer not null check (sec between 0 and 86400),
  summary jsonb check (summary is null or (jsonb_typeof(summary) = 'object' and octet_length(summary::text) <= 8000)),
  paused_at timestamptz not null,
  client_ms bigint not null check (client_ms >= 0),
  rev integer not null default 1 check (rev >= 1),
  cleared_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.run_merges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  timer_id uuid not null references public.activities(id) on delete cascade,
  watch_id uuid not null references public.activities(id) on delete cascade,
  distance_from text not null default 'timer' check (distance_from in ('timer', 'watch')),
  start_gap_sec integer not null check (start_gap_sec between 0 and 86400),
  overlap_pct smallint not null check (overlap_pct between 0 and 100),
  split_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (timer_id <> watch_id),
  unique (timer_id, watch_id)
);
create index if not exists run_merges_user_updated_idx on public.run_merges(user_id, updated_at);
create unique index if not exists run_merges_timer_live on public.run_merges(timer_id) where split_at is null;
create unique index if not exists run_merges_watch_live on public.run_merges(watch_id) where split_at is null;

create table if not exists public.sync_rest_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  on_date date not null,
  rest boolean not null default true,
  client_ms bigint not null check (client_ms >= 0),
  rev integer not null default 1 check (rev >= 1),
  prev jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, on_date)
);
create index if not exists sync_rest_days_user_updated_idx on public.sync_rest_days(user_id, updated_at);

-- 본인만 읽음(RLS). 쓰기 권한은 주지 않음(서버 함수로만). 손님(anon)은 아무것도.
alter table public.sync_lines enable row level security;
alter table public.sync_items enable row level security;
alter table public.sync_favorites enable row level security;
alter table public.sync_settings enable row level security;
alter table public.sync_resume enable row level security;
alter table public.run_merges enable row level security;
alter table public.sync_rest_days enable row level security;
drop policy if exists sync_lines_own_read on public.sync_lines;
create policy sync_lines_own_read on public.sync_lines for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists sync_items_own_read on public.sync_items;
create policy sync_items_own_read on public.sync_items for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists sync_favorites_own_read on public.sync_favorites;
create policy sync_favorites_own_read on public.sync_favorites for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists sync_settings_own_read on public.sync_settings;
create policy sync_settings_own_read on public.sync_settings for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists sync_resume_own_read on public.sync_resume;
create policy sync_resume_own_read on public.sync_resume for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists run_merges_own_read on public.run_merges;
create policy run_merges_own_read on public.run_merges for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists sync_rest_days_own_read on public.sync_rest_days;
create policy sync_rest_days_own_read on public.sync_rest_days for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.sync_lines, public.sync_items, public.sync_favorites, public.sync_settings, public.sync_resume, public.run_merges, public.sync_rest_days from public, anon, authenticated;
grant select on public.sync_lines, public.sync_items, public.sync_favorites, public.sync_settings, public.sync_resume, public.run_merges, public.sync_rest_days to authenticated;

-- 3. 줄 → 돌려주는 모양 ----------------------------------------------------------------------------------
create or replace function runningbom_private.sync_line_snap(r public.sync_lines) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('on_date', r.on_date, 'slot', r.slot, 'seq', r.seq, 'name', r.name, 'blocks', r.blocks,
    'schema_version', r.schema_version, 'client_ms', r.client_ms, 'deleted', r.deleted_at is not null, 'rev', r.rev)
$$;
create or replace function runningbom_private.sync_line_out(r public.sync_lines) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'date', r.on_date, 'slot', r.slot, 'seq', r.seq, 'name', r.name,
    'blocks', case when r.deleted_at is null then r.blocks else '[]'::jsonb end, 'schema_version', r.schema_version,
    'client_ms', r.client_ms, 'rev', r.rev, 'updated_at', r.updated_at, 'deleted', r.deleted_at is not null, 'can_revert', r.prev is not null)
$$;
create or replace function runningbom_private.sync_item_snap(r public.sync_items) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('name', r.name, 'body', r.body, 'schema_version', r.schema_version, 'client_ms', r.client_ms,
    'deleted', r.deleted_at is not null, 'rev', r.rev)
$$;
create or replace function runningbom_private.sync_item_out(r public.sync_items) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('kind', r.kind, 'id', r.id, 'name', r.name, 'body', case when r.deleted_at is null then r.body else '{}'::jsonb end,
    'schema_version', r.schema_version, 'client_ms', r.client_ms, 'rev', r.rev, 'updated_at', r.updated_at,
    'deleted', r.deleted_at is not null, 'can_revert', r.prev is not null)
$$;
create or replace function runningbom_private.sync_resume_out(r public.sync_resume) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('line_id', r.line_id, 'date', r.on_date, 'block_index', r.block_index, 'step_index', r.step_index,
    'sec', r.sec, 'summary', r.summary, 'paused_at', r.paused_at, 'client_ms', r.client_ms, 'rev', r.rev, 'updated_at', r.updated_at,
    'cleared', r.cleared_at is not null)
$$;
-- 합친 카드: 뼈대(시간 · 훈련 연결)는 타이머 줄, 심박 · 발걸음(케이던스) · 고도는 워치 줄(없으면 타이머 값), 거리는 고른 쪽.
create or replace function runningbom_private.run_merge_out(m public.run_merges) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'timer_id', m.timer_id, 'watch_id', m.watch_id, 'distance_from', m.distance_from,
    'start_gap_sec', m.start_gap_sec, 'overlap_pct', m.overlap_pct, 'split', m.split_at is not null, 'updated_at', m.updated_at,
    'merged', jsonb_build_object(
      'completed_at', t.completed_at,
      'duration_sec', coalesce(t.duration_sec, t.duration_minutes * 60),
      'distance_km', case when m.distance_from = 'watch' then w.distance_km else t.distance_km end,
      'timer_km', t.distance_km, 'watch_km', w.distance_km,
      'avg_hr', coalesce(w.avg_hr, t.avg_hr), 'max_hr', coalesce(w.max_hr, t.max_hr),
      'cadence_spm', coalesce(w.cadence_spm, t.cadence_spm), 'elevation_gain_m', coalesce(w.elevation_gain_m, t.elevation_gain_m),
      'plan_session_id', t.plan_session_id))
  from public.activities t, public.activities w
  where t.id = m.timer_id and w.id = m.watch_id
$$;
revoke all on function runningbom_private.sync_line_snap(public.sync_lines), runningbom_private.sync_line_out(public.sync_lines),
  runningbom_private.sync_item_snap(public.sync_items), runningbom_private.sync_item_out(public.sync_items),
  runningbom_private.sync_resume_out(public.sync_resume), runningbom_private.run_merge_out(public.run_merges) from public, anon, authenticated;

-- 4. 블록 줄 넣기 · 고치기 · 지우기(여러 줄 한 번에 — 끌어서 날을 옮기면 두 줄) ------------------------------
--    p_lines: [{ id, date:'YYYY-MM-DD', slot?:'am'|'pm'|null, seq?:0~9, name?, blocks:[Block…], schema_version?, client_ms, deleted?:true }]
--    돌려주는 값: { results:[{ id, applied, rev?, updated_at?, line?(늦게 온 고침이면 서버 줄) }], now }
create or replace function public.sync_put_lines(p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); e jsonb; r public.sync_lines; v_found boolean; v_ms bigint; v_del boolean;
  v_date date; v_slot text; v_seq smallint; v_name text; v_blocks jsonb; v_ver smallint; v_problem text;
  v_out jsonb := '[]'::jsonb; v_dates date[] := '{}'; v_today date := runningbom_private.kst_today(); v_bad date;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  if jsonb_array_length(p_lines) > runningbom_private.sync_limit('batch') then perform runningbom_private.sync_fail('SYNC_BATCH_LIMIT'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));

  for e in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(e) <> 'object' or not runningbom_private.sync_id_ok(e ->> 'id') or coalesce(e ->> 'client_ms', '') !~ '^\d{1,15}$'
       or (e ? 'deleted' and jsonb_typeof(e -> 'deleted') <> 'boolean') then
      perform runningbom_private.sync_fail('INVALID_INPUT');
    end if;
    v_ms := runningbom_private.sync_ms((e ->> 'client_ms')::bigint);
    v_del := coalesce((e ->> 'deleted')::boolean, false);
    select * into r from public.sync_lines where user_id = v_uid and id = e ->> 'id' for update;
    v_found := found;
    if v_found and r.client_ms > v_ms then   -- 더 늦은 고침이 이미 있음 → 서버 것이 남음
      v_out := v_out || jsonb_build_array(jsonb_build_object('id', r.id, 'applied', false, 'line', runningbom_private.sync_line_out(r)));
      continue;
    end if;

    if v_del then
      if v_found and r.deleted_at is null then
        update public.sync_lines set prev = runningbom_private.sync_line_snap(r), deleted_at = now(), client_ms = v_ms, rev = rev + 1, updated_at = now()
         where user_id = v_uid and id = r.id returning * into r;
      end if;
      v_out := v_out || jsonb_build_array(jsonb_build_object('id', e ->> 'id', 'applied', true, 'rev', case when v_found then r.rev end, 'updated_at', case when v_found then r.updated_at end));
      continue;
    end if;

    if coalesce(e ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$' then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
    begin v_date := (e ->> 'date')::date; exception when others then perform runningbom_private.sync_fail('INVALID_INPUT'); end;
    if v_date < v_today - runningbom_private.sync_limit('date_back_days') or v_date > v_today + runningbom_private.sync_limit('date_ahead_days') then
      perform runningbom_private.sync_fail('SYNC_DATE_RANGE');
    end if;
    v_slot := e ->> 'slot';
    if v_slot is not null and v_slot not in ('am', 'pm') then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
    if e ->> 'seq' is not null and not runningbom_private.int_in(e ->> 'seq', 0, 9) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
    v_seq := coalesce((e ->> 'seq')::smallint, 0);
    v_name := nullif(btrim(e ->> 'name'), '');
    if v_name is not null and char_length(v_name) > 40 then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
    if e ->> 'schema_version' is not null and not runningbom_private.int_in(e ->> 'schema_version', 1, 100) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
    v_ver := coalesce((e ->> 'schema_version')::smallint, 1);
    v_blocks := e -> 'blocks';
    v_problem := runningbom_private.sync_blocks_problem(v_blocks, runningbom_private.sync_limit('line_bytes'));
    if v_problem is not null then perform runningbom_private.sync_fail(v_problem); end if;

    if v_found and r.deleted_at is null and r.on_date = v_date and r.slot is not distinct from v_slot and r.seq = v_seq
       and r.name is not distinct from v_name and r.blocks = v_blocks and r.schema_version = v_ver then
      -- 같은 내용(저절로 저장이 한 번 더 옴): rev · 되돌리기 한 벌은 그대로
      update public.sync_lines set client_ms = v_ms where user_id = v_uid and id = r.id;
    elsif v_found then
      update public.sync_lines set prev = runningbom_private.sync_line_snap(r), on_date = v_date, slot = v_slot, seq = v_seq, name = v_name,
             blocks = v_blocks, schema_version = v_ver, client_ms = v_ms, deleted_at = null, rev = rev + 1, updated_at = now()
       where user_id = v_uid and id = r.id returning * into r;
    else
      insert into public.sync_lines(user_id, id, on_date, slot, seq, name, blocks, schema_version, client_ms)
      values (v_uid, e ->> 'id', v_date, v_slot, v_seq, v_name, v_blocks, v_ver, v_ms) returning * into r;
    end if;
    v_dates := v_dates || v_date;
    v_out := v_out || jsonb_build_array(jsonb_build_object('id', r.id, 'applied', true, 'rev', r.rev, 'updated_at', r.updated_at));
  end loop;

  select d into v_bad from unnest(v_dates) d
   where (select count(*) from public.sync_lines l where l.user_id = v_uid and l.on_date = d and l.deleted_at is null) > runningbom_private.sync_limit('lines_per_day')
   limit 1;
  if v_bad is not null then perform runningbom_private.sync_fail('SYNC_DAY_FULL'); end if;
  return jsonb_build_object('results', v_out, 'now', now());
end $$;
revoke all on function public.sync_put_lines(jsonb) from public, anon, authenticated;
grant execute on function public.sync_put_lines(jsonb) to authenticated;

-- 되돌리기 1단계: 바로 앞 한 벌과 맞바꿈(한 번 더 누르면 다시 하기). 되돌린 것이 다른 기기 옛 고침에 밀리지 않게 client_ms = 지금.
create or replace function public.sync_revert_line(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_lines; p jsonb;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not runningbom_private.sync_id_ok(p_id) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_lines where user_id = v_uid and id = p_id for update;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  if r.prev is null then perform runningbom_private.sync_fail('NOTHING_TO_REVERT'); end if;
  p := r.prev;
  update public.sync_lines set prev = runningbom_private.sync_line_snap(r),
         on_date = (p ->> 'on_date')::date, slot = p ->> 'slot', seq = (p ->> 'seq')::smallint, name = p ->> 'name', blocks = p -> 'blocks',
         schema_version = (p ->> 'schema_version')::smallint,
         deleted_at = case when (p ->> 'deleted')::boolean then now() end,
         client_ms = greatest(r.client_ms + 1, runningbom_private.sync_ms(null)), rev = rev + 1, updated_at = now()
   where user_id = v_uid and id = p_id returning * into r;
  if r.deleted_at is null and (select count(*) from public.sync_lines l where l.user_id = v_uid and l.on_date = r.on_date and l.deleted_at is null)
       > runningbom_private.sync_limit('lines_per_day') then
    perform runningbom_private.sync_fail('SYNC_DAY_FULL');
  end if;
  return runningbom_private.sync_line_out(r);
end $$;
revoke all on function public.sync_revert_line(text) from public, anon, authenticated;
grant execute on function public.sync_revert_line(text) to authenticated;

-- 5. 내 것(내 하루 저장 · 내 루틴 · 내 훈련) ------------------------------------------------------------------
--    p = { kind:'day'|'routine'|'workout', id, name, body, schema_version?, client_ms, deleted?:true }
--    body: day = { blocks:[Block…] } · routine = { moves:[MoveRef…], … } · workout = { mode:'run'|'walk', … }
create or replace function public.sync_put_item(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); r public.sync_items; v_found boolean; v_kind text; v_ms bigint; v_del boolean; v_name text; v_body jsonb;
  v_ver smallint; v_problem text; v_cap integer; v_used integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  v_kind := p ->> 'kind';
  if p is null or jsonb_typeof(p) <> 'object' or coalesce(v_kind, '') not in ('day', 'routine', 'workout') or not runningbom_private.sync_id_ok(p ->> 'id')
     or coalesce(p ->> 'client_ms', '') !~ '^\d{1,15}$' or (p ? 'deleted' and jsonb_typeof(p -> 'deleted') <> 'boolean') then
    perform runningbom_private.sync_fail('INVALID_INPUT');
  end if;
  v_ms := runningbom_private.sync_ms((p ->> 'client_ms')::bigint);
  v_del := coalesce((p ->> 'deleted')::boolean, false);
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_items where user_id = v_uid and kind = v_kind and id = p ->> 'id' for update;
  v_found := found;
  if v_found and r.client_ms > v_ms then
    return jsonb_build_object('applied', false, 'item', runningbom_private.sync_item_out(r));
  end if;
  if v_del then
    if v_found and r.deleted_at is null then
      update public.sync_items set prev = runningbom_private.sync_item_snap(r), deleted_at = now(), client_ms = v_ms, rev = rev + 1, updated_at = now()
       where user_id = v_uid and kind = v_kind and id = r.id returning * into r;
    end if;
    return jsonb_build_object('applied', true, 'item', case when v_found then runningbom_private.sync_item_out(r) end);
  end if;

  v_name := btrim(coalesce(p ->> 'name', ''));
  v_body := p -> 'body';
  if char_length(v_name) not between 1 and 40 or v_body is null or jsonb_typeof(v_body) <> 'object' then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  if p ->> 'schema_version' is not null and not runningbom_private.int_in(p ->> 'schema_version', 1, 100) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  v_ver := coalesce((p ->> 'schema_version')::smallint, 1);
  if v_kind = 'day' then
    v_problem := runningbom_private.sync_blocks_problem(v_body -> 'blocks', runningbom_private.sync_limit('item_bytes'));
  elsif v_kind = 'routine' then
    if jsonb_typeof(v_body -> 'moves') is distinct from 'array'
       or exists (select 1 from jsonb_array_elements(v_body -> 'moves') m where jsonb_typeof(m) <> 'object' or jsonb_typeof(m -> 'moveId') is distinct from 'string') then
      v_problem := 'INVALID_INPUT';
    elsif jsonb_array_length(v_body -> 'moves') > runningbom_private.sync_limit('moves_per_routine') then
      v_problem := 'SYNC_TOO_MANY_BLOCKS';
    end if;
  elsif coalesce(v_body ->> 'mode', '') not in ('run', 'walk') then
    v_problem := 'INVALID_INPUT';
  end if;
  v_problem := coalesce(v_problem, runningbom_private.sync_doc_problem(v_body, runningbom_private.sync_limit('item_bytes'), runningbom_private.sync_limit('max_depth')));
  if v_problem is not null then perform runningbom_private.sync_fail(v_problem); end if;

  if v_found and r.deleted_at is null and r.name = v_name and r.body = v_body and r.schema_version = v_ver then
    update public.sync_items set client_ms = v_ms where user_id = v_uid and kind = v_kind and id = r.id;
  elsif v_found then
    update public.sync_items set prev = runningbom_private.sync_item_snap(r), name = v_name, body = v_body, schema_version = v_ver,
           client_ms = v_ms, deleted_at = null, rev = rev + 1, updated_at = now()
     where user_id = v_uid and kind = v_kind and id = r.id returning * into r;
  else
    insert into public.sync_items(user_id, kind, id, name, body, schema_version, client_ms)
    values (v_uid, v_kind, p ->> 'id', v_name, v_body, v_ver, v_ms) returning * into r;
  end if;
  -- 개수 한도: 내 하루 저장 + 내 루틴은 routines 하나로, 내 훈련은 workouts
  v_cap := runningbom_private.sync_count_limit(v_uid, case when v_kind = 'workout' then 'workouts' else 'routines' end);
  select count(*) into v_used from public.sync_items
   where user_id = v_uid and deleted_at is null and (case when v_kind = 'workout' then kind = 'workout' else kind in ('day', 'routine') end);
  if v_used > v_cap then perform runningbom_private.sync_fail('SYNC_ITEMS_FULL'); end if;
  return jsonb_build_object('applied', true, 'item', runningbom_private.sync_item_out(r));
end $$;
revoke all on function public.sync_put_item(jsonb) from public, anon, authenticated;
grant execute on function public.sync_put_item(jsonb) to authenticated;

create or replace function public.sync_revert_item(p_kind text, p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_items; p jsonb; v_used integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if coalesce(p_kind, '') not in ('day', 'routine', 'workout') or not runningbom_private.sync_id_ok(p_id) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_items where user_id = v_uid and kind = p_kind and id = p_id for update;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  if r.prev is null then perform runningbom_private.sync_fail('NOTHING_TO_REVERT'); end if;
  p := r.prev;
  update public.sync_items set prev = runningbom_private.sync_item_snap(r), name = p ->> 'name', body = p -> 'body',
         schema_version = (p ->> 'schema_version')::smallint, deleted_at = case when (p ->> 'deleted')::boolean then now() end,
         client_ms = greatest(r.client_ms + 1, runningbom_private.sync_ms(null)), rev = rev + 1, updated_at = now()
   where user_id = v_uid and kind = p_kind and id = p_id returning * into r;
  select count(*) into v_used from public.sync_items
   where user_id = v_uid and deleted_at is null and (case when p_kind = 'workout' then kind = 'workout' else kind in ('day', 'routine') end);
  if v_used > runningbom_private.sync_count_limit(v_uid, case when p_kind = 'workout' then 'workouts' else 'routines' end) then perform runningbom_private.sync_fail('SYNC_ITEMS_FULL'); end if;
  return runningbom_private.sync_item_out(r);
end $$;
revoke all on function public.sync_revert_item(text, text) from public, anon, authenticated;
grant execute on function public.sync_revert_item(text, text) to authenticated;

-- 6. 즐겨찾기(코스 · 훈련). 끄면 지운 표시(다른 기기가 "이 시각 뒤" 가져오기로 알게).
create or replace function public.sync_set_favorite(p_kind text, p_item_id text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_favorites; v_used integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if coalesce(p_kind, '') not in ('course', 'workout') or coalesce(p_item_id, '') !~ '^[a-zA-Z0-9_-]{1,150}$' or p_on is null then
    perform runningbom_private.sync_fail('INVALID_INPUT');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  if p_on then
    insert into public.sync_favorites(user_id, kind, item_id) values (v_uid, p_kind, p_item_id)
    on conflict (user_id, kind, item_id) do update set deleted_at = null, updated_at = now() where public.sync_favorites.deleted_at is not null;
    select count(*) into v_used from public.sync_favorites where user_id = v_uid and deleted_at is null;
    if v_used > runningbom_private.sync_count_limit(v_uid, 'favorites') then perform runningbom_private.sync_fail('SYNC_ITEMS_FULL'); end if;
  else
    update public.sync_favorites set deleted_at = now(), updated_at = now()
     where user_id = v_uid and kind = p_kind and item_id = p_item_id and deleted_at is null;
  end if;
  select * into r from public.sync_favorites where user_id = v_uid and kind = p_kind and item_id = p_item_id;
  return jsonb_build_object('kind', p_kind, 'item_id', p_item_id, 'on', found and r.deleted_at is null, 'updated_at', r.updated_at);
end $$;
revoke all on function public.sync_set_favorite(text, text, boolean) from public, anon, authenticated;
grant execute on function public.sync_set_favorite(text, text, boolean) to authenticated;

-- 7. 운동 쪽 설정(정해 둔 이름만 · 몸 자료 칸은 없음). 고친 칸만 보냄, null = 그 칸 지움.
create or replace function runningbom_private.sync_settings_ok(s jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(s) = 'object' and octet_length(s::text) <= 2000
     and not exists (select 1 from jsonb_object_keys(s) k where k not in (
           'metronome_on', 'metronome_bpm', 'metronome_walk_bpm', 'metronome_by_block', 'voice_on', 'voice', 'voice_volume',
           'music_duck', 'auto_blocks', 'auto_advance', 'auto_advance_sec', 'countdown_sec', 'fit_level', 'walk_speed', 'keep_screen_on'))
     and not exists (select 1 from jsonb_each(s) e
           where e.key in ('metronome_on', 'metronome_by_block', 'voice_on', 'music_duck', 'auto_advance', 'keep_screen_on')
             and jsonb_typeof(e.value) <> 'boolean')
     and not exists (select 1 from jsonb_each(s) e join (values ('metronome_bpm', 150, 220), ('metronome_walk_bpm', 90, 160), ('voice_volume', 0, 100),
                                                               ('auto_advance_sec', 0, 30), ('countdown_sec', 0, 10), ('fit_level', 0, 8)) r(k, lo, hi) on r.k = e.key
           where jsonb_typeof(e.value) <> 'number' or not runningbom_private.int_in(e.value #>> '{}', r.lo, r.hi))
     and (not s ? 'voice' or (jsonb_typeof(s -> 'voice') = 'string' and (s ->> 'voice') ~ '^[a-z0-9_-]{1,24}$'))
     and (not s ? 'auto_blocks' or (s ->> 'auto_blocks') in ('always', 'ask', 'never'))
     and (not s ? 'walk_speed' or (s ->> 'walk_speed') in ('easy', 'brisk', 'fast'));
$$;
revoke all on function runningbom_private.sync_settings_ok(jsonb) from public, anon, authenticated;

create or replace function public.sync_put_settings(p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_settings; v_next jsonb;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' or p_patch = '{}'::jsonb then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_settings where user_id = v_uid for update;
  v_next := jsonb_strip_nulls(coalesce(r.settings, '{}'::jsonb) || p_patch);
  if runningbom_private.sync_doc_problem(p_patch, 2000, 2) is not null or not runningbom_private.sync_settings_ok(v_next) then
    perform runningbom_private.sync_fail(coalesce(runningbom_private.sync_doc_problem(p_patch, 2000, 2), 'INVALID_INPUT'));
  end if;
  if r.user_id is null then
    insert into public.sync_settings(user_id, settings) values (v_uid, v_next) returning * into r;
  elsif r.settings <> v_next then
    update public.sync_settings set settings = v_next, rev = rev + 1, updated_at = now() where user_id = v_uid returning * into r;
  end if;
  return jsonb_build_object('settings', r.settings, 'rev', r.rev, 'updated_at', r.updated_at);
end $$;
revoke all on function public.sync_put_settings(jsonb) from public, anon, authenticated;
grant execute on function public.sync_put_settings(jsonb) to authenticated;

-- 8. 이어 하기 자리(한 사람에 하나). p = { line_id, date, block_index, step_index, sec, summary?, paused_at?, client_ms }
create or replace function public.sync_put_resume(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_resume; v_ms bigint; v_at timestamptz; v_date date; v_problem text;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p is null or jsonb_typeof(p) <> 'object' or not runningbom_private.sync_id_ok(p ->> 'line_id') or coalesce(p ->> 'client_ms', '') !~ '^\d{1,15}$'
     or coalesce(p ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$'
     or not runningbom_private.int_in(p ->> 'block_index', 0, 99) or not runningbom_private.int_in(p ->> 'step_index', 0, 499)
     or not runningbom_private.int_in(p ->> 'sec', 0, 86400)
     or (p -> 'summary' is not null and jsonb_typeof(p -> 'summary') not in ('object', 'null')) then
    perform runningbom_private.sync_fail('INVALID_INPUT');
  end if;
  begin
    v_date := (p ->> 'date')::date;
    v_at := coalesce((p ->> 'paused_at')::timestamptz, now());
  exception when others then perform runningbom_private.sync_fail('INVALID_INPUT'); end;
  if v_at > now() + interval '10 minutes' or v_date not between runningbom_private.kst_today() - 7 and runningbom_private.kst_today() + 1 then
    perform runningbom_private.sync_fail('SYNC_DATE_RANGE');
  end if;
  if jsonb_typeof(p -> 'summary') = 'object' then
    v_problem := runningbom_private.sync_doc_problem(p -> 'summary', runningbom_private.sync_limit('resume_bytes'), 4);
    if v_problem is not null then perform runningbom_private.sync_fail(v_problem); end if;
  end if;
  v_ms := runningbom_private.sync_ms((p ->> 'client_ms')::bigint);
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_resume where user_id = v_uid for update;
  if found and r.client_ms > v_ms then return jsonb_build_object('applied', false, 'resume', runningbom_private.sync_resume_out(r)); end if;
  insert into public.sync_resume(user_id, line_id, on_date, block_index, step_index, sec, summary, paused_at, client_ms)
  values (v_uid, p ->> 'line_id', v_date, (p ->> 'block_index')::smallint, (p ->> 'step_index')::smallint, (p ->> 'sec')::integer,
          case when jsonb_typeof(p -> 'summary') = 'object' then p -> 'summary' end, v_at, v_ms)
  on conflict (user_id) do update set line_id = excluded.line_id, on_date = excluded.on_date, block_index = excluded.block_index,
     step_index = excluded.step_index, sec = excluded.sec, summary = excluded.summary, paused_at = excluded.paused_at,
     client_ms = excluded.client_ms, cleared_at = null, rev = public.sync_resume.rev + 1, updated_at = now()
  returning * into r;
  return jsonb_build_object('applied', true, 'resume', runningbom_private.sync_resume_out(r));
end $$;
revoke all on function public.sync_put_resume(jsonb) from public, anon, authenticated;
grant execute on function public.sync_put_resume(jsonb) to authenticated;

-- 다 했거나 [여기까지 저장]: 자리를 비움(지운 표시).
create or replace function public.sync_clear_resume(p_client_ms bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_resume; v_ms bigint := runningbom_private.sync_ms(p_client_ms);
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_resume where user_id = v_uid for update;
  if not found then return jsonb_build_object('applied', true, 'resume', null); end if;
  if r.client_ms > v_ms then return jsonb_build_object('applied', false, 'resume', runningbom_private.sync_resume_out(r)); end if;
  if r.cleared_at is null then
    update public.sync_resume set cleared_at = now(), client_ms = v_ms, rev = rev + 1, updated_at = now() where user_id = v_uid returning * into r;
  end if;
  return jsonb_build_object('applied', true, 'resume', runningbom_private.sync_resume_out(r));
end $$;
revoke all on function public.sync_clear_resume(bigint) from public, anon, authenticated;
grant execute on function public.sync_clear_resume(bigint) to authenticated;

-- 9. 합친 기록 -------------------------------------------------------------------------------------------
-- 같은 달리기: 시작 시각 차이 ≤ merge_gap_sec(기본 600초) 이고 겹친 시간이 짧은 쪽의 merge_overlap_pct(기본 70)% 넘게.
-- 같은 두 줄로 다시 부르면 거리 고르기만 바뀜([워치 거리로]). activities 줄은 바꾸지 않음.
create or replace function public.merge_runs(p_timer_id uuid, p_watch_id uuid, p_distance_from text default 'timer') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); t public.activities; w public.activities; m public.run_merges;
  v_ts timestamptz; v_ws timestamptz; v_tsec integer; v_wsec integer; v_gap integer; v_overlap numeric; v_pct integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_timer_id is null or p_watch_id is null or p_timer_id = p_watch_id or coalesce(p_distance_from, '') not in ('timer', 'watch') then
    perform runningbom_private.sync_fail('INVALID_INPUT');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into t from public.activities where id = p_timer_id and user_id = v_uid;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  select * into w from public.activities where id = p_watch_id and user_id = v_uid;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  if exists (select 1 from public.run_merges x where x.split_at is null and not (x.timer_id = p_timer_id and x.watch_id = p_watch_id)
               and (x.timer_id in (p_timer_id, p_watch_id) or x.watch_id in (p_timer_id, p_watch_id))) then
    perform runningbom_private.sync_fail('RUN_ALREADY_MERGED');
  end if;
  v_tsec := coalesce(t.duration_sec, t.duration_minutes * 60);
  v_wsec := coalesce(w.duration_sec, w.duration_minutes * 60);
  v_ts := t.completed_at - make_interval(secs => v_tsec);
  v_ws := w.completed_at - make_interval(secs => v_wsec);
  v_gap := abs(round(extract(epoch from v_ts - v_ws)))::integer;
  v_overlap := greatest(0, extract(epoch from least(t.completed_at, w.completed_at) - greatest(v_ts, v_ws)));
  v_pct := least(100, floor(v_overlap * 100 / greatest(1, least(v_tsec, v_wsec))))::integer;
  if v_gap > runningbom_private.sync_limit('merge_gap_sec') or v_overlap * 100 <= runningbom_private.sync_limit('merge_overlap_pct') * least(v_tsec, v_wsec) then
    perform runningbom_private.sync_fail('RUNS_NOT_SAME');
  end if;
  insert into public.run_merges(user_id, timer_id, watch_id, distance_from, start_gap_sec, overlap_pct)
  values (v_uid, p_timer_id, p_watch_id, p_distance_from, v_gap, v_pct)
  on conflict (timer_id, watch_id) do update set distance_from = excluded.distance_from, start_gap_sec = excluded.start_gap_sec,
     overlap_pct = excluded.overlap_pct, split_at = null, updated_at = now()
  returning * into m;
  return runningbom_private.run_merge_out(m);
end $$;
revoke all on function public.merge_runs(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.merge_runs(uuid, uuid, text) to authenticated;

-- [따로 두기]: 두 줄은 그대로, 묶음만 끝냄.
create or replace function public.split_runs(p_timer_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.run_merges;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  update public.run_merges set split_at = now(), updated_at = now()
   where user_id = v_uid and timer_id = p_timer_id and split_at is null returning * into m;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  return jsonb_build_object('id', m.id, 'timer_id', m.timer_id, 'watch_id', m.watch_id, 'split', true, 'updated_at', m.updated_at);
end $$;
revoke all on function public.split_runs(uuid) from public, anon, authenticated;
grant execute on function public.split_runs(uuid) to authenticated;

-- 9-1. [오늘은 쉬기]로 정한 날(하루 한 줄). p_rest=false = 쉬기 풀기(줄은 남아 다른 기기가 "이 시각 뒤" 가져오기로 앎).
--      나중 것이 남음(client_ms) · 같은 값이면 rev 그대로 · 되돌리기 1단계. 날짜는 오늘(한국)에서 date_back_days 전 ~ 내일.
create or replace function runningbom_private.sync_rest_out(r public.sync_rest_days) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('date', r.on_date, 'rest', r.rest, 'client_ms', r.client_ms, 'rev', r.rev, 'updated_at', r.updated_at, 'can_revert', r.prev is not null)
$$;
revoke all on function runningbom_private.sync_rest_out(public.sync_rest_days) from public, anon, authenticated;

create or replace function public.sync_set_rest_day(p_date date, p_rest boolean, p_client_ms bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_rest_days; v_ms bigint; v_today date := runningbom_private.kst_today();
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_date is null or p_rest is null or (p_client_ms is not null and p_client_ms < 0) then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  if p_date < v_today - runningbom_private.sync_limit('date_back_days') or p_date > v_today + 1 then perform runningbom_private.sync_fail('SYNC_DATE_RANGE'); end if;
  v_ms := runningbom_private.sync_ms(p_client_ms);
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_rest_days where user_id = v_uid and on_date = p_date for update;
  if not found then
    insert into public.sync_rest_days(user_id, on_date, rest, client_ms) values (v_uid, p_date, p_rest, v_ms) returning * into r;
  elsif r.client_ms > v_ms then
    return jsonb_build_object('applied', false, 'day', runningbom_private.sync_rest_out(r));
  elsif r.rest = p_rest then
    update public.sync_rest_days set client_ms = v_ms where user_id = v_uid and on_date = p_date returning * into r;
  else
    update public.sync_rest_days set prev = jsonb_build_object('rest', r.rest, 'client_ms', r.client_ms, 'rev', r.rev),
           rest = p_rest, client_ms = v_ms, rev = rev + 1, updated_at = now()
     where user_id = v_uid and on_date = p_date returning * into r;
  end if;
  return jsonb_build_object('applied', true, 'day', runningbom_private.sync_rest_out(r));
end $$;
revoke all on function public.sync_set_rest_day(date, boolean, bigint) from public, anon, authenticated;
grant execute on function public.sync_set_rest_day(date, boolean, bigint) to authenticated;

create or replace function public.sync_revert_rest_day(p_date date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.sync_rest_days;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_date is null then perform runningbom_private.sync_fail('INVALID_INPUT'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sync:' || v_uid::text, 18));
  select * into r from public.sync_rest_days where user_id = v_uid and on_date = p_date for update;
  if not found then perform runningbom_private.sync_fail('NOT_FOUND'); end if;
  if r.prev is null then perform runningbom_private.sync_fail('NOTHING_TO_REVERT'); end if;
  update public.sync_rest_days set prev = jsonb_build_object('rest', r.rest, 'client_ms', r.client_ms, 'rev', r.rev),
         rest = (r.prev ->> 'rest')::boolean, client_ms = greatest(r.client_ms + 1, runningbom_private.sync_ms(null)), rev = rev + 1, updated_at = now()
   where user_id = v_uid and on_date = p_date returning * into r;
  return runningbom_private.sync_rest_out(r);
end $$;
revoke all on function public.sync_revert_rest_day(date) from public, anon, authenticated;
grant execute on function public.sync_revert_rest_day(date) to authenticated;

-- 10. 가져오기: p_since 뒤 바뀐 것만(지운 표시 포함). p_since 가 비면 전부(지운 것 빼고).
--     next_since = 지금 − 30초(늦게 끝난 거래를 놓치지 않게 조금 겹쳐 가져옴 — 같은 rev 는 기기가 건너뜀).
create or replace function public.sync_pull(p_since timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return jsonb_build_object(
    'now', now(), 'next_since', now() - interval '30 seconds', 'full', p_since is null,
    'lines', coalesce((select jsonb_agg(runningbom_private.sync_line_out(l) order by l.on_date, l.seq, l.id) from public.sync_lines l
                        where l.user_id = v_uid and (case when p_since is null then l.deleted_at is null else l.updated_at > p_since end)), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(runningbom_private.sync_item_out(i) order by i.kind, i.updated_at, i.id) from public.sync_items i
                        where i.user_id = v_uid and (case when p_since is null then i.deleted_at is null else i.updated_at > p_since end)), '[]'::jsonb),
    'favorites', coalesce((select jsonb_agg(jsonb_build_object('kind', f.kind, 'item_id', f.item_id, 'on', f.deleted_at is null, 'updated_at', f.updated_at)
                            order by f.kind, f.created_at, f.item_id) from public.sync_favorites f
                        where f.user_id = v_uid and (case when p_since is null then f.deleted_at is null else f.updated_at > p_since end)), '[]'::jsonb),
    'settings', (select jsonb_build_object('settings', s.settings, 'rev', s.rev, 'updated_at', s.updated_at) from public.sync_settings s
                  where s.user_id = v_uid and (p_since is null or s.updated_at > p_since)),
    'resume', (select runningbom_private.sync_resume_out(r) from public.sync_resume r
                where r.user_id = v_uid and (case when p_since is null then r.cleared_at is null else r.updated_at > p_since end)),
    'merges', coalesce((select jsonb_agg(runningbom_private.run_merge_out(m) order by m.created_at) from public.run_merges m
                         where m.user_id = v_uid and (case when p_since is null then m.split_at is null else m.updated_at > p_since end)), '[]'::jsonb),
    'rest_days', coalesce((select jsonb_agg(runningbom_private.sync_rest_out(d) order by d.on_date) from public.sync_rest_days d
                         where d.user_id = v_uid and (case when p_since is null then d.rest else d.updated_at > p_since end)), '[]'::jsonb));
end $$;
revoke all on function public.sync_pull(timestamptz) from public, anon, authenticated;
grant execute on function public.sync_pull(timestamptz) to authenticated;

commit;
