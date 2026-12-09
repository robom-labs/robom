-- =====================================================================================
-- v24_meet_safety — 로봄 "모임 안전" 묶음(정모·크루방·톡방). 더하기만 하는 migration **초안**.
-- 근거: MASTER_PLAN §15-5(안전·조건) · §15-12(러닝 온도) · §15-13(방장 권한) · §15-14(이모티콘) · §4-9 · §4-10 · §7 · §2-7,
--       build-spec-v23 03 §2-3·§2-7 · 05 §3 · 09 §2–§4.
--
-- !!! 아직 어디에도 적용하지 않았어요. 운영에 직접 적용 금지 !!!
-- 순서: ① 무료 스테이징에 source-v57 사슬 → 20261207090000_v24_web_signup.sql → 이 파일
--       ② 20261207100000_v24_meet_safety.test.sql 실행(전부 PASS, 끝에 rollback)
--       ③ 피리님 확인 → ④ 운영 백업 확인 → 운영 적용 → 정본 가지(robom-labs/runningbom supabase/)로 옮겨 적기.
--
-- 기대는 것(이미 있는 것 — 이름·모양 그대로 씀)
--   source-v57: public.profiles · profile_private · user_consents · member_handles · blocks · reports · moderation_actions ·
--     appeals · audit_logs · feature_flags · activities · posts · comments · chat_rooms(id text, title) ·
--     chat_messages · chat_reports(3명 신고 → 자동 가림 트리거 quarantine_reported_message 이미 있음) ·
--     runningbom_private.review_queue · runningbom_private.member_can_write() · public.can_view_user(uuid) · pg_cron.
--   v24_web_signup: profile_private.birth_year · profiles.region_code · public.regions.
--   v23(아직 운영에 없음 — 있으면 쓰고 없으면 대신 길로): public.user_progress(level) · public.workouts · public.has_pass(uuid) ·
--     public.places · public.temp_ledger · public.sanctions · public.plan_limits · public.is_admin().
--     → 없으면 이 파일이 spec 03 과 같은 모양으로 만들고(create … if not exists), 레벨·기록·프리미엄은 동적으로 읽음.
--
-- 늘 켜져 있는 안전 규칙(스위치 없음, 서버가 강제 — 웹·앱 어느 쪽도 건너뛸 수 없음)
--   만 19세 이상 · 1:1 없음(개인 메시지 표·함수 없음, 3명 미만 방은 글 못 씀) · 크루방 3명 모이면 열림 · 7일 안에 3명 안 되면 닫힘 ·
--   정모 4~30명·최소 3명·출발 2시간 전 자동 취소 · 05:00~22:00 · 공공장소만 · 연락처 가림 · 제재 중 막힘 · 노쇼 2번 30일 막힘.
-- 처음엔 꺼 두는 조건(§15-5, feature_flags, 기본 false — 피리님이 나중에 켬)
--   crew.create_conditions  : 크루방 만들기 조건(가입 14일 · Lv.5 또는 기록 10번 · 37.0° · 최근 90일 제재 없음)
--   meet.create_min_temp    : 정모 열기 38.0°
--   meet.legacy_rooms_enforce: 옛 앱 방('daily'·'races'·'shoes')에도 19세·멤버·3명 규칙 적용(앱 v24 나올 때 켬, 그 전에는 가림·제재만)
--
-- 하는 일(번호는 아래 구획)
--   0. 앞 단계 확인   1. 스위치·한도표   2. 관리자   3. 기존 표 넓히기   4. 새 표   5. 도우미 함수
--   6. 연락처 가림   7. 지킴 트리거   8. 러닝 온도   9. 사용자 RPC(톡방·정모·칭찬·이의)   10. 방장 RPC
--   11. 관리자·서버 RPC   12. 정해진 시간 작업(pg_cron)   13. 잠금 규칙(RLS)·권한   14. 씨앗 자료
-- 12/6 고침(사이트 연결 시험 결과, LIVE_WIRING_NOTES §4 · MASTER_PLAN §16-2):
--   ① join_room·create_crew_room 의 규칙 3줄 동의 = "소통 이용 규칙"(COMMUNITY_RULES 2026-10-18) 동의도 서버가 남김(웹 가입자 톡 막힘 해결)
--   ② 이모티콘 12세트 192개 씨앗(모두 다른 이름) ③ 정모 장소 = 로봄 장소 목록(씨앗 20261207100500_v24_meet_places_seed.sql) +
--      "장소 추가 요청"(meet_place_requests, 관리자 승인). 네이버 장소 검색·Edge Function meet-place-resolve 없음.
-- 바꾸지 않는 것: 기존 표·열·제약·정책·함수(새 트리거·제한 정책·열만 더함). chat_messages 직접 insert 권한도 그대로(트리거가 같은 규칙 강제).
-- 오류 모양: message = 고정 코드(예: MEET_AGE_REQUIRED), hint = 화면 한 줄(명사형). 사이트·앱은 코드로 분기.
-- =====================================================================================

begin;

-- 0. 앞 단계 확인 -----------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'profile_private' and column_name = 'birth_year')
     or to_regclass('public.regions') is null then
    raise exception 'v24_web_signup(20261207090000) 을 먼저 적용하세요: profile_private.birth_year · regions 가 없어요';
  end if;
  if to_regclass('public.chat_rooms') is null or to_regclass('runningbom_private.review_queue') is null then
    raise exception 'source-v57 사슬(20261018090407_member_chat_automation)이 없어요';
  end if;
  -- v23 이 temp_ledger 를 먼저 만들었는데 이 파일의 사유(reason)를 모르면 여기서 멈춤(조용히 깨지는 것보다 나음).
  if to_regclass('public.temp_ledger') is not null and exists (
       select 1 from pg_constraint
       where conrelid = to_regclass('public.temp_ledger') and contype = 'c'
         and pg_get_constraintdef(oid) like '%reason%'
         and pg_get_constraintdef(oid) not like '%meetup_host_success%') then
    raise exception 'temp_ledger 가 이미 있는데 §15-12 사유가 없어요 — v23 migration 의 reason 목록을 이 파일과 맞추세요';
  end if;
end $$;

-- 1. 스위치·한도표 -------------------------------------------------------------------------
-- 스위치는 새 표 대신 기존 feature_flags(key, enabled, payload, 누구나 읽기)를 씀(spec 03 "스위치는 기존 feature_flags").
-- 이미 같은 키가 있으면 그대로 둠(do nothing). 켜고 끄기는 관리자(SQL 편집기 또는 admin_set_flag)만.
insert into public.feature_flags(key, enabled, payload) values
  ('crew.create_conditions', false, '{"note":"크루방 만들기 조건: 가입 14일 · Lv.5 또는 기록 10번 · 37.0° · 90일 제재 없음"}'),
  ('meet.create_min_temp', false, '{"note":"정모 열기 38.0°"}'),
  ('meet.legacy_rooms_enforce', false, '{"note":"옛 방 daily·races·shoes 에도 19세·멤버·3명 규칙"}')
on conflict (key) do nothing;

-- 무료·프리미엄 한도표(spec 03 §2-6 모양). 이미 있으면(v23) 표는 그대로, 줄만 없으면 넣음.
create table if not exists public.plan_limits (
  key text primary key, free_limit integer, pass_limit integer, label text not null
);
alter table public.plan_limits enable row level security;
drop policy if exists plan_limits_read on public.plan_limits;
create policy plan_limits_read on public.plan_limits for select to anon, authenticated using (true);
revoke all on public.plan_limits from anon, authenticated;
grant select on public.plan_limits to anon, authenticated;
-- 프리미엄(월·연·평생) 한도 §15-20(12/6 밤 피리님 최종): 무료 = 써 보면 조금 모자람, 프리미엄 = 넉넉하되 운영이 지킬 만큼.
-- 사전 체험 기간은 무료 숫자. 운영은 SQL 한 줄로 바꿈: update public.plan_limits set pass_limit = 40 where key = 'chat_rooms';
-- pass_limit(또는 free_limit)를 null 로 두면 그 줄은 무제한(limit_for 가 null 을 돌려줌).
-- 안전·도배 막기(이모티콘 연속 3개 · 1:1 없음 · 만 19세 · 정모 시각·장소·3시간~2주 · 크루방 3명 · 제재 · 메시지 속도 · 장소 요청 하루 5개)는
-- 이 표에 넣지 않고 모두에게 같게 함수 안에서 지킴.
insert into public.plan_limits(key, free_limit, pass_limit, label) values
  ('chat_rooms', 3, 30, '톡방 참여'),                   -- 크루방만 셈(공식 동네방·옛 방은 한도 밖, NOTES 질문 1)
  ('crew_rooms_owned', 1, 5, '크루방 운영'),            -- 방장(leader)인 방만 셈. 부방장은 안 셈
  ('meetups_hosting', 2, 7, '동시에 여는 정모'),        -- 모집 중·확정이고 아직 시작 전인 내가 연 정모
  ('place_requests_pending', 2, 5, '장소 추가 요청(검토 대기)'),
  ('active_plans', 1, 5, '진행 중 플랜(대회 플랜 포함)'), -- web_signup 의 plans_limit 트리거가 읽음(종류 run·gym 마다)
  ('race_alerts', 3, 30, '대회 접수 알림'),             -- 앱 v23 이 읽음(이 파일엔 표 없음)
  ('saved_workouts', 3, 100, '내가 만든 훈련'),         -- 앱 v23
  ('saved_routines', 3, 100, '내가 만든 루틴')          -- 앱 v23
on conflict (key) do nothing;
-- 첫 초안(프리미엄 톡방 10 · 운영 2)이 이미 들어간 곳(스테이징)은 그 값일 때만 새 숫자로. 관리자가 따로 바꾼 값은 그대로.
update public.plan_limits set pass_limit = 30 where key = 'chat_rooms' and pass_limit = 10;
update public.plan_limits set pass_limit = 5 where key = 'crew_rooms_owned' and pass_limit = 2;

-- 2. 관리자 ---------------------------------------------------------------------------------
-- spec 03 §2-7 과 같은 모양. 등록은 피리님 로그인 뒤 SQL 편집기에서 한 줄(insert … values ('<user id>','owner')).
create table if not exists runningbom_private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'moderator')),
  created_at timestamptz not null default now()
);
alter table runningbom_private.admin_users enable row level security;   -- 정책 없음 = API 로 아무도 못 읽음
revoke all on runningbom_private.admin_users from public, anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from runningbom_private.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. 기존 표 넓히기 ---------------------------------------------------------------------------
-- 3-1. chat_rooms: 방 종류·상태·방장·소개·규칙. 기존 3줄('daily','races','shoes')은 기본값으로 kind='legacy', status='open'.
--      방 id 제약('^[a-z-]{2,30}$')은 그대로 두고, 새 크루방 id 는 'c-' + 영문 소문자 20자로 만듦(제약 안 바꿈).
alter table public.chat_rooms
  add column if not exists room_uuid uuid not null default gen_random_uuid(),      -- review_queue(uuid) 용
  add column if not exists kind text not null default 'legacy',
  add column if not exists is_official boolean not null default false,
  add column if not exists status text not null default 'open',
  add column if not exists owner_id uuid references auth.users(id) on delete set null,   -- 방장(leader). 공식방은 null(운영자가 방장)
  add column if not exists sido text,
  add column if not exists region_code text,
  add column if not exists description text not null default '',
  add column if not exists rules text not null default '',
  add column if not exists member_count integer not null default 0,
  add column if not exists recruit_deadline timestamptz,      -- 모집 7일 끝
  add column if not exists close_at timestamptz,              -- 방장이 "방 닫기"를 누르면 7일 뒤
  add column if not exists opened_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists pinned_message_id uuid,            -- 공지 고정 1개
  add column if not exists masked boolean not null default false,
  add column if not exists mask_kinds text[] not null default '{}',
  add column if not exists created_at timestamptz not null default now();
create unique index if not exists chat_rooms_room_uuid_unique on public.chat_rooms(room_uuid);
create index if not exists chat_rooms_kind_status_idx on public.chat_rooms(kind, status);
create index if not exists chat_rooms_owner_idx on public.chat_rooms(owner_id) where owner_id is not null;

-- 3-2. chat_messages: 가림 표시(경고 한 줄용) + 이모티콘. 클라이언트 insert 권한(room_id, sender_id, body)은 그대로라
--      masked·mask_kinds·sticker_id 는 앱이 직접 못 씀(트리거·RPC 만).
alter table public.chat_messages
  add column if not exists masked boolean not null default false,
  add column if not exists mask_kinds text[] not null default '{}',
  add column if not exists sticker_id text;
create index if not exists chat_messages_room_sender_time on public.chat_messages(room_id, sender_id, created_at desc);

-- 3-3. 신고함 우선순위(회비·입금 요구 = 맨 위). 기존 줄은 0.
alter table runningbom_private.review_queue
  add column if not exists priority smallint not null default 0,
  add column if not exists source text;

-- 3-4. 만 19세 경계 해 "생일 지났나요?" 답을 남김(그 해에만 유효). API 열 권한 없음 = 본인도 못 읽음.
alter table public.profile_private
  add column if not exists meet_birthday_confirmed_year smallint
    check (meet_birthday_confirmed_year is null or meet_birthday_confirmed_year between 2020 and 2200);

-- 4. 새 표 ---------------------------------------------------------------------------------
-- 4-1. 방 멤버. 역할: leader(방장 1) · co_leader(부방장 최대 2) · member. 나가면 줄을 지움.
create table if not exists public.chat_members (
  room_id text not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'co_leader', 'member')),
  muted_until timestamptz,                         -- 말 막기 1시간·1일
  rules_agreed_at timestamptz not null default now(),   -- "규칙 3줄 · 동의하고 들어가기"
  last_active_at timestamptz not null default now(),    -- 방장 30일 안 들어옴 판단
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists chat_members_user_idx on public.chat_members(user_id);
create unique index if not exists chat_members_one_leader on public.chat_members(room_id) where role = 'leader';

-- 4-2. 내보낸 사람(다시 못 들어옴, 방장·부방장이 풀 수 있음)
create table if not exists public.chat_room_bans (
  room_id text not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('rule_violation', 'ad', 'contact_request', 'other')),
  banned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid references auth.users(id) on delete set null,
  primary key (room_id, user_id)
);

-- 4-3. 방장 행동 기록(감사 기록). 지우거나 고치지 않음. 이유(reason·note)는 방장·부방장·운영자만(멤버는 get_room_events 로 한 줄만).
create table if not exists public.chat_room_actions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.chat_rooms(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,     -- null = 서버(자동 넘김·자동 닫힘)
  target_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('create', 'kick', 'unban', 'mute', 'unmute', 'pin', 'unpin',
    'co_leader_add', 'co_leader_remove', 'transfer', 'auto_transfer', 'admin_revoke', 'edit_info',
    'close_notice', 'close_cancel', 'close', 'open', 'pause')),
  reason text,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists chat_room_actions_room_idx on public.chat_room_actions(room_id, created_at desc);

-- 4-4. 방장 권한 남용 신고
create table if not exists public.chat_room_action_reports (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.chat_room_actions(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('abuse', 'unfair_kick', 'harassment', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'OPEN' check (status in ('OPEN', 'ACTIONED', 'DISMISSED')),
  created_at timestamptz not null default now(),
  unique (action_id, reporter_id)
);

-- 4-5. 이모티콘(§15-14). 그림 파일은 정적 호스팅(asset_path), 표에는 목록만.
create table if not exists public.sticker_sets (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  title text not null check (char_length(title) between 1 and 30),
  sort_order smallint not null default 0,
  stage smallint not null default 1 check (stage in (1, 2)),       -- 1: 지금(1~4세트) · 2: 코치 세트(5~8)
  status text not null default 'HIDDEN' check (status in ('ACTIVE', 'HIDDEN')),
  created_at timestamptz not null default now()
);
create table if not exists public.stickers (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  set_id text not null references public.sticker_sets(id) on delete cascade,
  label text check (label is null or char_length(label) <= 12),   -- "화이팅" 같은 짧은 말(없으면 그림만)
  asset_path text not null check (asset_path ~ '^[a-z0-9/_.-]{3,200}$'),   -- 예: stickers/shoe/01.svg (120px 보냄·64px 미리 보기)
  sort_order smallint not null default 0,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'HIDDEN')),
  created_at timestamptz not null default now()
);
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chat_messages_sticker_id_fkey') then
    alter table public.chat_messages add constraint chat_messages_sticker_id_fkey
      foreign key (sticker_id) references public.stickers(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'chat_rooms_pinned_message_fkey') then
    alter table public.chat_rooms add constraint chat_rooms_pinned_message_fkey
      foreign key (pinned_message_id) references public.chat_messages(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'chat_rooms_meet_kind_check') then
    alter table public.chat_rooms add constraint chat_rooms_meet_kind_check check (kind in ('legacy', 'official', 'crew'));
    alter table public.chat_rooms add constraint chat_rooms_meet_status_check check (status in ('recruiting', 'open', 'paused', 'closed'));
    alter table public.chat_rooms add constraint chat_rooms_official_kind_check check (is_official = (kind = 'official'));
    alter table public.chat_rooms add constraint chat_rooms_text_len_check
      check (char_length(description) <= 300 and char_length(rules) <= 300);
  end if;
end $$;

-- 4-6. 정모 장소(MASTER_PLAN §16-2 결정): 로봄 "좋은 장소" 목록(공식 출처로 확인한 곳)에서만 고름. 네이버 장소 검색·Edge Function 없음.
--      집 주소를 적는 칸 자체가 없음(정모는 meet_place_id 만 가짐). 장소 줄은 서버만 씀:
--      (가) 사이트 data/places.json 에서 만든 씨앗 파일 20261207100500_v24_meet_places_seed.sql (source 'robom', verified_by 'site_data')
--      (나) v23 places 가 생기면 sync_meet_places_from_places() (다) 회원 "장소 추가 요청" → 관리자 승인(source 'request') (라) 관리자.
--      지도 표시는 계속 네이버 지도(좌표만 씀).
create table if not exists public.meet_place_categories (
  category text primary key check (category ~ '^[a-z_]{2,30}$'),
  label text not null,
  site_kinds text[] not null default '{}',     -- 사이트 places.json 의 kind(강변·공원 …) 중 이 종류에 들어가는 것
  allowed boolean not null default true
);
create table if not exists public.meet_places (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('robom', 'admin', 'request')),
  source_ref text not null check (char_length(source_ref) between 1 and 120),   -- places.json id · v23 places.id · 'req:<요청 id>'
  name text not null check (char_length(name) between 2 and 60),
  category text not null references public.meet_place_categories(category),
  lat double precision not null check (lat between 33 and 39),
  lon double precision not null check (lon between 124 and 132),
  sido text,
  region_code text,                                  -- regions.code('서울 마포구')
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'HIDDEN')),
  verified_by text not null check (verified_by in ('site_data', 'places_sync', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_ref)
);
create index if not exists meet_places_region_idx on public.meet_places(region_code) where status = 'ACTIVE';
create index if not exists meet_places_sido_idx on public.meet_places(sido) where status = 'ACTIVE';

-- 4-6-1. 장소 추가 요청(회원 → 관리자 승인). 승인되면 meet_places 에 'request' 줄이 생김. 이름·메모는 연락처 가림 검사를 통과해야 받음.
create table if not exists public.meet_place_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  category text not null references public.meet_place_categories(category),
  lat double precision not null check (lat between 33 and 39),
  lon double precision not null check (lon between 124 and 132),
  region_code text,
  note text not null default '' check (char_length(note) <= 300),
  source_url text check (source_url is null or (char_length(source_url) <= 500 and source_url ~ '^https://[^/@[:space:]]+([/?#][^[:space:]]*)?$')),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  decided_by uuid, decided_at timestamptz, decision_note text check (decision_note is null or char_length(decision_note) <= 200),
  meet_place_id uuid references public.meet_places(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists meet_place_requests_user_idx on public.meet_place_requests(user_id, created_at desc);
create index if not exists meet_place_requests_pending_idx on public.meet_place_requests(created_at) where status = 'PENDING';

-- 4-7. 정모. spec 09 §2-3 은 crew_events 를 넓히자고 했지만 crew_id not null 을 풀어야 해서(= 바꾸기) 새 표로 만듦.
create table if not exists public.meetups (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  room_id text references public.chat_rooms(id) on delete set null,     -- 크루방 "다음 정모" 띠
  meet_place_id uuid not null references public.meet_places(id),
  region_code text,
  title text not null check (char_length(title) between 2 and 40),
  description text not null default '' check (char_length(description) <= 500),
  starts_at timestamptz not null,
  distance_m integer check (distance_m is null or distance_m between 1000 and 50000),
  pace_label text check (pace_label is null or pace_label ~ '^[3-9]:[0-5][0-9]$'),
  beginner_welcome boolean not null default false,
  capacity smallint not null check (capacity between 4 and 30),           -- 만든 사람 포함 최대 인원
  min_members smallint not null default 3 check (min_members = 3),        -- 만든 사람 포함 최소 3명
  going_count smallint not null default 0 check (going_count between 0 and 30),
  status text not null default 'recruiting'
    check (status in ('recruiting', 'confirmed', 'cancelled', 'completed', 'hidden')),
  cancel_reason text check (cancel_reason is null or cancel_reason in ('not_enough', 'host', 'admin', 'sanction')),
  masked boolean not null default false,
  mask_kinds text[] not null default '{}',
  attendance_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists meetups_status_start_idx on public.meetups(status, starts_at);
create index if not exists meetups_region_start_idx on public.meetups(region_code, starts_at) where status in ('recruiting', 'confirmed');
create index if not exists meetups_host_idx on public.meetups(host_id);
create index if not exists meetups_room_idx on public.meetups(room_id) where room_id is not null;

create table if not exists public.meetup_members (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  is_host boolean not null default false,
  status text not null default 'going'
    check (status in ('going', 'cancelled', 'late_cancel', 'attended', 'no_show')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index if not exists meetup_members_user_idx on public.meetup_members(user_id, status);

-- 4-8. 함께 뛴 사람 칭찬(§15-12). 칭찬 항목 1~5개. counted = 온도에 쳐졌는지(같은 사람→같은 사람 30일에 1번, 하루 +0.6 한도).
create table if not exists public.meetup_praises (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  giver_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  categories text[] not null check (cardinality(categories) between 1 and 5
    and categories <@ array['on_time', 'pace', 'kind', 'guide', 'beginner_care']),
  counted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (meetup_id, giver_id, receiver_id),
  check (giver_id <> receiver_id)
);
create index if not exists meetup_praises_pair_idx on public.meetup_praises(giver_id, receiver_id, created_at desc);

-- 4-9. 러닝 온도 원장(덧붙이기만). 온도 = 36.5 에서 시작해 줄을 차례로 더하며 0~99 로 자름(runningbom_private.temp_for).
--      spec 03 §2-3 모양 + note(칭찬 항목 등, 본인 "왜 바뀌었나"에 보임). 사유는 §15-12 표 + spec 05 의 옛 사유(호환).
create table if not exists public.temp_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta numeric(3,1) not null check (delta <> 0),
  reason text not null check (reason in (
    'meetup_attend',            -- 정모 참석 완료 +0.2
    'meetup_host_success',      -- 정모 열고 잘 끝냄(3명 이상 참석) +0.3
    'praise',                   -- 칭찬 1개 +0.1
    'crew_clean_month',         -- 크루방에서 한 달 신고 없이 활동 +0.1
    'meetup_noshow',            -- 노쇼 −1.0
    'meetup_late_cancel',       -- 늦은 취소(2시간 안) −0.3
    'report_light',             -- 신고 확정 가벼움 −1.0
    'report_heavy',             -- 신고 확정 무거움 −2.0
    'report_severe',            -- 신고 확정 아주 무거움 −5.0(+ 바로 제재)
    'kicked_with_report',       -- 방장 강퇴 + 신고 확정 −0.5
    'inactivity_drift',         -- 3개월 활동 없음 → 36.5° 쪽으로 한 달 0.1
    'appeal_reversal',          -- 이의 신청 받아들임 → 되돌림
    'admin_adjust',             -- 운영자 손 보정(사유 note 필수)
    'helpful', 'cheer10', 'answer_accepted', 'clean_month', 'report_confirmed', 'sanction'   -- spec 05 옛 사유(쓰지 않음, 호환)
  )),
  ref_id text not null,
  actor_id uuid,
  day_key date not null,
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref_id)
);
alter table public.temp_ledger add column if not exists note text check (note is null or char_length(note) <= 200);
create index if not exists temp_ledger_user_idx on public.temp_ledger(user_id, id);
create index if not exists temp_ledger_user_day_idx on public.temp_ledger(user_id, day_key);

-- 4-10. 온도 이의 신청(내리는 줄 하나에 1번)
create table if not exists public.temp_appeals (
  id uuid primary key default gen_random_uuid(),
  ledger_id bigint not null unique references public.temp_ledger(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 10 and 1000),
  status text not null default 'OPEN' check (status in ('OPEN', 'ACCEPTED', 'REJECTED')),
  decided_by uuid, decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4-11. 제재(spec 03 §2-7 모양 + 더한 열). stage 0 경고 · 1 1일 · 2 3일 · 3 7일 · 4 30일 · 5 영구.
create table if not exists public.sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stage smallint not null check (stage between 0 and 5),
  reason text not null,
  report_id uuid,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,                    -- 영구 = null, 경고 = starts_at
  temp_delta numeric(3,1) not null default 0,
  created_by uuid,
  lifted_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.sanctions
  add column if not exists moderation_action_id uuid references public.moderation_actions(id) on delete set null,  -- 기존 appeals 가 이 id 를 씀
  add column if not exists report_ref text,
  add column if not exists lift_reason text;
create index if not exists sanctions_user_idx on public.sanctions(user_id, ends_at);

-- 4-12. 정모 참석 막힘(노쇼 2번 → 30일)
create table if not exists public.meet_restrictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('meetup_join')),
  reason text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  lifted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists meet_restrictions_user_idx on public.meet_restrictions(user_id, kind, ends_at);

-- 4-13. 알림 줄(푸시 보내기는 Edge Function `meet-push` 가 pushed_at 이 빈 줄을 읽어 보냄 — 이 파일 밖, NOTES).
create table if not exists public.meet_notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('meetup_confirmed', 'meetup_cancelled', 'room_opened', 'room_paused', 'room_closed',
    'room_close_notice', 'room_kicked', 'room_muted', 'room_leader_changed', 'sanction', 'meetup_join_ban',
    'appeal_result', 'place_request_result')),
  ref_id text,
  payload jsonb not null default '{}'::jsonb check (octet_length(payload::text) <= 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  pushed_at timestamptz
);
create index if not exists meet_notifications_user_idx on public.meet_notifications(user_id, created_at desc);
create index if not exists meet_notifications_push_idx on public.meet_notifications(created_at) where pushed_at is null;

-- 4-14. 가리기 전 원문(운영자만). 90일 뒤 지움(cron). 사용자·사이트 API 로는 못 읽음.
create table if not exists runningbom_private.masked_originals (
  id bigint generated always as identity primary key,
  source_table text not null check (source_table in ('chat_messages', 'chat_rooms', 'meetups')),
  source_id text not null,
  source_column text not null,
  user_id uuid references auth.users(id) on delete cascade,
  original_text text not null check (char_length(original_text) <= 2000),
  masked_text text not null,
  mask_kinds text[] not null default '{}',
  money_request boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists masked_originals_time_idx on runningbom_private.masked_originals(created_at);
alter table runningbom_private.masked_originals enable row level security;
revoke all on runningbom_private.masked_originals from public, anon, authenticated;

-- 5. 도우미 함수(전부 runningbom_private, 앱이 직접 못 부름 — 정책에 쓰는 것만 authenticated 실행 권한) ----------------
create or replace function runningbom_private.kst_today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Seoul')::date $$;

create or replace function runningbom_private.fail(p_code text, p_hint text default null) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', p_code using errcode = 'P0001', hint = coalesce(p_hint, '');
end $$;

create or replace function runningbom_private.flag_on(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select f.enabled from public.feature_flags f where f.key = p_key), false);
$$;

-- 만 19세: 출생연도 ≤ 올해−20 이면 통과. 올해−19(경계 해)는 올해 "생일 지났나요?"에 예라고 답했을 때만.
create or replace function runningbom_private.meet_age_ok_for(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select pp.birth_year <= y.yr - 20
        or (pp.birth_year = y.yr - 19 and pp.meet_birthday_confirmed_year = y.yr)
    from public.profile_private pp,
         (select extract(year from (now() at time zone 'Asia/Seoul'))::integer as yr) y
    where pp.user_id = p_user), false);
$$;
create or replace function runningbom_private.meet_age_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and runningbom_private.meet_age_ok_for(auth.uid());
$$;

-- 진행 중인 제재(stage ≥ 1, 안 풀림, 기간 안). 경고(0)는 막지 않음.
create or replace function runningbom_private.is_sanctioned(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from public.sanctions s
    where s.user_id = p_user and s.stage >= 1 and s.lifted_at is null
      and s.starts_at <= now() and (s.ends_at is null or s.ends_at > now()));
$$;
create or replace function runningbom_private.sanction_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select max(coalesce(s.ends_at, 'infinity'::timestamptz)) from public.sanctions s
  where s.user_id = p_user and s.stage >= 1 and s.lifted_at is null
    and s.starts_at <= now() and (s.ends_at is null or s.ends_at > now());
$$;
-- 최근 90일 제재(경고 포함). 이의 신청으로 풀린 것은 안 셈.
create or replace function runningbom_private.recent_sanction(p_user uuid, p_days integer default 90) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sanctions s
    where s.user_id = p_user and s.created_at > now() - make_interval(days => p_days)
      and s.lift_reason is distinct from 'appeal_accepted');
$$;
create or replace function runningbom_private.meetup_join_banned_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select max(r.ends_at) from public.meet_restrictions r
  where r.user_id = p_user and r.kind = 'meetup_join' and r.lifted_at is null and r.ends_at > now();
$$;

-- 프리미엄: v23 has_pass(uuid) 가 있으면 그것, 없으면 모두 무료로 봄.
create or replace function runningbom_private.is_premium(p_user uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v boolean := false;
begin
  if to_regprocedure('public.has_pass(uuid)') is not null then
    execute 'select public.has_pass($1)' into v using p_user;
  end if;
  return coalesce(v, false);
end $$;

-- 한도: plan_limits 의 값(무료 free_limit · 프리미엄 pass_limit). null 을 돌려주면 무제한.
-- 부르는 쪽은 늘 "v_limit is not null and v_used >= v_limit" 로 비교(null 비교 우연에 기대지 않음).
-- 표에 그 키 줄이 없으면 §15-20 기본값, 모르는 키는 무료·프리미엄 모두 0(닫힘).
create or replace function runningbom_private.limit_for(p_user uuid, p_key text) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_free integer; v_pass integer;
begin
  select free_limit, pass_limit into v_free, v_pass from public.plan_limits where key = p_key;
  if not found then
    v_free := case p_key when 'chat_rooms' then 3 when 'crew_rooms_owned' then 1 when 'meetups_hosting' then 2
                         when 'place_requests_pending' then 2 when 'active_plans' then 1 when 'race_alerts' then 3
                         when 'saved_workouts' then 3 when 'saved_routines' then 3 else 0 end;
    v_pass := case p_key when 'chat_rooms' then 30 when 'crew_rooms_owned' then 5 when 'meetups_hosting' then 7
                         when 'place_requests_pending' then 5 when 'active_plans' then 5 when 'race_alerts' then 30
                         when 'saved_workouts' then 100 when 'saved_routines' then 100 else 0 end;
  end if;
  return case when runningbom_private.is_premium(p_user) then v_pass else v_free end;
end $$;

-- 레벨: v23 user_progress 가 있으면 그 값, 없으면 1.
create or replace function runningbom_private.level_for(p_user uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v integer;
begin
  if to_regclass('public.user_progress') is not null then
    execute 'select level from public.user_progress where user_id = $1' into v using p_user;
  end if;
  return coalesce(v, 1);
end $$;

-- 기록 수(달리기): v23 workouts(손으로 적은 것·의심·거절 제외)가 있으면 그것, 없으면 기존 activities(직접 적은 SELF_LOGGED 제외).
create or replace function runningbom_private.runs_for(p_user uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v integer := 0;
begin
  if to_regclass('public.workouts') is not null then
    execute $q$select count(*) from public.workouts where user_id = $1 and deleted_at is null and counted
               and kind in ('run','trail','treadmill') and trust = 'normal'$q$ into v using p_user;
  else
    select count(*) into v from public.activities a
    where a.user_id = p_user and a.kind = 'run' and a.source <> 'SELF_LOGGED';
  end if;
  return coalesce(v, 0);
end $$;

create or replace function runningbom_private.notify(p_user uuid, p_kind text, p_ref text, p_payload jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.meet_notifications(user_id, kind, ref_id, payload) values (p_user, p_kind, p_ref, coalesce(p_payload, '{}'::jsonb));
$$;

create or replace function runningbom_private.queue_review(p_type text, p_id uuid, p_reason text, p_priority integer default 0)
returns void language sql security definer set search_path = '' as $$
  insert into runningbom_private.review_queue(target_type, target_id, reason, priority, source)
  values (p_type, p_id, p_reason, p_priority::smallint, 'meet_safety')
  on conflict (target_type, target_id) do update
    set priority = greatest(runningbom_private.review_queue.priority, excluded.priority),
        reason = case when excluded.priority > runningbom_private.review_queue.priority
                      then excluded.reason else runningbom_private.review_queue.reason end;
$$;

create or replace function runningbom_private.room_role(p_room text, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from public.chat_members m where m.room_id = p_room and m.user_id = p_user;
$$;
create or replace function runningbom_private.is_room_member(p_room text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (select 1 from public.chat_members m where m.room_id = p_room and m.user_id = auth.uid());
$$;
create or replace function runningbom_private.is_room_manager(p_room text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or coalesce(runningbom_private.room_role(p_room, auth.uid()) in ('leader', 'co_leader'), false);
$$;

-- 방 목록 보기: 옛 방(스위치 꺼짐)은 누구나 · 그 밖은 만 19세 이상 · 닫힌 방은 멤버만.
create or replace function runningbom_private.can_see_room(p_kind text, p_status text, p_room text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when p_kind = 'legacy' and not runningbom_private.flag_on('meet.legacy_rooms_enforce') then true
    when public.is_admin() then true
    when not runningbom_private.meet_age_ok() then false
    when p_status = 'closed' then runningbom_private.is_room_member(p_room)
    else true end;
$$;
-- 메시지 읽기: 옛 방(스위치 꺼짐)은 그대로 · 그 밖은 그 방 멤버만(만 19세 확인은 들어올 때).
create or replace function runningbom_private.can_read_room(p_room text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when (select r.kind from public.chat_rooms r where r.id = p_room) = 'legacy'
         and not runningbom_private.flag_on('meet.legacy_rooms_enforce') then true
    when public.is_admin() then true
    else runningbom_private.is_room_member(p_room) end;
$$;
create or replace function runningbom_private.is_meetup_participant(p_meetup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.meetup_members m
    where m.meetup_id = p_meetup and m.user_id = auth.uid() and m.status in ('going', 'attended', 'no_show'));
$$;

create or replace function runningbom_private.new_room_id() returns text
language plpgsql volatile set search_path = '' as $$
declare v text;
begin
  loop
    v := 'c-' || (select string_agg(chr(97 + floor(random() * 26)::integer), '') from generate_series(1, 20));
    exit when not exists (select 1 from public.chat_rooms where id = v);
  end loop;
  return v;
end $$;

create or replace function runningbom_private.log_room_action(p_room text, p_actor uuid, p_target uuid, p_action text,
  p_reason text default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  insert into public.chat_room_actions(room_id, actor_id, target_id, action, reason, note)
  values (p_room, p_actor, p_target, p_action, p_reason, left(p_note, 200)) returning id into v;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (p_actor, 'ROOM_' || upper(p_action), 'CHAT_ROOM', p_room,
          jsonb_build_object('target', p_target, 'reason', p_reason, 'room_action_id', v));
  return v;
end $$;

-- 멤버 수를 다시 세고 상태를 맞춤: 모집 중·멈춤 + 3명 이상 → 열림 / 열림 + 3명 미만 → 멈춤(2명 방 = 사실상 1:1 이라 글 막음).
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

create or replace function runningbom_private.recount_meetup(p_meetup uuid) returns integer
language sql security definer set search_path = '' as $$
  update public.meetups m set going_count = (select count(*) from public.meetup_members x
    where x.meetup_id = p_meetup and x.status in ('going', 'attended'))
  where m.id = p_meetup returning m.going_count;
$$;

-- 러닝 온도 = 36.5 에서 원장 줄을 id 순서로 더하며 매번 0~99 로 자름(숫자를 손으로 고치는 칸 없음, §15-12).
create or replace function runningbom_private.temp_for(p_user uuid) returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare t numeric := 36.5; d numeric;
begin
  for d in select l.delta from public.temp_ledger l where l.user_id = p_user order by l.id loop
    t := least(99.0, greatest(0.0, t + d));
  end loop;
  return round(t, 1);
end $$;

-- 방장 다음 사람: 부방장(최근에 들어온 순) → 없으면 온도 높은 멤버 → 먼저 들어온 멤버.
create or replace function runningbom_private.pick_successor(p_room text, p_except uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from public.chat_members m
  where m.room_id = p_room and m.user_id <> p_except
    and not runningbom_private.is_sanctioned(m.user_id)
  order by (m.role = 'co_leader') desc,
           case when m.role = 'co_leader' then m.last_active_at end desc nulls last,
           runningbom_private.temp_for(m.user_id) desc, m.joined_at
  limit 1;
$$;

-- 방 규칙 3줄 동의 = 앱의 "소통 이용 규칙"(COMMUNITY_RULES 2026-10-18) 동의도 서버에 남김(더하기만).
-- 웹 가입자는 앱의 claim_member_profile 을 거치지 않아 이 동의가 없고, 옛 트리거 chat_rules_guard 가 톡을 막음(LIVE_WIRING_NOTES §4).
-- 기존 record_user_consent 를 그대로 부름(같은 줄이 있으면 아무것도 안 함). 판이 바뀌면 이 함수와 chat_rules_guard 를 같이 바꿈.
create or replace function runningbom_private.record_community_rules() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  perform public.record_user_consent('COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
end $$;

-- 모임 기능 공통 문지기: 로그인·쓰기 가능·프로필·만 19세·제재.
create or replace function runningbom_private.require_meet_ready() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_until timestamptz;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not runningbom_private.member_can_write() then raise exception 'ACCOUNT_NOT_WRITABLE' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where user_id = v_uid)
     or not exists (select 1 from public.member_handles where user_id = v_uid) then
    perform runningbom_private.fail('PROFILE_REQUIRED', '가입 마무리 필요');
  end if;
  if not runningbom_private.meet_age_ok_for(v_uid) then
    perform runningbom_private.fail('MEET_AGE_REQUIRED', '만 19세부터');
  end if;
  if runningbom_private.is_sanctioned(v_uid) then
    v_until := runningbom_private.sanction_until(v_uid);
    perform runningbom_private.fail('SANCTIONED', case when v_until = 'infinity' then '이용 제한 · 영구'
      else '이용 제한 · ' || to_char(v_until at time zone 'Asia/Seoul', 'MM.DD HH24:MI') || '까지' end);
  end if;
  return v_uid;
end $$;

-- 6. 연락처 가림 ----------------------------------------------------------------------------
-- 가리는 것: 휴대폰·일반 전화, 이메일, 계좌(10~16자리), 오픈채팅·텔레그램·카톡 등 아이디·외부 링크, "○동 ○호"·"번지".
-- 가린 자리 = "(가림)". 회비·입금 같은 말은 가리지 않고 신고함 맨 위로(o_money).
-- 한계(NOTES): "공일공", "골뱅이", 띄어 쓴 계좌번호(은행 이름 없이)는 못 잡음 → 보낸 뒤 자동 판별기(2단계)·신고로.
create or replace function runningbom_private.mask_contacts(p_text text)
returns table (o_text text, o_kinds text[], o_money boolean)
language plpgsql immutable set search_path = '' as $$
declare
  t text := p_text;
  ks text[] := '{}';
  prev text;
  m text[];
  mk constant text := '(가림)';
  pat text;
begin
  if t is null or t = '' then
    o_text := t; o_kinds := '{}'; o_money := false; return next; return;
  end if;
  -- ① 이메일(링크보다 먼저: 도메인 가림이 이메일을 반만 가리지 않게)
  prev := t;
  t := regexp_replace(t, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', mk, 'g');
  if t <> prev then ks := ks || 'email'::text; end if;
  -- ② 링크·오픈채팅 주소·단축 주소·도메인
  prev := t;
  t := regexp_replace(t, '(https?://|www\.)\S+', mk, 'gi');
  t := regexp_replace(t, '(open|pf|qr)\.kakao\.com(/\S*)?', mk, 'gi');
  t := regexp_replace(t, '(t\.me|telegram\.(me|dog)|line\.me|wa\.me|instagram\.com|bit\.ly|han\.gl|me2\.do|naver\.me|vo\.la|url\.kr|tinyurl\.com)(/\S*)?', mk, 'gi');
  t := regexp_replace(t, '([A-Za-z0-9-]+\.)+(com|net|org|co\.kr|kr|me|io|ly|gl|link|page|site|app|shop)(/\S*)?', mk, 'gi');
  if t <> prev then ks := ks || 'link'::text; end if;
  -- ③ 메신저 아이디(아이디·id·:·@ 표시가 붙은 것) · "오픈채팅" · 텔레그램식 @아이디
  prev := t;
  t := regexp_replace(t, '(카카오톡|카톡|카카오|kakaotalk|kakao|katalk|텔레그램|텔레|telegram|라인|line|인스타그램|인스타|insta|instagram|위챗|wechat|디엠|dm)\s*(아이디|id|[:：@])\s*[:：@]?\s*[A-Za-z0-9][A-Za-z0-9_.-]{2,}', mk, 'gi');
  t := regexp_replace(t, '(카톡|카카오톡)\s*아이디', mk, 'gi');
  t := regexp_replace(t, '오픈\s*(채팅방|채팅|카톡|톡|챗)', mk, 'gi');
  t := regexp_replace(t, '@[A-Za-z][A-Za-z0-9_]{4,31}', mk, 'g');
  if t <> prev then ks := ks || 'messenger'::text; end if;
  -- ④ 전화(휴대폰 01X, 지역 0X, 안심 050X, +82)
  prev := t;
  t := regexp_replace(t, '(\+?82[ .-]?0?|0)1[016789][ .)-]{0,2}[0-9]{3,4}[ .-]{0,2}[0-9]{4}', mk, 'g');
  t := regexp_replace(t, '0[2-6][0-9]{0,2}[ .)-]{0,2}[0-9]{3,4}[ .-]{0,2}[0-9]{4}', mk, 'g');
  if t <> prev then ks := ks || 'phone'::text; end if;
  -- ⑤ 계좌: 은행 이름 + 숫자(띄어 써도), 붙임표 묶음, 긴 숫자. 숫자만 세어 10~16자리일 때만(날짜·시간은 그대로).
  prev := t;
  foreach pat in array array[
    '((?:국민|신한|우리|하나|농협|기업|카카오뱅크|카뱅|토스뱅크|토스|케이뱅크|새마을|우체국|수협|씨티|신협|산업|부산|대구|경남|광주|전북|제주)(?:은행|뱅크)?\s*[:：]?\s*[0-9][0-9 .-]{7,24}[0-9])',
    '([0-9]{2,6}(?:-[0-9]{2,8}){1,4})',
    '([0-9]{10,16})'] loop
    for m in select regexp_matches(t, pat, 'g') loop
      if char_length(regexp_replace(m[1], '[^0-9]', '', 'g')) between 10 and 16 then
        t := replace(t, m[1], mk);
      end if;
    end loop;
  end loop;
  if t <> prev then ks := ks || 'account'::text; end if;
  -- ⑥ 집 주소 모양
  prev := t;
  t := regexp_replace(t, '[0-9]{1,4}\s*동\s*[0-9]{1,4}\s*호', mk, 'g');
  t := regexp_replace(t, '[0-9]{1,5}(-[0-9]{1,5})?\s*번지', mk, 'g');
  if t <> prev then ks := ks || 'address'::text; end if;

  o_text := t;
  o_kinds := ks;
  o_money := p_text ~* '(회비|입금|송금|선입금|참가비|계좌|이체|입장료|보증금|후원금|돈\s*(보내|부쳐))';
  return next;
end $$;
revoke all on function runningbom_private.mask_contacts(text) from public, anon;
grant execute on function runningbom_private.mask_contacts(text) to authenticated;   -- 사이트·앱의 "보내기 전 미리 보기"용(원문 저장 없음)

create or replace function runningbom_private.mask_and_log(p_table text, p_id text, p_column text, p_user uuid, p_text text)
returns table (o_text text, o_kinds text[], o_money boolean)
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from runningbom_private.mask_contacts(p_text);
  if r.o_text is distinct from p_text then
    insert into runningbom_private.masked_originals(source_table, source_id, source_column, user_id, original_text, masked_text, mask_kinds, money_request)
    values (p_table, p_id, p_column, p_user, left(p_text, 2000), r.o_text, r.o_kinds, r.o_money);
  end if;
  o_text := r.o_text; o_kinds := r.o_kinds; o_money := r.o_money;
  return next;
end $$;

-- 톡 메시지: 넣을 때·고칠 때 가림. 회비·입금 → 신고함 우선순위 10.
create or replace function runningbom_private.meet_mask_chat_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from runningbom_private.mask_and_log('chat_messages', new.id::text, 'body', new.sender_id, new.body);
  if r.o_text is distinct from new.body then
    new.body := r.o_text;
    new.masked := true;
    new.mask_kinds := array(select distinct x from unnest(coalesce(new.mask_kinds, '{}'::text[]) || r.o_kinds) x);
  end if;
  if r.o_money then
    perform runningbom_private.queue_review('CHAT', new.id, '회비·입금 요구 의심', 10);
  end if;
  return new;
end $$;

-- 방 이름·소개·규칙
create or replace function runningbom_private.meet_mask_chat_room() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record; c text; v_kinds text[] := '{}'; v_money boolean := false; v_user uuid := coalesce(auth.uid(), new.owner_id);
begin
  foreach c in array array['title', 'description', 'rules'] loop
    if c = 'title' then
      select * into r from runningbom_private.mask_and_log('chat_rooms', new.id, c, v_user, new.title);
      if r.o_text is distinct from new.title then new.title := r.o_text; end if;
    elsif c = 'description' then
      select * into r from runningbom_private.mask_and_log('chat_rooms', new.id, c, v_user, new.description);
      if r.o_text is distinct from new.description then new.description := r.o_text; end if;
    else
      select * into r from runningbom_private.mask_and_log('chat_rooms', new.id, c, v_user, new.rules);
      if r.o_text is distinct from new.rules then new.rules := r.o_text; end if;
    end if;
    v_kinds := v_kinds || coalesce(r.o_kinds, '{}'::text[]);
    v_money := v_money or coalesce(r.o_money, false);
  end loop;
  if cardinality(v_kinds) > 0 then
    new.masked := true;
    new.mask_kinds := array(select distinct x from unnest(coalesce(new.mask_kinds, '{}'::text[]) || v_kinds) x);
  end if;
  if v_money then perform runningbom_private.queue_review('CHAT_ROOM', new.room_uuid, '방 소개 회비·입금 요구 의심', 10); end if;
  return new;
end $$;

-- 정모 제목·설명
create or replace function runningbom_private.meet_mask_meetup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r1 record; r2 record; v_kinds text[];
begin
  select * into r1 from runningbom_private.mask_and_log('meetups', new.id::text, 'title', new.host_id, new.title);
  select * into r2 from runningbom_private.mask_and_log('meetups', new.id::text, 'description', new.host_id, new.description);
  new.title := r1.o_text;
  new.description := r2.o_text;
  v_kinds := r1.o_kinds || r2.o_kinds;
  if cardinality(v_kinds) > 0 then
    new.masked := true;
    new.mask_kinds := array(select distinct x from unnest(coalesce(new.mask_kinds, '{}'::text[]) || v_kinds) x);
  end if;
  if r1.o_money or r2.o_money then perform runningbom_private.queue_review('MEETUP', new.id, '정모 글 회비·입금 요구 의심', 10); end if;
  return new;
end $$;

drop trigger if exists meet_safety_mask on public.chat_messages;
create trigger meet_safety_mask before insert on public.chat_messages
  for each row execute function runningbom_private.meet_mask_chat_message();
drop trigger if exists meet_safety_mask_upd on public.chat_messages;
create trigger meet_safety_mask_upd before update of body on public.chat_messages
  for each row when (old.body is distinct from new.body) execute function runningbom_private.meet_mask_chat_message();
drop trigger if exists meet_safety_mask on public.chat_rooms;
create trigger meet_safety_mask before insert or update of title, description, rules on public.chat_rooms
  for each row execute function runningbom_private.meet_mask_chat_room();
drop trigger if exists meetups_mask on public.meetups;
create trigger meetups_mask before insert or update of title, description on public.meetups
  for each row execute function runningbom_private.meet_mask_meetup();

-- 7. 지킴 트리거 ----------------------------------------------------------------------------------
-- 7-1. 톡 보내기(직접 insert 든 send_chat 이든 똑같이). 기존 트리거 chat_message_guard(도배·본인 확인)·chat_rules_guard(규칙 동의)
--      뒤에 돈다(이름 순서: chat_* < meet_safety_guard < meet_safety_mask).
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
drop trigger if exists meet_safety_guard on public.chat_messages;
create trigger meet_safety_guard before insert on public.chat_messages
  for each row execute function runningbom_private.meet_guard_chat_message();

-- 보낸 뒤 "마지막 활동" 갱신(방장 30일 판단).
create or replace function runningbom_private.meet_touch_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.chat_members set last_active_at = now() where room_id = new.room_id and user_id = new.sender_id;
  return null;
end $$;
drop trigger if exists meet_safety_touch on public.chat_messages;
create trigger meet_safety_touch after insert on public.chat_messages
  for each row execute function runningbom_private.meet_touch_member();

-- 7-2. 제재 중 글·댓글도 막음(spec 09 §4 "글·댓글·톡·후기 쓰기").
create or replace function runningbom_private.meet_sanction_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if runningbom_private.is_sanctioned(auth.uid()) then
    perform runningbom_private.fail('SANCTIONED', '이용 제한 중 · 쓰기 막힘');
  end if;
  return new;
end $$;
drop trigger if exists meet_safety_sanction_guard on public.posts;
create trigger meet_safety_sanction_guard before insert on public.posts
  for each row execute function runningbom_private.meet_sanction_guard();
drop trigger if exists meet_safety_sanction_guard on public.comments;
create trigger meet_safety_sanction_guard before insert on public.comments
  for each row execute function runningbom_private.meet_sanction_guard();

-- 7-3. 정모 줄 검사(RPC 를 거치지 않는 쓰기도): 모이는 시각 05:00~22:00(한국 시간), 장소는 쓰는 공공장소만.
create or replace function runningbom_private.meet_validate_meetup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_local time;
begin
  if tg_op = 'INSERT' or new.starts_at is distinct from old.starts_at then
    v_local := (new.starts_at at time zone 'Asia/Seoul')::time;
    if v_local < time '05:00' or v_local > time '22:00' then
      perform runningbom_private.fail('MEETUP_TIME_WINDOW', '모이는 시각 05:00~22:00');
    end if;
  end if;
  if tg_op = 'INSERT' or new.meet_place_id is distinct from old.meet_place_id then
    if not exists (select 1 from public.meet_places p join public.meet_place_categories c on c.category = p.category
                   where p.id = new.meet_place_id and p.status = 'ACTIVE' and c.allowed) then
      perform runningbom_private.fail('MEETUP_PLACE_NOT_PUBLIC', '공공장소만');
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists meetups_validate on public.meetups;
create trigger meetups_validate before insert or update on public.meetups
  for each row execute function runningbom_private.meet_validate_meetup();

-- 7-4. 출생연도 잠금: 한 번 정하면 본인이 못 바꿈(complete_signup 을 다시 불러 나이를 올리는 길 막기). 고객센터·관리자만.
create or replace function runningbom_private.lock_birth_year() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.birth_year is not null and new.birth_year is distinct from old.birth_year
     and auth.uid() is not null and not public.is_admin() then
    perform runningbom_private.fail('BIRTH_YEAR_LOCKED', '출생연도 변경 · 고객센터');
  end if;
  return new;
end $$;
drop trigger if exists meet_safety_birth_year_lock on public.profile_private;
create trigger meet_safety_birth_year_lock before update of birth_year on public.profile_private
  for each row execute function runningbom_private.lock_birth_year();

-- 7-5. 온도 원장은 덧붙이기만: 고치기 막음, 지우기는 탈퇴(auth.users 삭제 연쇄)일 때만.
create or replace function runningbom_private.temp_ledger_append_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then raise exception 'TEMP_LEDGER_APPEND_ONLY' using errcode = 'P0001'; end if;
  if exists (select 1 from auth.users where id = old.user_id) then
    raise exception 'TEMP_LEDGER_APPEND_ONLY' using errcode = 'P0001';
  end if;
  return old;
end $$;
drop trigger if exists temp_ledger_append_only on public.temp_ledger;
create trigger temp_ledger_append_only before update or delete on public.temp_ledger
  for each row execute function runningbom_private.temp_ledger_append_only();

-- 8. 러닝 온도(§15-12) ---------------------------------------------------------------------------
-- 지금 온도 계산(temp_for)은 5 구획 pick_successor 앞에 있음.
-- 온도 더하기(서버만). 오르는 것: 제재 중이면 0 · 하루 합계 +0.6 까지(남은 만큼만). 내리는 것은 그대로.
-- 표류(inactivity_drift)·되돌림·운영 보정은 하루 한도 밖. 같은 (사람, 사유, ref) 는 한 번만. 돌려주는 값 = 실제로 적힌 변화.
create or replace function runningbom_private.temp_add(p_user uuid, p_delta numeric, p_reason text, p_ref text,
  p_actor uuid default null, p_note text default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare v_today date := runningbom_private.kst_today(); v_gain numeric; v_delta numeric := round(p_delta, 1); v_id bigint;
begin
  if v_delta = 0 or p_user is null then return 0; end if;
  perform pg_advisory_xact_lock(hashtextextended('temp:' || p_user::text, 7));
  if v_delta > 0 then
    if runningbom_private.is_sanctioned(p_user) then return 0; end if;
    if p_reason not in ('inactivity_drift', 'appeal_reversal', 'admin_adjust') then
      select coalesce(sum(l.delta), 0) into v_gain from public.temp_ledger l
      where l.user_id = p_user and l.day_key = v_today and l.delta > 0
        and l.reason not in ('inactivity_drift', 'appeal_reversal', 'admin_adjust');
      v_delta := least(v_delta, 0.6 - v_gain);
      if v_delta <= 0 then return 0; end if;
    end if;
  end if;
  insert into public.temp_ledger(user_id, delta, reason, ref_id, actor_id, day_key, note)
  values (p_user, v_delta, p_reason, p_ref, p_actor, v_today, left(p_note, 200))
  on conflict (user_id, reason, ref_id) do nothing
  returning id into v_id;
  return case when v_id is null then 0 else v_delta end;
end $$;

-- 9. 사용자 RPC ---------------------------------------------------------------------------------
-- 9-1. 만 19세 경계 해 "생일 지났나요?" / 출생연도가 비어 있는 옛 계정의 한 번 입력
create or replace function public.confirm_meet_birthday(p_birthday_passed boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_year integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer; v_birth integer;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select birth_year into v_birth from public.profile_private where user_id = v_uid;
  if v_birth is null then perform runningbom_private.fail('BIRTH_YEAR_REQUIRED', '출생연도 먼저'); end if;
  if v_birth = v_year - 19 and p_birthday_passed is true then
    update public.profile_private set meet_birthday_confirmed_year = v_year, updated_at = now() where user_id = v_uid;
  end if;
  return jsonb_build_object('meet_age_ok', runningbom_private.meet_age_ok_for(v_uid));
end $$;

create or replace function public.set_birth_year_once(p_birth_year integer, p_birthday_passed boolean default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_year integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_birth_year is null or p_birth_year < 1900 or p_birth_year > v_year then raise exception 'invalid birth year' using errcode = '22023'; end if;
  if exists (select 1 from public.profile_private where user_id = v_uid and birth_year is not null) then
    perform runningbom_private.fail('BIRTH_YEAR_LOCKED', '출생연도 변경 · 고객센터');
  end if;
  -- 만 14세 미만은 가입 자체가 안 되는 규칙(§2-7)과 같게
  if p_birth_year > v_year - 14 or (p_birth_year = v_year - 14 and p_birthday_passed is not true) then
    perform runningbom_private.fail('UNDER_14', '만 14세부터');
  end if;
  insert into public.profile_private(user_id, birth_year, meet_birthday_confirmed_year)
  values (v_uid, p_birth_year::smallint, case when p_birth_year = v_year - 19 and p_birthday_passed then v_year end)
  on conflict (user_id) do update set birth_year = excluded.birth_year,
    meet_birthday_confirmed_year = excluded.meet_birthday_confirmed_year, updated_at = now();
  return jsonb_build_object('meet_age_ok', runningbom_private.meet_age_ok_for(v_uid));
end $$;

-- 9-2. 화면 상태 한 번에(모임 탭 잠김·"38°부터 열려요"·한도 막대)
create or replace function public.get_meet_eligibility() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_year integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer;
  v_birth integer; v_confirmed integer; v_temp numeric; v_level integer; v_runs integer; v_days integer;
  v_owned integer; v_joined integer; v_room_block text[] := '{}'; v_meet_block text[] := '{}';
  v_age boolean; v_sanc boolean; v_ban timestamptz;
  v_hosting integer; v_place_pending integer;
  v_lim_owned integer; v_lim_joined integer; v_lim_hosting integer; v_lim_place integer;   -- null = 무제한
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select birth_year, meet_birthday_confirmed_year into v_birth, v_confirmed from public.profile_private where user_id = v_uid;
  v_age := runningbom_private.meet_age_ok_for(v_uid);
  v_sanc := runningbom_private.is_sanctioned(v_uid);
  v_ban := runningbom_private.meetup_join_banned_until(v_uid);
  v_temp := runningbom_private.temp_for(v_uid);
  v_level := runningbom_private.level_for(v_uid);
  v_runs := runningbom_private.runs_for(v_uid);
  select floor(extract(epoch from now() - u.created_at) / 86400)::integer into v_days from auth.users u where u.id = v_uid;
  select count(*) into v_owned from public.chat_rooms where owner_id = v_uid and kind = 'crew' and status <> 'closed';
  select count(*) into v_joined from public.chat_members m join public.chat_rooms r on r.id = m.room_id
  where m.user_id = v_uid and r.kind = 'crew' and r.status <> 'closed';
  select count(*) into v_hosting from public.meetups where host_id = v_uid and status in ('recruiting', 'confirmed') and starts_at > now();
  select count(*) into v_place_pending from public.meet_place_requests where user_id = v_uid and status = 'PENDING';
  v_lim_owned := runningbom_private.limit_for(v_uid, 'crew_rooms_owned');
  v_lim_joined := runningbom_private.limit_for(v_uid, 'chat_rooms');
  v_lim_hosting := runningbom_private.limit_for(v_uid, 'meetups_hosting');
  v_lim_place := runningbom_private.limit_for(v_uid, 'place_requests_pending');
  if not v_age then v_room_block := v_room_block || 'MEET_AGE_REQUIRED'::text; v_meet_block := v_meet_block || 'MEET_AGE_REQUIRED'::text; end if;
  if v_sanc then v_room_block := v_room_block || 'SANCTIONED'::text; v_meet_block := v_meet_block || 'SANCTIONED'::text; end if;
  if v_ban is not null then v_meet_block := v_meet_block || 'MEETUP_JOIN_BANNED'::text; end if;
  if runningbom_private.flag_on('crew.create_conditions') then
    if coalesce(v_days, 0) < 14 then v_room_block := v_room_block || 'ACCOUNT_TOO_NEW'::text; end if;
    if v_level < 5 and v_runs < 10 then v_room_block := v_room_block || 'LEVEL_OR_RUNS'::text; end if;
    if v_temp < 37.0 then v_room_block := v_room_block || 'TEMP_TOO_LOW'::text; end if;
    if runningbom_private.recent_sanction(v_uid, 90) then v_room_block := v_room_block || 'RECENT_SANCTION'::text; end if;
  end if;
  if v_lim_owned is not null and v_owned >= v_lim_owned then v_room_block := v_room_block || 'LIMIT_CREW_ROOMS_OWNED'::text; end if;
  if v_lim_joined is not null and v_joined >= v_lim_joined then v_room_block := v_room_block || 'LIMIT_CHAT_ROOMS'::text; end if;
  if v_lim_hosting is not null and v_hosting >= v_lim_hosting then v_meet_block := v_meet_block || 'MEETUP_HOST_LIMIT'::text; end if;
  if runningbom_private.flag_on('meet.create_min_temp') and v_temp < 38.0 then v_meet_block := v_meet_block || 'TEMP_TOO_LOW'::text; end if;
  return jsonb_build_object(
    'meet_age_ok', v_age,
    'birth_year_set', v_birth is not null,
    'needs_birthday_check', v_birth = v_year - 19 and v_confirmed is distinct from v_year,
    'sanctioned', v_sanc,
    'sanction_until', runningbom_private.sanction_until(v_uid),
    'meetup_join_banned_until', v_ban,
    'temp', v_temp, 'level', v_level, 'runs', v_runs, 'account_days', v_days,
    'is_premium', runningbom_private.is_premium(v_uid),
    'crew_conditions_on', runningbom_private.flag_on('crew.create_conditions'),
    'meet_min_temp_on', runningbom_private.flag_on('meet.create_min_temp'),
    'limits', jsonb_build_object(
      -- limit 은 무료 3·1·2·2 / 프리미엄 30·5·7·5(§15-20, plan_limits). JSON null 이면 무제한(운영이 표에서 비웠을 때).
      'crew_rooms_owned', jsonb_build_object('used', v_owned, 'limit', v_lim_owned),
      'chat_rooms', jsonb_build_object('used', v_joined, 'limit', v_lim_joined),
      'meetups_hosting', jsonb_build_object('used', v_hosting, 'limit', v_lim_hosting),
      'place_requests_pending', jsonb_build_object('used', v_place_pending, 'limit', v_lim_place)),
    'can_create_room', cardinality(v_room_block) = 0, 'room_blockers', to_jsonb(v_room_block),
    'can_open_meetup', cardinality(v_meet_block) = 0, 'meetup_blockers', to_jsonb(v_meet_block));
end $$;

-- 9-3. 다른 러너 온도(모임·톡방·러너 프로필에서만 보여 줌). 만 19세 이상만 부를 수 있고, 차단 관계는 빠짐.
create or replace function public.get_running_temps(p_users uuid[]) returns table (user_id uuid, temp numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not runningbom_private.meet_age_ok() then perform runningbom_private.fail('MEET_AGE_REQUIRED', '만 19세부터'); end if;
  if cardinality(p_users) > 100 then raise exception 'too many users' using errcode = '22023'; end if;
  return query select u, runningbom_private.temp_for(u) from unnest(p_users) u where public.can_view_user(u);
end $$;

-- 내 온도가 왜 바뀌었나(원장, 누가 했는지는 안 보임)
create or replace function public.get_my_temp_history(p_limit integer default 50, p_before bigint default null)
returns table (id bigint, delta numeric, reason text, label text, note text, day_key date, created_at timestamptz, appealable boolean)
language sql stable security definer set search_path = '' as $$
  select l.id, l.delta, l.reason,
    case l.reason
      when 'meetup_attend' then '정모 참석' when 'meetup_host_success' then '정모 잘 끝냄'
      when 'praise' then '칭찬' when 'crew_clean_month' then '크루방 한 달 매너'
      when 'meetup_noshow' then '정모 노쇼' when 'meetup_late_cancel' then '늦은 취소'
      when 'report_light' then '신고 확정 · 가벼움' when 'report_heavy' then '신고 확정 · 무거움'
      when 'report_severe' then '신고 확정 · 아주 무거움' when 'kicked_with_report' then '강퇴 · 신고 확정'
      when 'inactivity_drift' then '쉬는 동안 36.5° 쪽으로' when 'appeal_reversal' then '이의 신청 반영'
      else '운영 보정' end,
    l.note, l.day_key, l.created_at,
    l.delta < 0 and l.reason not in ('inactivity_drift', 'admin_adjust')
      and not exists (select 1 from public.temp_appeals a where a.ledger_id = l.id)
  from public.temp_ledger l
  where l.user_id = auth.uid() and (p_before is null or l.id < p_before)
  order by l.id desc limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

-- 9-4. 크루방 만들기 / 들어가기 / 나가기 / 열기 · 읽음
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

create or replace function public.leave_room(p_room_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_role text; v_next uuid; r public.chat_rooms%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into r from public.chat_rooms where id = p_room_id for update;
  v_role := runningbom_private.room_role(p_room_id, v_uid);
  if v_role is null then return jsonb_build_object('left', false); end if;
  if v_role = 'leader' then
    v_next := runningbom_private.pick_successor(p_room_id, v_uid);
    delete from public.chat_members where room_id = p_room_id and user_id = v_uid;
    if v_next is null then
      update public.chat_rooms set status = 'closed', closed_at = now(), owner_id = null where id = p_room_id;
      perform runningbom_private.log_room_action(p_room_id, v_uid, null, 'close', 'leader_left');
      return jsonb_build_object('left', true, 'status', 'closed');
    end if;
    update public.chat_members set role = 'leader' where room_id = p_room_id and user_id = v_next;
    update public.chat_rooms set owner_id = v_next where id = p_room_id;
    perform runningbom_private.log_room_action(p_room_id, v_uid, v_next, 'transfer', 'leader_left');
    perform runningbom_private.notify(v_next, 'room_leader_changed', p_room_id, jsonb_build_object('title', r.title));
  else
    delete from public.chat_members where room_id = p_room_id and user_id = v_uid;
  end if;
  return jsonb_build_object('left', true, 'status', runningbom_private.recount_room(p_room_id));
end $$;

create or replace function public.touch_room(p_room_id text) returns void
language sql security definer set search_path = '' as $$
  update public.chat_members set last_active_at = now(), last_read_at = now()
  where room_id = p_room_id and user_id = auth.uid();
$$;

-- 9-5. 보내기(글·이모티콘). 같은 검사가 트리거에도 있어 직접 insert 해도 못 건너뜀. 돌려주는 masked → 화면 한 줄 경고.
create or replace function public.send_chat(p_room_id text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_row public.chat_messages%rowtype;
begin
  v_uid := runningbom_private.require_meet_ready();
  insert into public.chat_messages(room_id, sender_id, body) values (p_room_id, v_uid, p_body) returning * into v_row;
  return jsonb_build_object('id', v_row.id, 'body', v_row.body, 'masked', v_row.masked, 'mask_kinds', to_jsonb(v_row.mask_kinds),
    'warning', case when v_row.masked then '연락처는 톡방 안에서만' end);
end $$;

create or replace function public.send_sticker(p_room_id text, p_sticker_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_label text; v_id uuid;
begin
  v_uid := runningbom_private.require_meet_ready();
  select coalesce(s.label, ss.title) into v_label from public.stickers s join public.sticker_sets ss on ss.id = s.set_id where s.id = p_sticker_id;
  if v_label is null then perform runningbom_private.fail('STICKER_NOT_AVAILABLE'); end if;
  insert into public.chat_messages(room_id, sender_id, body, sticker_id)
  values (p_room_id, v_uid, '[이모티콘] ' || v_label, p_sticker_id) returning id into v_id;
  return jsonb_build_object('id', v_id, 'sticker_id', p_sticker_id);
end $$;

-- 9-6. 정모 열기 / 참석 / 취소 / 방장 취소 / 출석 확인 / 칭찬
create or replace function public.create_meetup(p_meet_place_id uuid, p_starts_at timestamptz, p_capacity integer,
  p_title text, p_description text default '', p_distance_m integer default null, p_pace_label text default null,
  p_beginner_welcome boolean default false, p_room_id text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_id uuid; v_region text; v_open integer; v_ban timestamptz; v_limit integer;
begin
  v_uid := runningbom_private.require_meet_ready();
  v_ban := runningbom_private.meetup_join_banned_until(v_uid);
  if v_ban is not null then
    perform runningbom_private.fail('MEETUP_JOIN_BANNED', '정모 막힘 · ' || to_char(v_ban at time zone 'Asia/Seoul', 'MM.DD') || '까지');
  end if;
  if runningbom_private.flag_on('meet.create_min_temp') and runningbom_private.temp_for(v_uid) < 38.0 then
    perform runningbom_private.fail('TEMP_TOO_LOW', '38°부터 · 지금 ' || runningbom_private.temp_for(v_uid)::text || '°');
  end if;
  if p_capacity is null or p_capacity not between 4 and 30 then perform runningbom_private.fail('MEETUP_CAPACITY', '최대 인원 4~30명'); end if;
  if p_starts_at < now() + interval '3 hours' then perform runningbom_private.fail('MEETUP_TOO_SOON', '출발 3시간 전까지 열기'); end if;
  if p_starts_at > now() + interval '14 days' then perform runningbom_private.fail('MEETUP_TOO_FAR', '2주 안 날짜만'); end if;
  if p_room_id is not null then
    if coalesce(runningbom_private.room_role(p_room_id, v_uid), '') not in ('leader', 'co_leader')
       or not exists (select 1 from public.chat_rooms where id = p_room_id and status = 'open') then
      perform runningbom_private.fail('ROOM_MANAGER_REQUIRED', '방장·부방장만 방 정모');
    end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('meetup-create:' || v_uid::text, 10));
  select count(*) into v_open from public.meetups where host_id = v_uid and status in ('recruiting', 'confirmed') and starts_at > now();
  v_limit := runningbom_private.limit_for(v_uid, 'meetups_hosting');   -- 무료 2 · 프리미엄 7 · null = 무제한
  if v_limit is not null and v_open >= v_limit then
    perform runningbom_private.fail('MEETUP_HOST_LIMIT', '여는 정모 ' || v_limit::text || '개까지');
  end if;
  select region_code into v_region from public.meet_places where id = p_meet_place_id;
  insert into public.meetups(host_id, room_id, meet_place_id, region_code, title, description, starts_at, distance_m,
                             pace_label, beginner_welcome, capacity, going_count)
  values (v_uid, p_room_id, p_meet_place_id, v_region, trim(p_title), coalesce(p_description, ''), p_starts_at,
          p_distance_m, p_pace_label, coalesce(p_beginner_welcome, false), p_capacity::smallint, 1)
  returning id into v_id;
  insert into public.meetup_members(meetup_id, user_id, is_host, status) values (v_id, v_uid, true, 'going');
  insert into public.audit_logs(actor_id, action, target_type, target_id) values (v_uid, 'MEETUP_CREATED', 'MEETUP', v_id::text);
  return (select jsonb_build_object('meetup_id', m.id, 'status', m.status, 'masked', m.masked, 'mask_kinds', to_jsonb(m.mask_kinds))
          from public.meetups m where m.id = v_id);
end $$;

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

-- 참석 취소: 출발 2시간 전까지는 그냥 취소 · 그 뒤는 "늦은 취소" −0.3(§15-12)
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

create or replace function public.cancel_meetup(p_meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.meetups%rowtype; u record;
begin
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found or (m.host_id is distinct from v_uid and not public.is_admin()) then perform runningbom_private.fail('NOT_HOST'); end if;
  if m.status not in ('recruiting', 'confirmed') then return jsonb_build_object('cancelled', false); end if;
  update public.meetups set status = 'cancelled', cancel_reason = case when public.is_admin() and m.host_id <> v_uid then 'admin' else 'host' end
  where id = p_meetup_id;
  for u in select user_id from public.meetup_members where meetup_id = p_meetup_id and status = 'going' and not is_host loop
    perform runningbom_private.notify(u.user_id, 'meetup_cancelled', p_meetup_id::text, jsonb_build_object('title', m.title, 'reason', 'host'));
  end loop;
  return jsonb_build_object('cancelled', true);
end $$;

-- 출석 확인: 연 사람이 출발 뒤 30시간 안에 한 번. 남은 "going" 멤버를 모두 참석/노쇼로 나눠야 함.
-- 3명 이상(연 사람 포함) 참석일 때만 +0.2 · 연 사람 +0.3. 노쇼 −1.0, 180일 안 노쇼 2번이면 30일 정모 막힘.
create or replace function public.confirm_meetup_attendance(p_meetup_id uuid, p_attended uuid[], p_no_show uuid[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.meetups%rowtype; v_att uuid[]; v_ns uuid[]; v_n integer; u uuid;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into m from public.meetups where id = p_meetup_id for update;
  if not found or m.host_id <> v_uid then perform runningbom_private.fail('NOT_HOST'); end if;
  if m.status not in ('recruiting', 'confirmed') or m.attendance_checked_at is not null then perform runningbom_private.fail('MEETUP_NOT_ACTIVE'); end if;
  if now() < m.starts_at then perform runningbom_private.fail('ATTENDANCE_TOO_EARLY', '출발 뒤 출석 확인'); end if;
  if now() > m.starts_at + interval '30 hours' then perform runningbom_private.fail('ATTENDANCE_TOO_LATE', '출석 확인 기간 끝'); end if;
  v_att := array(select distinct x from unnest(coalesce(p_attended, '{}'::uuid[])) x where x <> v_uid);
  v_ns := array(select distinct x from unnest(coalesce(p_no_show, '{}'::uuid[])) x where x <> v_uid);
  if v_att && v_ns then raise exception 'ATTENDANCE_OVERLAP' using errcode = '22023'; end if;
  if exists (select 1 from public.meetup_members x where x.meetup_id = p_meetup_id and x.status = 'going' and not x.is_host
             and not (x.user_id = any(v_att) or x.user_id = any(v_ns))) then
    perform runningbom_private.fail('ATTENDANCE_INCOMPLETE', '모든 참석자 체크 필요');
  end if;
  if exists (select 1 from unnest(v_att || v_ns) x where not exists (select 1 from public.meetup_members y
             where y.meetup_id = p_meetup_id and y.user_id = x and y.status = 'going')) then
    raise exception 'ATTENDANCE_NOT_MEMBER' using errcode = '22023';
  end if;
  update public.meetup_members set status = 'attended', updated_at = now()
  where meetup_id = p_meetup_id and (is_host or user_id = any(v_att));
  update public.meetup_members set status = 'no_show', updated_at = now()
  where meetup_id = p_meetup_id and user_id = any(v_ns);
  v_n := 1 + cardinality(v_att);
  update public.meetups set status = 'completed', attendance_checked_at = now() where id = p_meetup_id;
  perform runningbom_private.recount_meetup(p_meetup_id);
  if v_n >= 3 then
    perform runningbom_private.temp_add(v_uid, 0.3, 'meetup_host_success', p_meetup_id::text, null, m.title);
    foreach u in array v_att loop
      perform runningbom_private.temp_add(u, 0.2, 'meetup_attend', p_meetup_id::text, v_uid, m.title);
    end loop;
  end if;
  foreach u in array v_ns loop
    perform runningbom_private.temp_add(u, -1.0, 'meetup_noshow', p_meetup_id::text, v_uid, m.title);
    perform runningbom_private.apply_noshow_ban(u);
  end loop;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_uid, 'MEETUP_ATTENDANCE', 'MEETUP', p_meetup_id::text, jsonb_build_object('attended', v_n, 'no_show', cardinality(v_ns)));
  return jsonb_build_object('attended', v_n, 'no_show', cardinality(v_ns), 'temp_counted', v_n >= 3);
end $$;

-- 노쇼 2번(최근 180일, 지난 막힘 뒤로) → 30일 정모 참석·열기 막힘 + 앞으로 갈 정모 참석 취소.
create or replace function runningbom_private.apply_noshow_ban(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_last timestamptz; v_n integer; x record;
begin
  select max(created_at) into v_last from public.meet_restrictions where user_id = p_user and kind = 'meetup_join';
  select count(*) into v_n from public.temp_ledger
  where user_id = p_user and reason = 'meetup_noshow' and created_at > now() - interval '180 days'
    and created_at > coalesce(v_last, '-infinity'::timestamptz);
  if v_n < 2 then return false; end if;
  insert into public.meet_restrictions(user_id, kind, reason, ends_at) values (p_user, 'meetup_join', 'noshow_2', now() + interval '30 days');
  perform runningbom_private.notify(p_user, 'meetup_join_ban', null, jsonb_build_object('days', 30));
  for x in select mm.meetup_id from public.meetup_members mm join public.meetups mt on mt.id = mm.meetup_id
           where mm.user_id = p_user and mm.status = 'going' and not mm.is_host and mt.starts_at > now() loop
    update public.meetup_members set status = 'cancelled', updated_at = now() where meetup_id = x.meetup_id and user_id = p_user;
    perform runningbom_private.recount_meetup(x.meetup_id);
  end loop;
  return true;
end $$;

-- 칭찬: 둘 다 출석, 출석 확인 뒤 72시간 안, 정모마다 한 사람에게 1번. 같은 사람→같은 사람은 30일에 1번만 온도에 셈.
create or replace function public.praise_runner(p_meetup_id uuid, p_receiver uuid, p_categories text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype; v_counted boolean := false; v_applied numeric := 0;
begin
  v_uid := runningbom_private.require_meet_ready();
  select * into m from public.meetups where id = p_meetup_id;
  if not found or m.status <> 'completed' or m.attendance_checked_at < now() - interval '72 hours' then
    perform runningbom_private.fail('PRAISE_CLOSED', '칭찬 기간 끝');
  end if;
  if p_receiver = v_uid
     or not exists (select 1 from public.meetup_members where meetup_id = p_meetup_id and user_id = v_uid and status = 'attended')
     or not exists (select 1 from public.meetup_members where meetup_id = p_meetup_id and user_id = p_receiver and status = 'attended') then
    perform runningbom_private.fail('PRAISE_NOT_ALLOWED', '함께 뛴 사람만');
  end if;
  if exists (select 1 from public.blocks b where (b.blocker_id = v_uid and b.blocked_id = p_receiver)
                                             or (b.blocker_id = p_receiver and b.blocked_id = v_uid)) then
    perform runningbom_private.fail('PRAISE_NOT_ALLOWED', '함께 뛴 사람만');
  end if;
  begin
    insert into public.meetup_praises(meetup_id, giver_id, receiver_id, categories)
    values (p_meetup_id, v_uid, p_receiver, array(select distinct c from unnest(p_categories) c));
  exception when unique_violation then perform runningbom_private.fail('ALREADY_PRAISED', '이미 칭찬');
            when check_violation then raise exception 'invalid categories' using errcode = '22023';
  end;
  perform pg_advisory_xact_lock(hashtextextended('praise:' || v_uid::text || ':' || p_receiver::text, 11));
  if not exists (select 1 from public.meetup_praises p where p.giver_id = v_uid and p.receiver_id = p_receiver and p.counted
                 and p.created_at > now() - interval '30 days') then
    v_applied := runningbom_private.temp_add(p_receiver, 0.1, 'praise', p_meetup_id::text || ':' || v_uid::text, v_uid,
                                             array_to_string(p_categories, ','));
    v_counted := v_applied > 0;
    if v_counted then
      update public.meetup_praises set counted = true where meetup_id = p_meetup_id and giver_id = v_uid and receiver_id = p_receiver;
    end if;
  end if;
  return jsonb_build_object('saved', true, 'temp_counted', v_counted);
end $$;

-- 9-7. 이의 신청: 제재 1번(기존 appeals 표, 제재마다) · 온도 내림 1번(줄마다)
create or replace function public.appeal_sanction(p_sanction_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); s public.sanctions%rowtype; v_id uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into s from public.sanctions where id = p_sanction_id and user_id = v_uid;
  if not found or s.lifted_at is not null or s.moderation_action_id is null then perform runningbom_private.fail('SANCTION_NOT_FOUND'); end if;
  if char_length(trim(coalesce(p_body, ''))) not between 10 and 2000 then raise exception 'invalid body' using errcode = '22023'; end if;
  begin
    insert into public.appeals(user_id, moderation_action_id, body) values (v_uid, s.moderation_action_id, trim(p_body)) returning id into v_id;
  exception when unique_violation then perform runningbom_private.fail('APPEAL_ALREADY_USED', '이의 신청 1번');
  end;
  return v_id;
end $$;

create or replace function public.appeal_temp_change(p_ledger_id bigint, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); l public.temp_ledger%rowtype; v_id uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into l from public.temp_ledger where id = p_ledger_id and user_id = v_uid;
  if not found or l.delta >= 0 or l.reason in ('inactivity_drift', 'admin_adjust') then perform runningbom_private.fail('NOT_APPEALABLE'); end if;
  if char_length(trim(coalesce(p_body, ''))) not between 10 and 1000 then raise exception 'invalid body' using errcode = '22023'; end if;
  begin
    insert into public.temp_appeals(ledger_id, user_id, body) values (p_ledger_id, v_uid, trim(p_body)) returning id into v_id;
  exception when unique_violation then perform runningbom_private.fail('APPEAL_ALREADY_USED', '이의 신청 1번');
  end;
  return v_id;
end $$;

create or replace function public.mark_meet_notifications_read(p_ids bigint[]) returns integer
language sql security definer set search_path = '' as $$
  with u as (update public.meet_notifications set read_at = now()
             where user_id = auth.uid() and id = any(p_ids) and read_at is null returning 1)
  select count(*)::integer from u;
$$;

-- 10. 방장 RPC(§15-13) — 방장(leader) · 부방장(co_leader) · 공식방은 운영자. 모든 행동은 chat_room_actions + audit_logs.
create or replace function runningbom_private.require_room_manager(p_room text, p_leader_only boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if public.is_admin() then return 'admin'; end if;
  if runningbom_private.is_sanctioned(auth.uid()) then perform runningbom_private.fail('SANCTIONED', '이용 제한 중'); end if;
  v_role := runningbom_private.room_role(p_room, auth.uid());
  if v_role = 'leader' or (v_role = 'co_leader' and not p_leader_only) then return v_role; end if;
  perform runningbom_private.fail(case when p_leader_only then 'ROOM_LEADER_REQUIRED' else 'ROOM_MANAGER_REQUIRED' end, '방장 권한 필요');
  return null;
end $$;

create or replace function public.set_room_co_leader(p_room_id text, p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  perform 1 from public.chat_rooms where id = p_room_id for update;
  v_role := runningbom_private.room_role(p_room_id, p_user);
  if v_role is null or v_role = 'leader' then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  if p_on then
    if v_role <> 'co_leader' and (select count(*) from public.chat_members where room_id = p_room_id and role = 'co_leader') >= 2 then
      perform runningbom_private.fail('CO_LEADER_LIMIT', '부방장 2명까지');
    end if;
    update public.chat_members set role = 'co_leader' where room_id = p_room_id and user_id = p_user;
  else
    update public.chat_members set role = 'member' where room_id = p_room_id and user_id = p_user;
  end if;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, case when p_on then 'co_leader_add' else 'co_leader_remove' end);
end $$;

create or replace function public.pin_room_notice(p_room_id text, p_message_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_room_manager(p_room_id, false);
  if p_message_id is not null and not exists (select 1 from public.chat_messages
      where id = p_message_id and room_id = p_room_id and status = 'ACTIVE') then
    perform runningbom_private.fail('MESSAGE_NOT_FOUND');
  end if;
  update public.chat_rooms set pinned_message_id = p_message_id where id = p_room_id;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), null, case when p_message_id is null then 'unpin' else 'pin' end);
end $$;

-- 내보내기: 사유 필수(규칙 위반·광고·연락처 요구·기타). 부방장은 방장·부방장을 못 내보냄. 다시 못 들어오게 목록에.
create or replace function public.kick_room_member(p_room_id text, p_user uuid, p_reason text, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_me text; v_target text; v_action uuid; v_title text;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, false);
  if p_reason is null or p_reason not in ('rule_violation', 'ad', 'contact_request', 'other') then
    perform runningbom_private.fail('KICK_REASON_REQUIRED', '내보내는 사유 선택');
  end if;
  v_target := runningbom_private.room_role(p_room_id, p_user);
  if v_target is null or p_user = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  if v_target = 'leader' or (v_target = 'co_leader' and v_me = 'co_leader') then perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '방장만'); end if;
  delete from public.chat_members where room_id = p_room_id and user_id = p_user;
  insert into public.chat_room_bans(room_id, user_id, reason, banned_by) values (p_room_id, p_user, p_reason, auth.uid())
  on conflict (room_id, user_id) do update set reason = excluded.reason, banned_by = excluded.banned_by,
    created_at = now(), lifted_at = null, lifted_by = null;
  v_action := runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'kick', p_reason, p_note);
  select title into v_title from public.chat_rooms where id = p_room_id;
  perform runningbom_private.notify(p_user, 'room_kicked', p_room_id, jsonb_build_object('title', v_title));
  perform runningbom_private.recount_room(p_room_id);
  return v_action;
end $$;

create or replace function public.lift_room_ban(p_room_id text, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_room_manager(p_room_id, false);
  update public.chat_room_bans set lifted_at = now(), lifted_by = auth.uid()
  where room_id = p_room_id and user_id = p_user and lifted_at is null;
  if found then perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'unban'); end if;
end $$;

create or replace function public.mute_room_member(p_room_id text, p_user uuid, p_duration text, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me text; v_target text; v_until timestamptz;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, false);
  if p_duration not in ('1h', '1d', 'off') then raise exception 'invalid duration' using errcode = '22023'; end if;
  v_target := runningbom_private.room_role(p_room_id, p_user);
  if v_target is null or p_user = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  if v_target = 'leader' or (v_target = 'co_leader' and v_me = 'co_leader') then perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '방장만'); end if;
  v_until := case p_duration when '1h' then now() + interval '1 hour' when '1d' then now() + interval '1 day' end;
  update public.chat_members set muted_until = v_until where room_id = p_room_id and user_id = p_user;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, case when v_until is null then 'unmute' else 'mute' end, p_reason, p_duration);
  if v_until is not null then
    perform runningbom_private.notify(p_user, 'room_muted', p_room_id, jsonb_build_object('until', v_until));
  end if;
end $$;

create or replace function public.update_room_info(p_room_id text, p_title text, p_description text, p_rules text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_room_manager(p_room_id, false);
  if char_length(trim(coalesce(p_title, ''))) not between 2 and 30 or char_length(coalesce(p_description, '')) > 300
     or char_length(coalesce(p_rules, '')) > 300 then raise exception 'invalid text' using errcode = '22023'; end if;
  update public.chat_rooms set title = trim(p_title), description = coalesce(p_description, ''), rules = coalesce(p_rules, '')
  where id = p_room_id and status <> 'closed';
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), null, 'edit_info');
  return (select jsonb_build_object('masked', r.masked, 'mask_kinds', to_jsonb(r.mask_kinds)) from public.chat_rooms r where r.id = p_room_id);
end $$;

-- 방 닫기: 7일 예고 뒤 닫힘(정해진 시간 작업). 예고 중 취소 가능.
create or replace function public.schedule_room_close(p_room_id text, p_cancel boolean default false) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_at timestamptz; u record; v_title text;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  if p_cancel then
    update public.chat_rooms set close_at = null where id = p_room_id and status <> 'closed';
    perform runningbom_private.log_room_action(p_room_id, auth.uid(), null, 'close_cancel');
    return null;
  end if;
  v_at := now() + interval '7 days';
  update public.chat_rooms set close_at = v_at where id = p_room_id and status <> 'closed' returning title into v_title;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), null, 'close_notice');
  for u in select user_id from public.chat_members where room_id = p_room_id loop
    perform runningbom_private.notify(u.user_id, 'room_close_notice', p_room_id, jsonb_build_object('title', v_title, 'close_at', v_at));
  end loop;
  return v_at;
end $$;

create or replace function public.transfer_room_leader(p_room_id text, p_new_leader uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old uuid;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  if runningbom_private.room_role(p_room_id, p_new_leader) is null or p_new_leader = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  if not runningbom_private.meet_age_ok_for(p_new_leader) or runningbom_private.is_sanctioned(p_new_leader) then
    perform runningbom_private.fail('NEW_LEADER_NOT_ALLOWED');
  end if;
  select owner_id into v_old from public.chat_rooms where id = p_room_id for update;
  update public.chat_members set role = 'member' where room_id = p_room_id and role = 'leader';
  update public.chat_members set role = 'leader' where room_id = p_room_id and user_id = p_new_leader;
  update public.chat_rooms set owner_id = p_new_leader where id = p_room_id;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_new_leader, 'transfer');
  perform runningbom_private.notify(p_new_leader, 'room_leader_changed', p_room_id, '{}'::jsonb);
end $$;

-- 멤버에게 보이는 한 줄: "○○님이 내보냈어요" — 사유는 방장·부방장·운영자에게만.
create or replace function public.get_room_events(p_room_id text, p_limit integer default 30)
returns table (id uuid, action text, actor_nickname text, target_nickname text, reason text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_mgr boolean;
begin
  if not runningbom_private.is_room_member(p_room_id) and not public.is_admin() then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  v_mgr := runningbom_private.is_room_manager(p_room_id);
  return query
    select a.id, a.action, pa.nickname, pt.nickname, case when v_mgr then a.reason end, a.created_at
    from public.chat_room_actions a
    left join public.profiles pa on pa.user_id = a.actor_id
    left join public.profiles pt on pt.user_id = a.target_id
    where a.room_id = p_room_id and a.action in ('kick', 'mute', 'pin', 'transfer', 'auto_transfer', 'admin_revoke',
      'close_notice', 'close_cancel', 'close', 'open', 'pause', 'co_leader_add', 'co_leader_remove', 'edit_info')
    order by a.created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 100);
end $$;

-- 방장 권한 남용 신고(그 방 멤버 또는 당한 사람). 신고함 우선순위 5.
create or replace function public.report_room_action(p_action_id uuid, p_reason text, p_details text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); a public.chat_room_actions%rowtype; v_id uuid;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into a from public.chat_room_actions where id = p_action_id;
  if not found or a.actor_id is null or a.actor_id = v_uid
     or not (a.target_id = v_uid or exists (select 1 from public.chat_members where room_id = a.room_id and user_id = v_uid)) then
    perform runningbom_private.fail('REPORT_NOT_ALLOWED');
  end if;
  begin
    insert into public.chat_room_action_reports(action_id, reporter_id, reason, details)
    values (p_action_id, v_uid, p_reason, left(coalesce(p_details, ''), 500)) returning id into v_id;
  exception when unique_violation then perform runningbom_private.fail('REPORT_ALREADY_OPEN');
            when check_violation then raise exception 'invalid reason' using errcode = '22023';
  end;
  perform runningbom_private.queue_review('ROOM_ACTION', p_action_id, '방장 권한 남용 신고', 5);
  return v_id;
end $$;

-- 11. 관리자·서버 RPC(전부 is_admin() 확인 + audit_logs) ----------------------------------------------
create or replace function runningbom_private.require_admin() returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_REQUIRED' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create or replace function public.admin_create_official_room(p_id text, p_title text, p_sido text, p_region_code text default null,
  p_description text default '') returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  if p_id !~ '^o-[a-z-]{2,28}$' then raise exception 'official room id must be o-…' using errcode = '22023'; end if;
  insert into public.chat_rooms(id, title, kind, is_official, status, sido, region_code, description)
  values (p_id, p_title, 'official', true, 'paused', p_sido, p_region_code, coalesce(p_description, ''))
  on conflict (id) do nothing;
  perform runningbom_private.log_room_action(p_id, auth.uid(), null, 'create');
  return p_id;
end $$;

-- 방장 권한 회수(남용 신고 처리): 지정한 사람 또는 다음 사람에게.
create or replace function public.admin_revoke_room_leader(p_room_id text, p_reason text, p_new_leader uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old uuid; v_new uuid;
begin
  perform runningbom_private.require_admin();
  select owner_id into v_old from public.chat_rooms where id = p_room_id for update;
  v_new := coalesce(p_new_leader, runningbom_private.pick_successor(p_room_id, coalesce(v_old, '00000000-0000-0000-0000-000000000000'::uuid)));
  update public.chat_members set role = 'member' where room_id = p_room_id and role = 'leader';
  if v_new is not null then
    update public.chat_members set role = 'leader' where room_id = p_room_id and user_id = v_new;
    perform runningbom_private.notify(v_new, 'room_leader_changed', p_room_id, '{}'::jsonb);
  end if;
  update public.chat_rooms set owner_id = v_new where id = p_room_id;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), v_old, 'admin_revoke', p_reason);
  return v_new;
end $$;

-- 다음 제재 단계 = 최근 180일 가장 높은 단계 + 1 (이의 신청으로 풀린 것은 안 셈), 최대 5.
create or replace function runningbom_private.next_sanction_stage(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select least(5, coalesce((select max(s.stage) from public.sanctions s where s.user_id = p_user
    and s.created_at > now() - interval '180 days' and s.lift_reason is distinct from 'appeal_accepted'), -1) + 1);
$$;

-- 제재 주기: 다음 단계 = 최근 180일 가장 높은 단계 + 1(경고 → 1일 → 3일 → 7일 → 30일 → 영구). p_stage 로 바꿀 수 있음.
-- 제재(1단계 이상)를 받으면: 앞으로의 정모 참석 취소 · 연 정모 취소 + 참석자 알림. 기존 appeals 를 쓰려고 moderation_actions 줄도 만듦.
create or replace function public.admin_issue_sanction(p_user uuid, p_reason text, p_report_ref text default null, p_stage integer default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_stage integer; v_end timestamptz; v_ma uuid; v_id uuid; x record; u record;
begin
  v_admin := runningbom_private.require_admin();
  if char_length(trim(coalesce(p_reason, ''))) < 2 then raise exception 'reason required' using errcode = '22023'; end if;
  v_stage := coalesce(p_stage, runningbom_private.next_sanction_stage(p_user));
  if v_stage not between 0 and 5 then raise exception 'invalid stage' using errcode = '22023'; end if;
  v_end := case v_stage when 0 then now() when 1 then now() + interval '1 day' when 2 then now() + interval '3 days'
    when 3 then now() + interval '7 days' when 4 then now() + interval '30 days' else null end;
  insert into public.moderation_actions(actor_id, target_type, target_id, action, reason, expires_at)
  values (v_admin, 'USER', p_user, 'SANCTION_STAGE_' || v_stage, p_reason, v_end) returning id into v_ma;
  insert into public.sanctions(user_id, stage, reason, starts_at, ends_at, created_by, moderation_action_id, report_ref)
  values (p_user, v_stage, p_reason, now(), v_end, v_admin, v_ma, p_report_ref) returning id into v_id;
  if v_stage >= 1 then
    for x in select mm.meetup_id from public.meetup_members mm join public.meetups mt on mt.id = mm.meetup_id
             where mm.user_id = p_user and mm.status = 'going' and not mm.is_host and mt.starts_at > now() loop
      update public.meetup_members set status = 'cancelled', updated_at = now() where meetup_id = x.meetup_id and user_id = p_user;
      perform runningbom_private.recount_meetup(x.meetup_id);
    end loop;
    for x in select id, title from public.meetups where host_id = p_user and status in ('recruiting', 'confirmed') and starts_at > now() loop
      update public.meetups set status = 'cancelled', cancel_reason = 'sanction' where id = x.id;
      for u in select user_id from public.meetup_members where meetup_id = x.id and status = 'going' and not is_host loop
        perform runningbom_private.notify(u.user_id, 'meetup_cancelled', x.id::text, jsonb_build_object('title', x.title, 'reason', 'host'));
      end loop;
    end loop;
  end if;
  perform runningbom_private.notify(p_user, 'sanction', v_id::text, jsonb_build_object('stage', v_stage, 'ends_at', v_end));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'SANCTION_ISSUED', 'USER', p_user::text, jsonb_build_object('sanction_id', v_id, 'stage', v_stage, 'report_ref', p_report_ref));
  return v_id;
end $$;

create or replace function public.admin_lift_sanction(p_sanction_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid;
begin
  v_admin := runningbom_private.require_admin();
  update public.sanctions set lifted_at = now(), lift_reason = coalesce(p_reason, 'admin') where id = p_sanction_id and lifted_at is null;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'SANCTION_LIFTED', 'SANCTION', p_sanction_id::text, jsonb_build_object('reason', p_reason));
end $$;

-- 제재 이의 신청 결정: 받아들이면 제재 풂(appeal_accepted) + 같은 신고로 내린 온도 되돌림.
create or replace function public.admin_decide_appeal(p_appeal_id uuid, p_accept boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; a public.appeals%rowtype; s public.sanctions%rowtype; l record;
begin
  v_admin := runningbom_private.require_admin();
  select * into a from public.appeals where id = p_appeal_id and status in ('OPEN', 'REVIEWING') for update;
  if not found then perform runningbom_private.fail('APPEAL_NOT_FOUND'); end if;
  update public.appeals set status = case when p_accept then 'ACCEPTED' else 'REJECTED' end where id = p_appeal_id;
  select * into s from public.sanctions where moderation_action_id = a.moderation_action_id;
  if p_accept and s.id is not null then
    update public.sanctions set lifted_at = now(), lift_reason = 'appeal_accepted' where id = s.id;
    for l in select id, delta from public.temp_ledger where user_id = s.user_id and ref_id = s.report_ref
             and reason in ('report_light', 'report_heavy', 'report_severe', 'kicked_with_report') loop
      perform runningbom_private.temp_add(s.user_id, -l.delta, 'appeal_reversal', 'ledger:' || l.id, v_admin, '이의 신청 받아들임');
    end loop;
  end if;
  perform runningbom_private.notify(a.user_id, 'appeal_result', p_appeal_id::text, jsonb_build_object('accepted', p_accept));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'APPEAL_DECIDED', 'APPEAL', p_appeal_id::text, jsonb_build_object('accepted', p_accept, 'note', p_note));
end $$;

-- 신고 확정(§15-12): 가벼움 −1.0 · 무거움 −2.0 · 아주 무거움 −5.0 + 바로 제재. 강퇴와 함께면 −0.5 더(p_kick_action_id).
-- p_report_ref: 'chat:<message id>' · 'report:<reports.id>' · 'room_action:<id>' 처럼 출처가 보이게.
create or replace function public.admin_confirm_report(p_user uuid, p_report_ref text, p_severity text, p_reason text,
  p_issue_sanction boolean default false, p_stage integer default null, p_kick_action_id uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_delta numeric; v_sanction uuid;
begin
  v_admin := runningbom_private.require_admin();
  if p_severity not in ('light', 'heavy', 'severe') then raise exception 'invalid severity' using errcode = '22023'; end if;
  if char_length(coalesce(p_report_ref, '')) < 3 then raise exception 'report ref required' using errcode = '22023'; end if;
  v_delta := case p_severity when 'light' then -1.0 when 'heavy' then -2.0 else -5.0 end;
  perform runningbom_private.temp_add(p_user, v_delta, 'report_' || p_severity, p_report_ref, v_admin, p_reason);
  if p_kick_action_id is not null and exists (select 1 from public.chat_room_actions where id = p_kick_action_id and action = 'kick' and target_id = p_user) then
    perform runningbom_private.temp_add(p_user, -0.5, 'kicked_with_report', p_report_ref, v_admin, '강퇴 · 신고 확정');
  end if;
  if p_issue_sanction or p_severity = 'severe' then
    -- 아주 무거움은 "바로 제재": 정하지 않으면 최소 3단계(7일). 사기·불법 촬영은 p_stage => 5.
    v_sanction := public.admin_issue_sanction(p_user, p_reason, p_report_ref,
      coalesce(p_stage, case when p_severity = 'severe' then greatest(3, runningbom_private.next_sanction_stage(p_user)) end));
  end if;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'REPORT_CONFIRMED', 'USER', p_user::text, jsonb_build_object('ref', p_report_ref, 'severity', p_severity, 'sanction_id', v_sanction));
  return jsonb_build_object('temp_delta', v_delta, 'sanction_id', v_sanction);
end $$;

create or replace function public.admin_decide_temp_appeal(p_appeal_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; a public.temp_appeals%rowtype; l public.temp_ledger%rowtype;
begin
  v_admin := runningbom_private.require_admin();
  select * into a from public.temp_appeals where id = p_appeal_id and status = 'OPEN' for update;
  if not found then perform runningbom_private.fail('APPEAL_NOT_FOUND'); end if;
  update public.temp_appeals set status = case when p_accept then 'ACCEPTED' else 'REJECTED' end, decided_by = v_admin, decided_at = now()
  where id = p_appeal_id;
  if p_accept then
    select * into l from public.temp_ledger where id = a.ledger_id;
    perform runningbom_private.temp_add(l.user_id, -l.delta, 'appeal_reversal', 'ledger:' || l.id, v_admin, '이의 신청 받아들임');
  end if;
  perform runningbom_private.notify(a.user_id, 'appeal_result', p_appeal_id::text, jsonb_build_object('accepted', p_accept, 'kind', 'temp'));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'TEMP_APPEAL_DECIDED', 'TEMP_APPEAL', p_appeal_id::text, jsonb_build_object('accepted', p_accept));
end $$;

create or replace function public.admin_adjust_temp(p_user uuid, p_delta numeric, p_note text) returns numeric
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid;
begin
  v_admin := runningbom_private.require_admin();
  if char_length(trim(coalesce(p_note, ''))) < 2 then raise exception 'note required' using errcode = '22023'; end if;
  return runningbom_private.temp_add(p_user, p_delta, 'admin_adjust', 'adj:' || gen_random_uuid()::text, v_admin, p_note);
end $$;

-- 가리기 전 원문 보기(운영자만, 읽을 때마다 audit_logs 에 남김)
create or replace function public.admin_masked_originals(p_limit integer default 50, p_before bigint default null)
returns setof runningbom_private.masked_originals
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid;
begin
  v_admin := runningbom_private.require_admin();
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'MASKED_ORIGINALS_READ', 'MODERATION', null, jsonb_build_object('limit', p_limit, 'before', p_before));
  return query select * from runningbom_private.masked_originals o where p_before is null or o.id < p_before
    order by o.id desc limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

create or replace function public.admin_review_queue(p_limit integer default 50)
returns table (target_type text, target_id uuid, reason text, priority smallint, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  return query select q.target_type, q.target_id, q.reason, q.priority, q.created_at from runningbom_private.review_queue q
    order by q.priority desc, q.created_at limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

create or replace function public.admin_set_flag(p_key text, p_enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid;
begin
  v_admin := runningbom_private.require_admin();
  if p_key not in ('crew.create_conditions', 'meet.create_min_temp', 'meet.legacy_rooms_enforce') then
    raise exception 'unknown meet flag' using errcode = '22023';
  end if;
  update public.feature_flags set enabled = p_enabled, updated_at = now() where key = p_key;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'FLAG_SET', 'FEATURE_FLAG', p_key, jsonb_build_object('enabled', p_enabled));
end $$;

create or replace function public.admin_upsert_meet_place(p_source_ref text, p_name text, p_category text, p_lat double precision,
  p_lon double precision, p_region_code text default null, p_status text default 'ACTIVE') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform runningbom_private.require_admin();
  insert into public.meet_places(source, source_ref, name, category, lat, lon, sido, region_code, status, verified_by)
  values ('admin', p_source_ref, p_name, p_category, p_lat, p_lon, (select sido from public.regions where code = p_region_code), p_region_code, p_status, 'admin')
  on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category, lat = excluded.lat,
    lon = excluded.lon, region_code = excluded.region_code, status = excluded.status, updated_at = now()
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.admin_upsert_sticker(p_id text, p_set_id text, p_asset_path text, p_label text default null,
  p_sort integer default 0, p_status text default 'ACTIVE') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  insert into public.stickers(id, set_id, asset_path, label, sort_order, status)
  values (p_id, p_set_id, p_asset_path, p_label, p_sort::smallint, p_status)
  on conflict (id) do update set set_id = excluded.set_id, asset_path = excluded.asset_path, label = excluded.label,
    sort_order = excluded.sort_order, status = excluded.status;
end $$;

-- 장소 추가 요청(회원). 만 19세·제재 확인, 열린 요청 3개·하루 5개까지, 이름·메모에 연락처·링크가 있으면 받지 않음.
create or replace function public.request_meet_place(p_name text, p_category text, p_lat double precision, p_lon double precision,
  p_region_code text default null, p_note text default '', p_source_url text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_id uuid; r1 record; r2 record; v_limit integer;
begin
  v_uid := runningbom_private.require_meet_ready();
  if not exists (select 1 from public.meet_place_categories where category = p_category and allowed) then
    perform runningbom_private.fail('PLACE_CATEGORY_NOT_ALLOWED', '공공장소 종류만');
  end if;
  if p_region_code is not null and not exists (select 1 from public.regions where code = p_region_code) then
    raise exception 'invalid region' using errcode = '22023';
  end if;
  select * into r1 from runningbom_private.mask_contacts(trim(coalesce(p_name, '')));
  select * into r2 from runningbom_private.mask_contacts(coalesce(p_note, ''));
  if cardinality(r1.o_kinds) > 0 or cardinality(r2.o_kinds) > 0 then
    perform runningbom_private.fail('PLACE_REQUEST_CONTACT', '연락처·링크·주소 없이');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('place-req:' || v_uid::text, 12));
  -- 검토 대기 개수: 무료 2 · 프리미엄 5(null = 무제한). 하루 5개는 도배 막기라 모두에게 같음.
  v_limit := runningbom_private.limit_for(v_uid, 'place_requests_pending');
  if (v_limit is not null and (select count(*) from public.meet_place_requests where user_id = v_uid and status = 'PENDING') >= v_limit)
     or (select count(*) from public.meet_place_requests where user_id = v_uid and created_at > now() - interval '1 day') >= 5 then
    perform runningbom_private.fail('PLACE_REQUEST_LIMIT', '장소 요청 한도');
  end if;
  insert into public.meet_place_requests(user_id, name, category, lat, lon, region_code, note, source_url)
  values (v_uid, trim(p_name), p_category, p_lat, p_lon, p_region_code, coalesce(p_note, ''), p_source_url)
  returning id into v_id;
  return v_id;
end $$;

-- 관리자 결정: 승인하면 정모 장소가 생김(이름·종류는 관리자가 고쳐서 넣을 수 있음).
create or replace function public.admin_decide_place_request(p_request_id uuid, p_approve boolean, p_note text default null,
  p_name text default null, p_category text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; q public.meet_place_requests%rowtype; v_place uuid;
begin
  v_admin := runningbom_private.require_admin();
  select * into q from public.meet_place_requests where id = p_request_id and status = 'PENDING' for update;
  if not found then perform runningbom_private.fail('PLACE_REQUEST_NOT_FOUND'); end if;
  if p_approve then
    insert into public.meet_places(source, source_ref, name, category, lat, lon, sido, region_code, verified_by)
    values ('request', 'req:' || q.id, coalesce(nullif(trim(p_name), ''), q.name), coalesce(p_category, q.category), q.lat, q.lon,
            (select sido from public.regions where code = q.region_code), q.region_code, 'admin')
    on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category, status = 'ACTIVE', updated_at = now()
    returning id into v_place;
  end if;
  update public.meet_place_requests set status = case when p_approve then 'APPROVED' else 'REJECTED' end,
    decided_by = v_admin, decided_at = now(), decision_note = left(p_note, 200), meet_place_id = v_place
  where id = p_request_id;
  perform runningbom_private.notify(q.user_id, 'place_request_result', p_request_id::text,
    jsonb_build_object('approved', p_approve, 'name', q.name, 'meet_place_id', v_place));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'PLACE_REQUEST_DECIDED', 'MEET_PLACE_REQUEST', p_request_id::text, jsonb_build_object('approved', p_approve, 'meet_place_id', v_place));
  return v_place;
end $$;

-- v23 places(트랙·강변·공원·둘레길·호수, ACTIVE)를 정모 장소로 옮김. places 가 없으면 0.
create or replace function public.sync_meet_places_from_places() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer := 0;
begin
  if auth.uid() is not null then perform runningbom_private.require_admin(); end if;   -- 서비스 열쇠·cron 은 통과
  if to_regclass('public.places') is null then return 0; end if;
  execute $q$
    insert into public.meet_places(source, source_ref, name, category, lat, lon, region_code, status, verified_by)
    select 'robom', p.id::text, left(p.name, 60),
           case p.kind when 'track' then 'track' when 'riverside' then 'riverside' when 'park' then 'park'
                       when 'trail' then 'trail' when 'lake' then 'lake' end,
           p.lat, p.lon, p.region_code, 'ACTIVE', 'places_sync'
    from public.places p
    where p.status = 'ACTIVE' and p.kind in ('track','riverside','park','trail','lake')
      and p.lat between 33 and 39 and p.lon between 124 and 132
    on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category,
      lat = excluded.lat, lon = excluded.lon, region_code = excluded.region_code, updated_at = now()$q$;
  get diagnostics n = row_count;
  return n;
end $$;

-- 12. 정해진 시간 작업 ---------------------------------------------------------------------------
-- 12-1. 5분마다: 정모 2시간 전 확정/취소 · 출석 확인 없이 30시간 지난 정모 마감 · 모집 7일 끝난 방 닫기 ·
--       닫기 예고 7일 지난 방 닫기 · 방장 30일 안 들어오면 넘기기. p_now 는 시험용(평소엔 now()).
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

-- 12-2. 매달 1일(한국 시간): 크루방 한 달 매너 +0.1 · 3개월 활동 없으면 36.5° 쪽으로 0.1.
--       매일 부르고 1일에만 일함(ref 가 달마다 하나라 두 번 돌아도 한 번만 적힘). p_force 는 시험용.
create or replace function runningbom_private.temp_monthly_jobs(p_now timestamptz default now(), p_force boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_local date := (p_now at time zone 'Asia/Seoul')::date;
  v_prev_start date := (date_trunc('month', v_local) - interval '1 month')::date;
  v_prev_end date := date_trunc('month', v_local)::date;
  v_key text := to_char(v_prev_start, 'YYYY-MM');
  x record; t numeric; v_clean integer := 0; v_drift integer := 0;
begin
  if extract(day from v_local) <> 1 and not p_force then return jsonb_build_object('skipped', true); end if;
  -- 크루방 매너: 지난달 크루방에 4일 이상 글 · 그달 신고 확정 없음
  for x in select m.sender_id as user_id from public.chat_messages m join public.chat_rooms r on r.id = m.room_id
           where r.kind = 'crew' and m.status = 'ACTIVE'
             and (m.created_at at time zone 'Asia/Seoul')::date >= v_prev_start and (m.created_at at time zone 'Asia/Seoul')::date < v_prev_end
           group by m.sender_id having count(distinct (m.created_at at time zone 'Asia/Seoul')::date) >= 4 loop
    if not exists (select 1 from public.temp_ledger l where l.user_id = x.user_id and l.reason like 'report_%'
                   and l.day_key >= v_prev_start and l.day_key < v_prev_end) then
      if runningbom_private.temp_add(x.user_id, 0.1, 'crew_clean_month', v_key, null, v_key) > 0 then v_clean := v_clean + 1; end if;
    end if;
  end loop;
  -- 쉬는 동안 표류: 원장이 있는 사람 중 90일 동안 톡·정모·온도 활동이 없는 사람
  for x in select l.user_id from public.temp_ledger l group by l.user_id
           having max(l.created_at) filter (where l.reason <> 'inactivity_drift') < p_now - interval '90 days' loop
    if exists (select 1 from public.chat_messages m where m.sender_id = x.user_id and m.created_at >= p_now - interval '90 days')
       or exists (select 1 from public.meetup_members mm where mm.user_id = x.user_id and mm.updated_at >= p_now - interval '90 days') then
      continue;
    end if;
    t := runningbom_private.temp_for(x.user_id);
    if t <> 36.5 then
      if runningbom_private.temp_add(x.user_id, case when t > 36.5 then -least(0.1, t - 36.5) else least(0.1, 36.5 - t) end,
                                     'inactivity_drift', to_char(v_local, 'YYYY-MM'), null, '3개월 쉼') <> 0 then
        v_drift := v_drift + 1;
      end if;
    end if;
  end loop;
  return jsonb_build_object('crew_clean', v_clean, 'drift', v_drift);
end $$;

-- 12-3. 매일: 가리기 전 원문 90일 · 읽은 알림 90일 지움
create or replace function runningbom_private.meet_daily_purge() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a integer; b integer;
begin
  delete from runningbom_private.masked_originals where created_at < now() - interval '90 days';
  get diagnostics a = row_count;
  delete from public.meet_notifications where created_at < now() - interval '90 days';
  get diagnostics b = row_count;
  return jsonb_build_object('masked_originals', a, 'notifications', b);
end $$;

-- 12-4. pg_cron 이 있으면 등록(운영엔 있음: 20261018091106). 이름이 runningbom- 로 시작해 기존 기록 30일 청소에 같이 들어감.
--       없으면(다른 환경) 같은 세 함수를 Edge Function `meet-cron` 이 서비스 열쇠로 부르게(NOTES).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('runningbom-meet-sweep', '*/5 * * * *', 'select runningbom_private.meet_sweep()');
    perform cron.schedule('runningbom-meet-monthly', '20 15 * * *', 'select runningbom_private.temp_monthly_jobs()');   -- 매일 00:20 KST
    perform cron.schedule('runningbom-meet-purge', '40 18 * * *', 'select runningbom_private.meet_daily_purge()');      -- 매일 03:40 KST
  else
    raise notice 'pg_cron 없음 — meet_sweep · temp_monthly_jobs · meet_daily_purge 를 Edge Function cron 으로 부르세요';
  end if;
end $$;

-- 13. 잠금 규칙(RLS)·권한 ------------------------------------------------------------------------------
-- 새 표: 전부 RLS. 쓰기 정책·쓰기 권한 없음 = 위 SECURITY DEFINER 함수로만 씀. 읽기는 아래 정책만.
alter table public.chat_members enable row level security;
alter table public.chat_room_bans enable row level security;
alter table public.chat_room_actions enable row level security;
alter table public.chat_room_action_reports enable row level security;
alter table public.sticker_sets enable row level security;
alter table public.stickers enable row level security;
alter table public.meet_place_categories enable row level security;
alter table public.meet_places enable row level security;
alter table public.meet_place_requests enable row level security;
alter table public.meetups enable row level security;
alter table public.meetup_members enable row level security;
alter table public.meetup_praises enable row level security;
alter table public.temp_ledger enable row level security;
alter table public.temp_appeals enable row level security;
alter table public.sanctions enable row level security;
alter table public.meet_restrictions enable row level security;
alter table public.meet_notifications enable row level security;

drop policy if exists chat_members_read on public.chat_members;
create policy chat_members_read on public.chat_members for select to authenticated
  using (user_id = (select auth.uid()) or runningbom_private.is_room_member(room_id) or public.is_admin());
drop policy if exists chat_room_bans_read on public.chat_room_bans;
create policy chat_room_bans_read on public.chat_room_bans for select to authenticated
  using (runningbom_private.is_room_manager(room_id));
drop policy if exists chat_room_actions_read on public.chat_room_actions;
create policy chat_room_actions_read on public.chat_room_actions for select to authenticated
  using (runningbom_private.is_room_manager(room_id));        -- 멤버는 get_room_events(사유 없음)
drop policy if exists chat_room_action_reports_own on public.chat_room_action_reports;
create policy chat_room_action_reports_own on public.chat_room_action_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin());
drop policy if exists sticker_sets_read on public.sticker_sets;
create policy sticker_sets_read on public.sticker_sets for select to authenticated using (status = 'ACTIVE' or public.is_admin());
drop policy if exists stickers_read on public.stickers;
create policy stickers_read on public.stickers for select to authenticated using (status = 'ACTIVE' or public.is_admin());
drop policy if exists meet_place_categories_read on public.meet_place_categories;
create policy meet_place_categories_read on public.meet_place_categories for select to authenticated using (true);
drop policy if exists meet_places_read on public.meet_places;
create policy meet_places_read on public.meet_places for select to authenticated using (status = 'ACTIVE' or public.is_admin());
drop policy if exists meet_place_requests_own on public.meet_place_requests;
create policy meet_place_requests_own on public.meet_place_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists meetups_read on public.meetups;
create policy meetups_read on public.meetups for select to authenticated
  using (host_id = (select auth.uid()) or public.is_admin()
         or (runningbom_private.meet_age_ok() and status <> 'hidden' and public.can_view_user(host_id)));
drop policy if exists meetup_members_read on public.meetup_members;
create policy meetup_members_read on public.meetup_members for select to authenticated
  using (user_id = (select auth.uid()) or runningbom_private.is_meetup_participant(meetup_id) or public.is_admin());
drop policy if exists meetup_praises_own on public.meetup_praises;
create policy meetup_praises_own on public.meetup_praises for select to authenticated
  using (giver_id = (select auth.uid()) or receiver_id = (select auth.uid()));
drop policy if exists temp_ledger_own_read on public.temp_ledger;
create policy temp_ledger_own_read on public.temp_ledger for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists temp_appeals_own on public.temp_appeals;
create policy temp_appeals_own on public.temp_appeals for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists sanctions_own_read on public.sanctions;
create policy sanctions_own_read on public.sanctions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists meet_restrictions_own on public.meet_restrictions;
create policy meet_restrictions_own on public.meet_restrictions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists meet_notifications_own on public.meet_notifications;
create policy meet_notifications_own on public.meet_notifications for select to authenticated
  using (user_id = (select auth.uid()));

-- 기존 표에 "제한(restrictive)" 정책만 더함(기존 허용 정책은 그대로, 둘 다 맞아야 보임).
drop policy if exists chat_rooms_meet_gate on public.chat_rooms;
create policy chat_rooms_meet_gate on public.chat_rooms as restrictive for select to authenticated
  using (runningbom_private.can_see_room(kind, status, id));
drop policy if exists chat_messages_meet_member_gate on public.chat_messages;
create policy chat_messages_meet_member_gate on public.chat_messages as restrictive for select to authenticated
  using (runningbom_private.can_read_room(room_id));

-- 표 권한: 먼저 모두 거두고 읽기만. temp_ledger 는 누가 했는지(actor_id)·ref 를 빼고 열 단위로.
revoke all on public.chat_members, public.chat_room_bans, public.chat_room_actions, public.chat_room_action_reports,
  public.sticker_sets, public.stickers, public.meet_place_categories, public.meet_places, public.meet_place_requests, public.meetups,
  public.meetup_members, public.meetup_praises, public.temp_ledger, public.temp_appeals, public.sanctions,
  public.meet_restrictions, public.meet_notifications from anon, authenticated;
grant select on public.chat_members, public.chat_room_bans, public.chat_room_actions, public.chat_room_action_reports,
  public.sticker_sets, public.stickers, public.meet_place_categories, public.meet_places, public.meet_place_requests, public.meetups,
  public.meetup_members, public.meetup_praises, public.temp_appeals, public.sanctions,
  public.meet_restrictions, public.meet_notifications to authenticated;
grant select (id, user_id, delta, reason, note, day_key, created_at) on public.temp_ledger to authenticated;
grant all on public.chat_members, public.chat_room_bans, public.chat_room_actions, public.chat_room_action_reports,
  public.sticker_sets, public.stickers, public.meet_place_categories, public.meet_places, public.meet_place_requests, public.meetups,
  public.meetup_members, public.meetup_praises, public.temp_ledger, public.temp_appeals, public.sanctions,
  public.meet_restrictions, public.meet_notifications, public.plan_limits to service_role;

-- 함수 권한: 도우미는 아무도 못 부름(정책에 쓰는 것만 authenticated). RPC 는 authenticated, 서버용은 service_role.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, n.nspname as ns, p.proname as name
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'runningbom_private' and p.proname in ('kst_today', 'fail', 'flag_on', 'meet_age_ok_for', 'meet_age_ok',
                    'is_sanctioned', 'sanction_until', 'recent_sanction', 'meetup_join_banned_until', 'is_premium', 'limit_for',
                    'level_for', 'runs_for', 'notify', 'queue_review', 'room_role', 'is_room_member', 'is_room_manager', 'can_see_room',
                    'can_read_room', 'is_meetup_participant', 'new_room_id', 'log_room_action', 'recount_room', 'recount_meetup',
                    'pick_successor', 'require_meet_ready', 'mask_and_log', 'meet_mask_chat_message', 'meet_mask_chat_room',
                    'meet_mask_meetup', 'meet_guard_chat_message', 'meet_touch_member', 'meet_sanction_guard', 'meet_validate_meetup',
                    'lock_birth_year', 'temp_ledger_append_only', 'temp_for', 'temp_add', 'apply_noshow_ban', 'require_room_manager',
                    'require_admin', 'next_sanction_stage', 'record_community_rules', 'meet_sweep', 'temp_monthly_jobs', 'meet_daily_purge'))
              or (n.nspname = 'public' and p.proname in ('confirm_meet_birthday', 'set_birth_year_once', 'get_meet_eligibility',
                    'get_running_temps', 'get_my_temp_history', 'create_crew_room', 'join_room', 'leave_room', 'touch_room', 'send_chat',
                    'send_sticker', 'create_meetup', 'join_meetup', 'leave_meetup', 'cancel_meetup', 'confirm_meetup_attendance',
                    'praise_runner', 'appeal_sanction', 'appeal_temp_change', 'mark_meet_notifications_read', 'set_room_co_leader',
                    'pin_room_notice', 'kick_room_member', 'lift_room_ban', 'mute_room_member', 'update_room_info',
                    'schedule_room_close', 'transfer_room_leader', 'get_room_events', 'report_room_action',
                    'admin_create_official_room', 'admin_revoke_room_leader', 'admin_issue_sanction', 'admin_lift_sanction',
                    'admin_decide_appeal', 'admin_confirm_report', 'admin_decide_temp_appeal', 'admin_adjust_temp',
                    'admin_masked_originals', 'admin_review_queue', 'admin_set_flag', 'admin_upsert_meet_place',
                    'admin_upsert_sticker', 'request_meet_place', 'admin_decide_place_request', 'sync_meet_places_from_places'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if (f.ns = 'runningbom_private' and f.name in ('flag_on', 'meet_age_ok', 'is_room_member', 'is_room_manager', 'can_see_room',
                                                   'can_read_room', 'is_meetup_participant'))
       or (f.ns = 'public' and f.name not in ('sync_meet_places_from_places')) then
      execute format('grant execute on function %s to authenticated', f.sig);   -- admin_* 는 안에서 is_admin() 확인
    end if;
  end loop;
end $$;
grant execute on function runningbom_private.mask_contacts(text) to authenticated;

-- 본인 "왜 바뀌었나"를 표로도(열 권한 안의 칸만)
create or replace view public.my_temp_history with (security_invoker = true) as
  select l.id, l.delta, l.reason, l.note, l.day_key, l.created_at from public.temp_ledger l where l.user_id = (select auth.uid());
revoke all on public.my_temp_history from anon, authenticated;
grant select on public.my_temp_history to authenticated;

-- 14. 씨앗 자료 ---------------------------------------------------------------------------------
insert into public.meet_place_categories(category, label, site_kinds) values
  ('riverside', '강변', array['강변']),
  ('park', '공원', array['공원']),
  ('lake', '호수', array['호수']),
  ('track', '운동장·트랙', array['운동장']),
  ('trail', '둘레길·숲길', array['둘레길', '숲길']),
  ('hill', '언덕', array['언덕']),
  ('beach', '해변', array['해변']),
  ('indoor', '실내 트랙', array['실내']),
  ('station_exit', '역 출구', '{}'),
  ('plaza', '광장', '{}')
on conflict (category) do nothing;

-- 공식 동네방 16개 시·도(§15-5 "로봄 ○○ 러너"). 처음엔 멤버 0명이라 'paused'(들어가기는 됨), 3명이 되면 저절로 'open'.
-- 큰 시의 구별 방은 운영자가 admin_create_official_room 으로 더함.
insert into public.chat_rooms(id, title, kind, is_official, status, sido, description) values
  ('o-seoul', '로봄 서울 러너', 'official', true, 'paused', '서울', '서울 공식 동네방'),
  ('o-busan', '로봄 부산 러너', 'official', true, 'paused', '부산', '부산 공식 동네방'),
  ('o-daegu', '로봄 대구 러너', 'official', true, 'paused', '대구', '대구 공식 동네방'),
  ('o-incheon', '로봄 인천 러너', 'official', true, 'paused', '인천', '인천 공식 동네방'),
  ('o-daejeon', '로봄 대전 러너', 'official', true, 'paused', '대전', '대전 공식 동네방'),
  ('o-ulsan', '로봄 울산 러너', 'official', true, 'paused', '울산', '울산 공식 동네방'),
  ('o-sejong', '로봄 세종 러너', 'official', true, 'paused', '세종', '세종 공식 동네방'),
  ('o-gyeonggi', '로봄 경기 러너', 'official', true, 'paused', '경기', '경기 공식 동네방'),
  ('o-gangwon', '로봄 강원 러너', 'official', true, 'paused', '강원', '강원 공식 동네방'),
  ('o-chungbuk', '로봄 충북 러너', 'official', true, 'paused', '충북', '충북 공식 동네방'),
  ('o-chungnam', '로봄 충남 러너', 'official', true, 'paused', '충남', '충남 공식 동네방'),
  ('o-jeonbuk', '로봄 전북 러너', 'official', true, 'paused', '전북', '전북 공식 동네방'),
  ('o-jeonnam-gwangju', '로봄 전남광주 러너', 'official', true, 'paused', '전남광주', '전남광주 공식 동네방'),
  ('o-gyeongbuk', '로봄 경북 러너', 'official', true, 'paused', '경북', '경북 공식 동네방'),
  ('o-gyeongnam', '로봄 경남 러너', 'official', true, 'paused', '경남', '경남 공식 동네방'),
  ('o-jeju', '로봄 제주 러너', 'official', true, 'paused', '제주', '제주 공식 동네방')
on conflict (id) do nothing;

-- 이모티콘(§15-14 + 사이트 12/6 추가): 세트 16줄 · 그림 192개(12세트 × 16). 출처 live/sticker-seed.sql(사이트 lib/live/stickers.ts·data/meet-stickers.json).
-- 그림이 있는 12세트는 ACTIVE(사이트가 이 id 로 보냄), 코치 4세트(5~8)는 그림이 없어 HIDDEN(2단계).
-- 그림마다 서로 다른 이름(label)을 넣음: send_sticker 본문이 "[이모티콘] 이름"이라, 이름이 같으면 기존 "5분 안 같은 말" 막기에 다른 그림끼리 걸림.
-- 그림 파일은 사이트 public/stickers/<세트>/<nn>.svg. 사이트 이모티콘이 늘면 admin_upsert_sticker 로 더함.
insert into public.sticker_sets(id, title, sort_order, stage, status) values
  ('shoe-friends', '러닝화 친구', 1, 1, 'ACTIVE'),
  ('weather-friends', '날씨 친구', 2, 1, 'ACTIVE'),
  ('race-day', '대회 날', 3, 1, 'ACTIVE'),
  ('meetup-hello', '정모 인사', 4, 1, 'ACTIVE'),
  ('coach-bom', '봄 코치', 5, 2, 'HIDDEN'),
  ('coach-hangyeol', '한결 코치', 6, 2, 'HIDDEN'),
  ('coach-haneul', '하늘 코치', 7, 2, 'HIDDEN'),
  ('coach-doyun', '도윤 코치', 8, 2, 'HIDDEN'),
  ('sweaty-set', '땀범벅 러너', 9, 1, 'ACTIVE'),
  ('react-set', '리액션 왕', 10, 1, 'ACTIVE'),
  ('excuse-set', '핑계 대장', 11, 1, 'ACTIVE'),
  ('lace-set', '끈풀이', 12, 1, 'ACTIVE'),
  ('watch-set', '워치 박사', 13, 1, 'ACTIVE'),
  ('gel-set', '젤리 형제', 14, 1, 'ACTIVE'),
  ('pigeon-set', '한강 비둘기', 15, 1, 'ACTIVE'),
  ('roller-set', '폼롤러 씨', 16, 1, 'ACTIVE')
on conflict (id) do nothing;
insert into public.stickers(id, set_id, asset_path, label, sort_order, status) values
  ('shoe-01', 'shoe-friends', 'stickers/shoe/01.svg', '화이팅', 1, 'ACTIVE'),
  ('shoe-02', 'shoe-friends', 'stickers/shoe/02.svg', '신남', 2, 'ACTIVE'),
  ('shoe-03', 'shoe-friends', 'stickers/shoe/03.svg', '지침', 3, 'ACTIVE'),
  ('shoe-04', 'shoe-friends', 'stickers/shoe/04.svg', '땀', 4, 'ACTIVE'),
  ('shoe-05', 'shoe-friends', 'stickers/shoe/05.svg', '최고', 5, 'ACTIVE'),
  ('shoe-06', 'shoe-friends', 'stickers/shoe/06.svg', '놀람', 6, 'ACTIVE'),
  ('shoe-07', 'shoe-friends', 'stickers/shoe/07.svg', '졸림', 7, 'ACTIVE'),
  ('shoe-08', 'shoe-friends', 'stickers/shoe/08.svg', '고마워', 8, 'ACTIVE'),
  ('shoe-09', 'shoe-friends', 'stickers/shoe/09.svg', '미안', 9, 'ACTIVE'),
  ('shoe-10', 'shoe-friends', 'stickers/shoe/10.svg', '축하', 10, 'ACTIVE'),
  ('shoe-11', 'shoe-friends', 'stickers/shoe/11.svg', '출발', 11, 'ACTIVE'),
  ('shoe-12', 'shoe-friends', 'stickers/shoe/12.svg', '기다려', 12, 'ACTIVE'),
  ('shoe-13', 'shoe-friends', 'stickers/shoe/13.svg', '하트', 13, 'ACTIVE'),
  ('shoe-14', 'shoe-friends', 'stickers/shoe/14.svg', '엄지', 14, 'ACTIVE'),
  ('shoe-15', 'shoe-friends', 'stickers/shoe/15.svg', '아파', 15, 'ACTIVE'),
  ('shoe-16', 'shoe-friends', 'stickers/shoe/16.svg', '쉬는 날', 16, 'ACTIVE'),
  ('weather-01', 'weather-friends', 'stickers/weather/01.svg', '맑음 최고', 1, 'ACTIVE'),
  ('weather-02', 'weather-friends', 'stickers/weather/02.svg', '비와도 런', 2, 'ACTIVE'),
  ('weather-03', 'weather-friends', 'stickers/weather/03.svg', '너무 더워', 3, 'ACTIVE'),
  ('weather-04', 'weather-friends', 'stickers/weather/04.svg', '꽁꽁', 4, 'ACTIVE'),
  ('weather-05', 'weather-friends', 'stickers/weather/05.svg', '바람 조심', 5, 'ACTIVE'),
  ('weather-06', 'weather-friends', 'stickers/weather/06.svg', '먼지 나쁨', 6, 'ACTIVE'),
  ('weather-07', 'weather-friends', 'stickers/weather/07.svg', '새벽 런', 7, 'ACTIVE'),
  ('weather-08', 'weather-friends', 'stickers/weather/08.svg', '밤 런', 8, 'ACTIVE'),
  ('weather-09', 'weather-friends', 'stickers/weather/09.svg', '해 신남', 9, 'ACTIVE'),
  ('weather-10', 'weather-friends', 'stickers/weather/10.svg', '비 와서 울음', 10, 'ACTIVE'),
  ('weather-11', 'weather-friends', 'stickers/weather/11.svg', '눈 신남', 11, 'ACTIVE'),
  ('weather-12', 'weather-friends', 'stickers/weather/12.svg', '바람 윙크', 12, 'ACTIVE'),
  ('weather-13', 'weather-friends', 'stickers/weather/13.svg', '먼지 콜록', 13, 'ACTIVE'),
  ('weather-14', 'weather-friends', 'stickers/weather/14.svg', '달 잠', 14, 'ACTIVE'),
  ('weather-15', 'weather-friends', 'stickers/weather/15.svg', '구름 뒤 해', 15, 'ACTIVE'),
  ('weather-16', 'weather-friends', 'stickers/weather/16.svg', '무지개', 16, 'ACTIVE'),
  ('race-01', 'race-day', 'stickers/race/01.svg', '완주!', 1, 'ACTIVE'),
  ('race-02', 'race-day', 'stickers/race/02.svg', 'PB!', 2, 'ACTIVE'),
  ('race-03', 'race-day', 'stickers/race/03.svg', '번호표!', 3, 'ACTIVE'),
  ('race-04', 'race-day', 'stickers/race/04.svg', '물 마셔', 4, 'ACTIVE'),
  ('race-05', 'race-day', 'stickers/race/05.svg', '결승선', 5, 'ACTIVE'),
  ('race-06', 'race-day', 'stickers/race/06.svg', '1km 남음', 6, 'ACTIVE'),
  ('race-07', 'race-day', 'stickers/race/07.svg', '메달 자랑', 7, 'ACTIVE'),
  ('race-08', 'race-day', 'stickers/race/08.svg', '준비 완료', 8, 'ACTIVE'),
  ('race-09', 'race-day', 'stickers/race/09.svg', '메달 사랑', 9, 'ACTIVE'),
  ('race-10', 'race-day', 'stickers/race/10.svg', '트로피 반짝', 10, 'ACTIVE'),
  ('race-11', 'race-day', 'stickers/race/11.svg', '시계 허둥지둥', 11, 'ACTIVE'),
  ('race-12', 'race-day', 'stickers/race/12.svg', '물컵 건배', 12, 'ACTIVE'),
  ('race-13', 'race-day', 'stickers/race/13.svg', '번호표 인사', 13, 'ACTIVE'),
  ('race-14', 'race-day', 'stickers/race/14.svg', '결승 축하', 14, 'ACTIVE'),
  ('race-15', 'race-day', 'stickers/race/15.svg', '트로피 감동', 15, 'ACTIVE'),
  ('race-16', 'race-day', 'stickers/race/16.svg', '빈 컵 지침', 16, 'ACTIVE'),
  ('meetup-01', 'meetup-hello', 'stickers/meetup/01.svg', '출석!', 1, 'ACTIVE'),
  ('meetup-02', 'meetup-hello', 'stickers/meetup/02.svg', '늦어요', 2, 'ACTIVE'),
  ('meetup-03', 'meetup-hello', 'stickers/meetup/03.svg', '도착', 3, 'ACTIVE'),
  ('meetup-04', 'meetup-hello', 'stickers/meetup/04.svg', '먼저 가요', 4, 'ACTIVE'),
  ('meetup-05', 'meetup-hello', 'stickers/meetup/05.svg', '수고!', 5, 'ACTIVE'),
  ('meetup-06', 'meetup-hello', 'stickers/meetup/06.svg', '같이 뛰자', 6, 'ACTIVE'),
  ('meetup-07', 'meetup-hello', 'stickers/meetup/07.svg', '어디예요?', 7, 'ACTIVE'),
  ('meetup-08', 'meetup-hello', 'stickers/meetup/08.svg', '사진 찍자', 8, 'ACTIVE'),
  ('meetup-09', 'meetup-hello', 'stickers/meetup/09.svg', '손 인사', 9, 'ACTIVE'),
  ('meetup-10', 'meetup-hello', 'stickers/meetup/10.svg', '하이파이브', 10, 'ACTIVE'),
  ('meetup-11', 'meetup-hello', 'stickers/meetup/11.svg', '크루 셋', 11, 'ACTIVE'),
  ('meetup-12', 'meetup-hello', 'stickers/meetup/12.svg', '스트레칭', 12, 'ACTIVE'),
  ('meetup-13', 'meetup-hello', 'stickers/meetup/13.svg', '물 챙기기', 13, 'ACTIVE'),
  ('meetup-14', 'meetup-hello', 'stickers/meetup/14.svg', '꾸벅 인사', 14, 'ACTIVE'),
  ('meetup-15', 'meetup-hello', 'stickers/meetup/15.svg', '박수', 15, 'ACTIVE'),
  ('meetup-16', 'meetup-hello', 'stickers/meetup/16.svg', '녹초', 16, 'ACTIVE'),
  ('sweaty-01', 'sweaty-set', 'stickers/sweaty/01.svg', '다리 파업 중', 1, 'ACTIVE'),
  ('sweaty-02', 'sweaty-set', 'stickers/sweaty/02.svg', '숨 쉬는 중...', 2, 'ACTIVE'),
  ('sweaty-03', 'sweaty-set', 'stickers/sweaty/03.svg', '이게 회복런?', 3, 'ACTIVE'),
  ('sweaty-04', 'sweaty-set', 'stickers/sweaty/04.svg', '또 신발 삼', 4, 'ACTIVE'),
  ('sweaty-05', 'sweaty-set', 'stickers/sweaty/05.svg', '기록은 거들 뿐', 5, 'ACTIVE'),
  ('sweaty-06', 'sweaty-set', 'stickers/sweaty/06.svg', '물 어디', 6, 'ACTIVE'),
  ('sweaty-07', 'sweaty-set', 'stickers/sweaty/07.svg', '인증샷 필수', 7, 'ACTIVE'),
  ('sweaty-08', 'sweaty-set', 'stickers/sweaty/08.svg', '포기 금지', 8, 'ACTIVE'),
  ('sweaty-09', 'sweaty-set', 'stickers/sweaty/09.svg', '오늘도 런?', 9, 'ACTIVE'),
  ('sweaty-10', 'sweaty-set', 'stickers/sweaty/10.svg', '페이스 실화?', 10, 'ACTIVE'),
  ('sweaty-11', 'sweaty-set', 'stickers/sweaty/11.svg', '내리막 최고', 11, 'ACTIVE'),
  ('sweaty-12', 'sweaty-set', 'stickers/sweaty/12.svg', '오르막 싫어', 12, 'ACTIVE'),
  ('sweaty-13', 'sweaty-set', 'stickers/sweaty/13.svg', '녹아내림', 13, 'ACTIVE'),
  ('sweaty-14', 'sweaty-set', 'stickers/sweaty/14.svg', '혀 휘날리며 질주', 14, 'ACTIVE'),
  ('sweaty-15', 'sweaty-set', 'stickers/sweaty/15.svg', '물 붓기', 15, 'ACTIVE'),
  ('sweaty-16', 'sweaty-set', 'stickers/sweaty/16.svg', '대자로 뻗음', 16, 'ACTIVE'),
  ('react-01', 'react-set', 'stickers/react/01.svg', '가보자고', 1, 'ACTIVE'),
  ('react-02', 'react-set', 'stickers/react/02.svg', '실화?', 2, 'ACTIVE'),
  ('react-03', 'react-set', 'stickers/react/03.svg', '인정', 3, 'ACTIVE'),
  ('react-04', 'react-set', 'stickers/react/04.svg', '레전드', 4, 'ACTIVE'),
  ('react-05', 'react-set', 'stickers/react/05.svg', 'ㅋㅋㅋ', 5, 'ACTIVE'),
  ('react-06', 'react-set', 'stickers/react/06.svg', '헐', 6, 'ACTIVE'),
  ('react-07', 'react-set', 'stickers/react/07.svg', '현타', 7, 'ACTIVE'),
  ('react-08', 'react-set', 'stickers/react/08.svg', '갓생', 8, 'ACTIVE'),
  ('react-09', 'react-set', 'stickers/react/09.svg', '대박', 9, 'ACTIVE'),
  ('react-10', 'react-set', 'stickers/react/10.svg', '오케이', 10, 'ACTIVE'),
  ('react-11', 'react-set', 'stickers/react/11.svg', '감동', 11, 'ACTIVE'),
  ('react-12', 'react-set', 'stickers/react/12.svg', '뭐야', 12, 'ACTIVE'),
  ('react-13', 'react-set', 'stickers/react/13.svg', '턱 빠짐', 13, 'ACTIVE'),
  ('react-14', 'react-set', 'stickers/react/14.svg', '데굴데굴 웃음', 14, 'ACTIVE'),
  ('react-15', 'react-set', 'stickers/react/15.svg', '반짝 감탄', 15, 'ACTIVE'),
  ('react-16', 'react-set', 'stickers/react/16.svg', '멍', 16, 'ACTIVE'),
  ('excuse-01', 'excuse-set', 'stickers/excuse/01.svg', '비 와서 쉼', 1, 'ACTIVE'),
  ('excuse-02', 'excuse-set', 'stickers/excuse/02.svg', '이불 런', 2, 'ACTIVE'),
  ('excuse-03', 'excuse-set', 'stickers/excuse/03.svg', '내일부터!', 3, 'ACTIVE'),
  ('excuse-04', 'excuse-set', 'stickers/excuse/04.svg', '다리가 퇴근함', 4, 'ACTIVE'),
  ('excuse-05', 'excuse-set', 'stickers/excuse/05.svg', '알람 안 울림', 5, 'ACTIVE'),
  ('excuse-06', 'excuse-set', 'stickers/excuse/06.svg', '날씨 탓', 6, 'ACTIVE'),
  ('excuse-07', 'excuse-set', 'stickers/excuse/07.svg', '치킨이 부름', 7, 'ACTIVE'),
  ('excuse-08', 'excuse-set', 'stickers/excuse/08.svg', '5분만 더', 8, 'ACTIVE'),
  ('excuse-09', 'excuse-set', 'stickers/excuse/09.svg', '이불 밖 위험', 9, 'ACTIVE'),
  ('excuse-10', 'excuse-set', 'stickers/excuse/10.svg', '마음은 완주', 10, 'ACTIVE'),
  ('excuse-11', 'excuse-set', 'stickers/excuse/11.svg', '몸풀기 중', 11, 'ACTIVE'),
  ('excuse-12', 'excuse-set', 'stickers/excuse/12.svg', '그래도 나감', 12, 'ACTIVE'),
  ('excuse-13', 'excuse-set', 'stickers/excuse/13.svg', '굴러가는 이불', 13, 'ACTIVE'),
  ('excuse-14', 'excuse-set', 'stickers/excuse/14.svg', '이불 속 쿨쿨', 14, 'ACTIVE'),
  ('excuse-15', 'excuse-set', 'stickers/excuse/15.svg', '눈만 빼꼼', 15, 'ACTIVE'),
  ('excuse-16', 'excuse-set', 'stickers/excuse/16.svg', '이불 망토 출발', 16, 'ACTIVE'),
  ('lace-01', 'lace-set', 'stickers/lace/01.svg', '또 풀림', 1, 'ACTIVE'),
  ('lace-02', 'lace-set', 'stickers/lace/02.svg', '잠깐만 묶고', 2, 'ACTIVE'),
  ('lace-03', 'lace-set', 'stickers/lace/03.svg', '넘어질 뻔', 3, 'ACTIVE'),
  ('lace-04', 'lace-set', 'stickers/lace/04.svg', '이중 매듭!', 4, 'ACTIVE'),
  ('lace-05', 'lace-set', 'stickers/lace/05.svg', '나 좀 묶어 줘', 5, 'ACTIVE'),
  ('lace-06', 'lace-set', 'stickers/lace/06.svg', '밟았어?', 6, 'ACTIVE'),
  ('lace-07', 'lace-set', 'stickers/lace/07.svg', '풀린 김에 쉼', 7, 'ACTIVE'),
  ('lace-08', 'lace-set', 'stickers/lace/08.svg', '리본 완성', 8, 'ACTIVE'),
  ('lace-09', 'lace-set', 'stickers/lace/09.svg', '꽉 묶었다', 9, 'ACTIVE'),
  ('lace-10', 'lace-set', 'stickers/lace/10.svg', '대회 중 풀림', 10, 'ACTIVE'),
  ('lace-11', 'lace-set', 'stickers/lace/11.svg', '매듭은 사랑', 11, 'ACTIVE'),
  ('lace-12', 'lace-set', 'stickers/lace/12.svg', '꽈당', 12, 'ACTIVE'),
  ('lace-13', 'lace-set', 'stickers/lace/13.svg', '꼬인 끈', 13, 'ACTIVE'),
  ('lace-14', 'lace-set', 'stickers/lace/14.svg', '제 끈 밟음', 14, 'ACTIVE'),
  ('lace-15', 'lace-set', 'stickers/lace/15.svg', '완벽한 리본', 15, 'ACTIVE'),
  ('lace-16', 'lace-set', 'stickers/lace/16.svg', '끈 줄넘기', 16, 'ACTIVE'),
  ('watch-01', 'watch-set', 'stickers/watch/01.svg', '심박 180!', 1, 'ACTIVE'),
  ('watch-02', 'watch-set', 'stickers/watch/02.svg', 'GPS 찾는 중', 2, 'ACTIVE'),
  ('watch-03', 'watch-set', 'stickers/watch/03.svg', '1km 띠링!', 3, 'ACTIVE'),
  ('watch-04', 'watch-set', 'stickers/watch/04.svg', '자동 일시정지', 4, 'ACTIVE'),
  ('watch-05', 'watch-set', 'stickers/watch/05.svg', '저장 실패', 5, 'ACTIVE'),
  ('watch-06', 'watch-set', 'stickers/watch/06.svg', '배터리 1%', 6, 'ACTIVE'),
  ('watch-07', 'watch-set', 'stickers/watch/07.svg', '터널 진입', 7, 'ACTIVE'),
  ('watch-08', 'watch-set', 'stickers/watch/08.svg', '0.01km 부족', 8, 'ACTIVE'),
  ('watch-09', 'watch-set', 'stickers/watch/09.svg', '페이스 완벽', 9, 'ACTIVE'),
  ('watch-10', 'watch-set', 'stickers/watch/10.svg', '목표 달성!', 10, 'ACTIVE'),
  ('watch-11', 'watch-set', 'stickers/watch/11.svg', '랩 눌러!', 11, 'ACTIVE'),
  ('watch-12', 'watch-set', 'stickers/watch/12.svg', '숫자 예쁨', 12, 'ACTIVE'),
  ('watch-13', 'watch-set', 'stickers/watch/13.svg', '로딩 중', 13, 'ACTIVE'),
  ('watch-14', 'watch-set', 'stickers/watch/14.svg', '오류', 14, 'ACTIVE'),
  ('watch-15', 'watch-set', 'stickers/watch/15.svg', '100% 반짝', 15, 'ACTIVE'),
  ('watch-16', 'watch-set', 'stickers/watch/16.svg', '꺼진 화면', 16, 'ACTIVE'),
  ('gel-01', 'gel-set', 'stickers/gel/01.svg', '당 충전!', 1, 'ACTIVE'),
  ('gel-02', 'gel-set', 'stickers/gel/02.svg', '30km 벽', 2, 'ACTIVE'),
  ('gel-03', 'gel-set', 'stickers/gel/03.svg', '젤 타임', 3, 'ACTIVE'),
  ('gel-04', 'gel-set', 'stickers/gel/04.svg', '끈적끈적', 4, 'ACTIVE'),
  ('gel-05', 'gel-set', 'stickers/gel/05.svg', '형 따라와', 5, 'ACTIVE'),
  ('gel-06', 'gel-set', 'stickers/gel/06.svg', '한 입에 쭉', 6, 'ACTIVE'),
  ('gel-07', 'gel-set', 'stickers/gel/07.svg', '응원 출동', 7, 'ACTIVE'),
  ('gel-08', 'gel-set', 'stickers/gel/08.svg', '벽 부수자', 8, 'ACTIVE'),
  ('gel-09', 'gel-set', 'stickers/gel/09.svg', '힘 솟음', 9, 'ACTIVE'),
  ('gel-10', 'gel-set', 'stickers/gel/10.svg', '반 왔다!', 10, 'ACTIVE'),
  ('gel-11', 'gel-set', 'stickers/gel/11.svg', '버텨!', 11, 'ACTIVE'),
  ('gel-12', 'gel-set', 'stickers/gel/12.svg', '마지막 한 봉', 12, 'ACTIVE'),
  ('gel-13', 'gel-set', 'stickers/gel/13.svg', '형제 포옹', 13, 'ACTIVE'),
  ('gel-14', 'gel-set', 'stickers/gel/14.svg', '꽉 짜낸 봉지', 14, 'ACTIVE'),
  ('gel-15', 'gel-set', 'stickers/gel/15.svg', '응원 폼폼', 15, 'ACTIVE'),
  ('gel-16', 'gel-set', 'stickers/gel/16.svg', '동생 무등', 16, 'ACTIVE'),
  ('pigeon-01', 'pigeon-set', 'stickers/pigeon/01.svg', '오늘도 왔네', 1, 'ACTIVE'),
  ('pigeon-02', 'pigeon-set', 'stickers/pigeon/02.svg', '구구 페이스', 2, 'ACTIVE'),
  ('pigeon-03', 'pigeon-set', 'stickers/pigeon/03.svg', '비켜 줄게', 3, 'ACTIVE'),
  ('pigeon-04', 'pigeon-set', 'stickers/pigeon/04.svg', '빵 있어?', 4, 'ACTIVE'),
  ('pigeon-05', 'pigeon-set', 'stickers/pigeon/05.svg', '내가 더 빠름', 5, 'ACTIVE'),
  ('pigeon-06', 'pigeon-set', 'stickers/pigeon/06.svg', '여긴 내 구역', 6, 'ACTIVE'),
  ('pigeon-07', 'pigeon-set', 'stickers/pigeon/07.svg', '구경 중', 7, 'ACTIVE'),
  ('pigeon-08', 'pigeon-set', 'stickers/pigeon/08.svg', '한강 출근', 8, 'ACTIVE'),
  ('pigeon-09', 'pigeon-set', 'stickers/pigeon/09.svg', '또 너야?', 9, 'ACTIVE'),
  ('pigeon-10', 'pigeon-set', 'stickers/pigeon/10.svg', '제법인데?', 10, 'ACTIVE'),
  ('pigeon-11', 'pigeon-set', 'stickers/pigeon/11.svg', '흥', 11, 'ACTIVE'),
  ('pigeon-12', 'pigeon-set', 'stickers/pigeon/12.svg', '날아서 감', 12, 'ACTIVE'),
  ('pigeon-13', 'pigeon-set', 'stickers/pigeon/13.svg', '강변 순찰', 13, 'ACTIVE'),
  ('pigeon-14', 'pigeon-set', 'stickers/pigeon/14.svg', '벤치 사장님', 14, 'ACTIVE'),
  ('pigeon-15', 'pigeon-set', 'stickers/pigeon/15.svg', '가슴 쭉', 15, 'ACTIVE'),
  ('pigeon-16', 'pigeon-set', 'stickers/pigeon/16.svg', '선글라스 사장', 16, 'ACTIVE'),
  ('roller-01', 'roller-set', 'stickers/roller/01.svg', '시원하지?', 1, 'ACTIVE'),
  ('roller-02', 'roller-set', 'stickers/roller/02.svg', '스트레칭?', 2, 'ACTIVE'),
  ('roller-03', 'roller-set', 'stickers/roller/03.svg', '많이 뭉쳤네', 3, 'ACTIVE'),
  ('roller-04', 'roller-set', 'stickers/roller/04.svg', '한 번 더~', 4, 'ACTIVE'),
  ('roller-05', 'roller-set', 'stickers/roller/05.svg', '회복도 훈련', 5, 'ACTIVE'),
  ('roller-06', 'roller-set', 'stickers/roller/06.svg', '살살 할게~', 6, 'ACTIVE'),
  ('roller-07', 'roller-set', 'stickers/roller/07.svg', '여기 맞지?', 7, 'ACTIVE'),
  ('roller-08', 'roller-set', 'stickers/roller/08.svg', '비명 금지', 8, 'ACTIVE'),
  ('roller-09', 'roller-set', 'stickers/roller/09.svg', '10분만 굴러', 9, 'ACTIVE'),
  ('roller-10', 'roller-set', 'stickers/roller/10.svg', '내일 고마울걸', 10, 'ACTIVE'),
  ('roller-11', 'roller-set', 'stickers/roller/11.svg', '착한 고통', 11, 'ACTIVE'),
  ('roller-12', 'roller-set', 'stickers/roller/12.svg', '웃으면서 굴러', 12, 'ACTIVE'),
  ('roller-13', 'roller-set', 'stickers/roller/13.svg', '종아리 굴리기', 13, 'ACTIVE'),
  ('roller-14', 'roller-set', 'stickers/roller/14.svg', '천사 미소', 14, 'ACTIVE'),
  ('roller-15', 'roller-set', 'stickers/roller/15.svg', '흐흐 미소', 15, 'ACTIVE'),
  ('roller-16', 'roller-set', 'stickers/roller/16.svg', '롤러도 지침', 16, 'ACTIVE')
on conflict (id) do nothing;

commit;

-- =====================================================================================
-- 1:1 없음 확인 — 이 파일은 개인 메시지 표·함수(direct_*, dm_*, private_chat 등)를 만들지 않아요.
--   모든 대화는 chat_rooms 방 안, 방은 3명 미만이면 글을 못 써요(meet_safety_guard → ROOM_NEEDS_3 / ROOM_NOT_OPEN).
--
-- 되돌리기(rollback) 메모 — 운영에서는 백업 확인 뒤, 피리님 승인 뒤에만.
--   더하기만 했으므로 새로 만든 것을 지우면 돼요. 아래 표를 지우면 정모·온도·제재 기록이 사라져요(되살릴 수 없음).
--   begin;
--   select cron.unschedule(j) from unnest(array['runningbom-meet-sweep','runningbom-meet-monthly','runningbom-meet-purge']) j
--     where exists (select 1 from cron.job where jobname = j);
--   drop policy if exists chat_rooms_meet_gate on public.chat_rooms;
--   drop policy if exists chat_messages_meet_member_gate on public.chat_messages;
--   drop trigger if exists meet_safety_guard on public.chat_messages;
--   drop trigger if exists meet_safety_mask on public.chat_messages;
--   drop trigger if exists meet_safety_mask_upd on public.chat_messages;
--   drop trigger if exists meet_safety_touch on public.chat_messages;
--   drop trigger if exists meet_safety_mask on public.chat_rooms;
--   drop trigger if exists meet_safety_sanction_guard on public.posts;
--   drop trigger if exists meet_safety_sanction_guard on public.comments;
--   drop trigger if exists meet_safety_birth_year_lock on public.profile_private;
--   drop view if exists public.my_temp_history;
--   drop table if exists public.meet_notifications, public.meet_restrictions, public.temp_appeals, public.meetup_praises,
--     public.meetup_members, public.meetups, public.meet_places, public.meet_place_categories, public.chat_room_action_reports,
--     public.chat_room_actions, public.chat_room_bans, public.chat_members, runningbom_private.masked_originals;
--   -- v23 이 쓸 표(temp_ledger · sanctions · plan_limits · admin_users)는 v23 이 이미 쓰고 있으면 지우지 않아요.
--   -- drop table if exists public.temp_ledger, public.sanctions;   -- 데이터 손실 주의
--   alter table public.chat_messages drop constraint if exists chat_messages_sticker_id_fkey;
--   alter table public.chat_rooms drop constraint if exists chat_rooms_pinned_message_fkey;
--   drop table if exists public.stickers, public.sticker_sets;
--   -- 함수: 위 13 구획의 이름 목록을 drop function if exists … 로(runningbom_private.* 와 public.*).
--   delete from public.chat_rooms where kind in ('official', 'crew');   -- 공식·크루방(메시지도 지워짐, 주의)
--   delete from public.feature_flags where key in ('crew.create_conditions','meet.create_min_temp','meet.legacy_rooms_enforce');
--   -- 더한 열은 남겨 둬도 해가 없어요(기본값이 있어 옛 앱은 모름). 꼭 지울 때만 alter table … drop column if exists ….
--   commit;
-- =====================================================================================
