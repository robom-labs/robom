-- v2s ⑳ 러닝 인증 글(20-S1) — 더하기만. ⑲ 게시판(20261212130000_v2s_board) 위에 얹는다.
--
-- 더하는 것
--   posts 새 칸 1: card jsonb(빈 값 = 옛 글 · 피드 글 · 카드 없는 글). 그림 파일이 아니라 숫자 자료(4KB 넘으면 제약이 막음). 길 모양은 여기 없음(제약).
--   비공개 표 board_cert_routes: 인증 글의 길 모양(점 · ar · trim)만 따로. posts 는 손님 · 회원이 표로 바로 읽을 수 있어서(옛 select 권한)
--     길은 API 가 못 읽는 표에 두고, 읽기 함수가 규칙(회원 · 차단 아님 · 스위치 · 동의)을 지킬 때만 card.route 로 붙여 줌.
--   말머리 하나 더: 러닝인증(칩 글 "인증") — posts_board_cat_check 를 같은 이름으로 넓힘(옛 6개 + 1)
--   본문 0자: 러닝인증 글만 본문 '' 허용 — posts 본문 길이 제약을 넓힌 새 제약으로 바꿈(옛 글 · 피드 글은 그대로 1~2,000자)
--   스위치 2(둘 다 꺼짐): board.cert.enabled(말머리 · 인증 글 쓰기) · board.cert.route(길 모양을 게시판에 저장 · 보임)
--   읽기 정책(RESTRICTIVE) 1: posts_cert_switch_gate(손님 · 회원 · 운영은 미리 보기) — 인증 스위치 꺼짐 = 표로 바로 읽어도 러닝인증 줄 0
--   함수(public): create_board_cert_post · update_board_cert_post · drop_my_board_routes · board_cert_route_ok · board_categories(손님도)
--   다시 만듦(같은 인자 · 줄 끝에 card 한 칸 더함): list_board · search_board · get_board_post — card.route 는 붙여도 될 때만
--   지키미(트리거): board_cert_guard(카드는 어느 길로 들어와도 같은 검사 · 손질) · board_cert_clear(글쓴이 지움 = 카드 전부 · 운영 지움 = 길 모양 지움)
--     · board_route_log(길 모양 올림 · 지움 기록) · 위치(LBS) 동의 거둠 = 그 사람이 올린 길 모양 전부 지움(user_consents · 있으면 user_consent_events)
--   비공개 표 2: board_cert_routes(위) · runningbom_private.board_route_log(누가 · 어느 글 · 올림/지움 · 때 — 길 모양 자료 없음 · 위치정보 이용 확인자료 · 6개월 보관)
--   guard_social_insert: "1시간 안 같은 본문" 검사가 빈 본문('')은 건너뜀(본문 없는 인증 글 2개가 막히지 않게 · 피드 글은 빈 본문이 없어 그대로)
-- 서버에 두지 않는 것: 좌표(위도 · 경도) · GPX · 점마다의 시각 · 심박 · 칼로리 · 몸무게(그런 이름이 카드 어디에 있어도 거절).
-- 카드 검사 = site/lib/runcard/check.ts(checkCard · board: true · PR #238)와 같은 규칙 · 같은 까닭 이름(오류 hint) + 서버만 더(막는 말 · 연락처 가림 · 닉네임).
-- 길 모양: 0~1000 칸 정수 점 2~120개 · ar 0.01~100 · 앞뒤 가림 trim 200 · 500 · 1000(폰이 보고 · 0 = 끔은 게시판 안 됨). 만 19세 미만(meet_age_ok_for) ·
--   board.cert.route 꺼짐이면 서버가 빼고 저장 · 위치 약관(LBS) 지금 판 동의가 없으면 거절(ROUTE_CONSENT_REQUIRED).
--   손님 · 차단 사이(어느 쪽이든) · 길 스위치 꺼짐 · 글쓴이가 LBS 동의를 거둔 뒤 → 읽는 답에 route 없음.
-- 되돌리기: supabase/rollback/20261212190000_v2s_board_cert_down.sql (자료는 지우지 않음)
begin;

-- 0. 스위치 ------------------------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('board.cert.enabled', false, '{"note":"꺼짐 = 인증 글 전부 준비 중(게시판 꺼짐과 같은 BOARD_OFF · 운영은 미리 보기) · 말머리 인증 없음 · 목록 · 찾기 · 베스트에서 빠짐 · 댓글 · 추천 막힘 · 자료는 그대로"}'),
  ('board.cert.route', false, '{"note":"꺼짐 = 인증 글의 길 모양을 서버가 빼고 저장 · 이미 있는 길도 안 보임. 정책 PR 과 같은 날에만 켬"}')
on conflict (key) do nothing;

-- 1. 새 칸 · 제약 ------------------------------------------------------------------------------------------------
alter table public.posts add column if not exists card jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'posts_card_check' and conrelid = 'public.posts'::regclass) then
    alter table public.posts add constraint posts_card_check
      check (card is null or (jsonb_typeof(card) = 'object' and octet_length(card::text) <= 4096 and not (card ? 'route')));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'posts_card_cat_check' and conrelid = 'public.posts'::regclass) then
    alter table public.posts add constraint posts_card_cat_check check (card is null or board_cat = '러닝인증');
  end if;
end $$;

-- 말머리 넓힘(같은 이름 · 옛 6개 그대로 + 러닝인증)
alter table public.posts drop constraint if exists posts_board_cat_check;
alter table public.posts add constraint posts_board_cat_check
  check (board_cat is null or board_cat in ('질문', '잡담', '훈련', '장비', '대회', '공지', '러닝인증'));

-- 본문: 1~2,000자, 러닝인증 글만 '' 도 됨. 새 제약을 먼저 넣고 옛 posts_body_check(1~2,000)를 뺌.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'posts_body_cert_check' and conrelid = 'public.posts'::regclass) then
    alter table public.posts add constraint posts_body_cert_check
      check (char_length(body) between 1 and 2000 or (body = '' and board_cat = '러닝인증'));
  end if;
end $$;
alter table public.posts drop constraint if exists posts_body_check;

create index if not exists posts_cert_author_idx on public.posts(author_id, created_at desc) where board_cat = '러닝인증';

-- 길 모양(인증 글 하나에 하나). API 0 · 글을 지우면(줄 삭제) 같이 지워짐. 넣기 · 지우기는 함수 · 트리거만.
create table if not exists runningbom_private.board_cert_routes (
  post_id uuid primary key references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  route jsonb not null check (jsonb_typeof(route) = 'object' and octet_length(route::text) <= 3072),
  created_at timestamptz not null default now()
);
create index if not exists board_cert_routes_user_idx on runningbom_private.board_cert_routes(user_id);
alter table runningbom_private.board_cert_routes enable row level security;
revoke all on runningbom_private.board_cert_routes from public, anon, authenticated;

-- 길 모양 올림 · 지움 기록(위치정보 이용 · 제공 사실 확인자료). 길 모양 · 좌표 자료는 없음. 운영만(API 0). 6개월 보관(지우기는 운영 손 · cron 없음).
-- user_id 는 계정을 지워도 남김(확인자료 · 외래 키 없음).
create table if not exists runningbom_private.board_route_log (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  post_id uuid not null,
  action text not null check (action in ('posted', 'removed_author_delete', 'removed_admin', 'removed_consent', 'removed_by_user', 'removed_row', 'removed_other')),
  at timestamptz not null default now()
);
create index if not exists board_route_log_at_idx on runningbom_private.board_route_log(at);
create index if not exists board_route_log_user_idx on runningbom_private.board_route_log(user_id, at desc);
alter table runningbom_private.board_route_log enable row level security;
revoke all on runningbom_private.board_route_log from public, anon, authenticated;

-- 2. 도우미(runningbom_private · 밖에서 못 부름) -------------------------------------------------------------------
create or replace function runningbom_private.board_cert_limit(p_key text) returns integer
language sql immutable set search_path = '' as $$
  select case p_key
    when 'per_day' then 5 when 'card_bytes' then 4096 when 'route_pts' then 120 when 'grid' then 1000
    when 'items' then 6 end
$$;

create or replace function runningbom_private.board_cats() returns text[]
language sql immutable set search_path = '' as $$
  select array['질문', '잡담', '훈련', '장비', '대회', '러닝인증', '공지']
$$;

-- 게시판 꺼짐(board_on)과 같은 규칙: 스위치 켜짐 또는 운영(미리 보기 · 읽기 · 쓰기). 꺼지면 인증 글은 어디서나 BOARD_OFF(준비 중) · 자료는 그대로.
create or replace function runningbom_private.board_cert_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('board.cert.enabled') or (auth.uid() is not null and public.is_admin());
$$;
create or replace function runningbom_private.board_cert_require_on() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not runningbom_private.board_cert_on() then perform runningbom_private.fail('BOARD_OFF', '인증 준비 중'); end if;
end $$;

-- 위치 약관(LBS) 지금 판에 동의한 상태인가. 옛 표 user_consents + (있으면) 새 표 user_consent_events 를 한 시간 줄로 보고 마지막 것.
-- 같은 시각이면 새 표가 이김(#233 consent_state_of 와 같은 규칙). 판은 consent_requirements('LBS').current_version.
create or replace function runningbom_private.board_lbs_ok(p_user uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_ver text; v_state text; v_at timestamptz; v_ver_now text; e record;
begin
  if p_user is null then return false; end if;
  select r.current_version into v_ver from public.consent_requirements r where r.consent_type = 'LBS';
  if v_ver is null then return false; end if;
  select case c.action when 'ACCEPTED' then 'accept' else 'withdraw' end, c.occurred_at, c.consent_version into v_state, v_at, v_ver_now
    from public.user_consents c where c.user_id = p_user and c.consent_type = 'LBS'
   order by c.occurred_at desc, (c.action = 'REVOKED') desc limit 1;
  if to_regclass('public.user_consent_events') is not null then
    execute 'select e.action, e.created_at, e.consent_version from public.user_consent_events e
              where e.user_id = $1 and e.consent_type = ''LBS'' order by e.created_at desc, e.id desc limit 1'
      into e using p_user;
    if e.action is not null and (v_at is null or e.created_at >= v_at) then
      v_state := e.action; v_at := e.created_at; v_ver_now := e.consent_version;
    end if;
  end if;
  return coalesce(v_state = 'accept' and v_ver_now = v_ver, false);
end $$;

-- 그 사람이 올린 길 모양 전부 지움(카드의 route 만 · 글 · 기록 카드는 그대로) → 지운 글 수. p_reason 은 기록(board_route_log) 이유.
create or replace function runningbom_private.board_strip_routes(p_user uuid, p_reason text) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform set_config('runningbom.route_reason', p_reason, true);
  delete from runningbom_private.board_cert_routes where user_id = p_user;
  get diagnostics n = row_count;
  perform set_config('runningbom.route_reason', '', true);
  return n;
end $$;

-- 위치 동의 거둠 → 길 모양 지움(늘 · 고르는 것 아님). 옛 표 REVOKED · 새 표 withdraw 둘 다.
create or replace function runningbom_private.board_lbs_withdrawn() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.consent_type = 'LBS' and upper(new.action) in ('REVOKED', 'WITHDRAW') then
    perform runningbom_private.board_strip_routes(new.user_id, 'removed_consent');
  end if;
  return null;
end $$;
drop trigger if exists board_lbs_withdrawn on public.user_consents;
create trigger board_lbs_withdrawn after insert or update of action, occurred_at on public.user_consents
  for each row execute function runningbom_private.board_lbs_withdrawn();
-- #233(user_consent_events)이 이미 들어와 있으면 거기에도. 이 파일보다 늦게 들어오면 #233 쪽에서 같은 줄을 더함(BOARD_API ⑧ 알아 둘 것).
do $$ begin
  if to_regclass('public.user_consent_events') is not null then
    execute 'drop trigger if exists board_lbs_withdrawn on public.user_consent_events';
    execute 'create trigger board_lbs_withdrawn after insert on public.user_consent_events
               for each row execute function runningbom_private.board_lbs_withdrawn()';
  end if;
end $$;

-- 날짜 "YYYY-MM-DD" 가 진짜 있는 날인가(check.ts parseDay). 범위(2000-01-01 ~ 한국 오늘 + 1일)는 board_card_clean 이 봄.
create or replace function runningbom_private.board_day_ok(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  return p ~ '^\d{4}-\d{2}-\d{2}$' and to_char(make_date(substr(p, 1, 4)::integer, substr(p, 6, 2)::integer, substr(p, 9, 2)::integer), 'YYYY-MM-DD') = p;
exception when others then
  return false;
end $$;

-- ── 카드 검사: site/lib/runcard/check.ts(PR #238 · 20-P1)와 같은 규칙 · 같은 순서 · 같은 까닭 이름 ───────────────────────────────
-- 오류 = 코드(CARD_TOO_BIG · CARD_BANNED_KEY · CARD_INVALID · ROUTE_INVALID · ROUTE_TRIM) + hint = check.ts 의 reason 글 그대로
--   (too_big · too_deep · forbidden:<이름> · v · theme · date · side · items · items[0].pace · total.sec · fields.count · fields.cadence · route.pts · route.trim …).
-- 한글 금지 이름(15 조각) · 동네 시 · 군 · 구 · 날짜 2000-01-01 ~ 한국 오늘 + 1일도 check.ts(#238 d872eee3)와 같음.
-- check.ts 에 없는 것(서버만): 막는 말(BANNED_WORD) · 연락처 가림 · 닉네임은 글쓴이 것으로 · 스위치 · 19세 · 위치 동의.

-- 좌표 · 몸 자료처럼 보이는 이름(check.ts forbiddenKey 그대로 + 한글 낱말)
create or replace function runningbom_private.board_card_key_bad(p_key text) returns boolean
language sql immutable set search_path = '' as $$
  with x as (
    select lower(regexp_replace(coalesce(p_key, ''), '[^A-Za-z0-9]+', '', 'g')) as flat,
           regexp_split_to_array(lower(regexp_replace(regexp_replace(coalesce(p_key, ''), '([a-z0-9])([A-Z])', '\1 \2', 'g'),
                                                      '([A-Z]+)([A-Z][a-z])', '\1 \2', 'g')), '[^a-z0-9]+') as tokens,
           array['lat', 'lon', 'lng', 'latitude', 'longitude', 'latlng', 'latlon', 'lnglat', 'lonlat',
                 'coord', 'coords', 'coordinate', 'coordinates', 'gps', 'gpx', 'geo', 'geojson', 'polyline',
                 'hr', 'hrm', 'bpm', 'pulse', 'heart', 'heartrate',
                 'kcal', 'cal', 'cals', 'calorie', 'calories',
                 'weight', 'kg', 'lbs', 'bmi', 'height', 'fat', 'age', 'birth', 'birthday', 'birthyear', 'dob'] as bad
  )
  select x.flat ~ '(heart|calori|kcal|weight|latitude|longitude|gpx|birth)'
      or x.tokens && x.bad or x.flat = any (x.bad)
      or coalesce(p_key, '') ~ '(심박|맥박|칼로리|열량|몸무게|체중|체지방|신장|나이|생일|위도|경도|좌표|주소|위치)'
    from x
$$;

-- 금지 이름 찾기(check.ts findForbidden: 깊이 8 넘으면 too_deep). 찾으면 까닭, 없으면 null.
create or replace function runningbom_private.board_card_find_bad(p jsonb, p_depth integer default 0) returns text
language plpgsql immutable set search_path = '' as $$
declare k text; v jsonb; r text;
begin
  if p_depth > 8 then return 'too_deep'; end if;
  if jsonb_typeof(p) = 'array' then
    for v in select e.value from jsonb_array_elements(p) e loop
      r := runningbom_private.board_card_find_bad(v, p_depth + 1);
      if r is not null then return r; end if;
    end loop;
  elsif jsonb_typeof(p) = 'object' then
    for k, v in select e.key, e.value from jsonb_each(p) e loop
      if runningbom_private.board_card_key_bad(k) then return 'forbidden:' || k; end if;
      r := runningbom_private.board_card_find_bad(v, p_depth + 1);
      if r is not null then return r; end if;
    end loop;
  end if;
  return null;
end $$;

-- JSON.stringify 와 같은 크기(UTF-8 바이트): jsonb 글에서 ": " · ", " 의 빈칸만 뺌(되풀이 없이 · 깊이와 상관없음)
create or replace function runningbom_private.board_json_bytes(p jsonb) returns integer
language sql immutable set search_path = '' as $$
  select octet_length(p::text) - coalesce((
    select sum(case jsonb_typeof(n.v)
                 when 'object' then greatest(2 * (select count(*) from jsonb_object_keys(n.v)) - 1, 0)
                 when 'array' then greatest(jsonb_array_length(n.v) - 1, 0)
                 else 0 end)::integer
      from jsonb_path_query(p, 'strict $.**') n(v)), 0)
$$;

-- 숫자인가 · 범위 안인가(check.ts isNum · inRange)
create or replace function runningbom_private.board_num_in(p jsonb, p_lo numeric, p_hi numeric, p_int boolean default false) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p) = 'number' and (p #>> '{}')::numeric between p_lo and p_hi
                  and (not p_int or (p #>> '{}')::numeric = trunc((p #>> '{}')::numeric)), false)
$$;
-- check.ts near(a, b, floor): |a − b| ≤ max(floor, 5% × |b|)
create or replace function runningbom_private.board_near(a numeric, b numeric, p_floor numeric) returns boolean
language sql immutable set search_path = '' as $$
  select abs(a - b) <= greatest(p_floor, 0.05 * abs(b))
$$;

-- 글 한 칸(check.ts text: cleanText · 1~20자 · 좌표처럼 보이는 숫자 거절) + 서버: 막는 말 → BANNED_WORD · 연락처 가림(원문은 운영만 보는 masked_originals)
create or replace function runningbom_private.board_card_text(p jsonb, p_where text, p_post uuid, p_author uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v text; r record;
begin
  if jsonb_typeof(p) is distinct from 'string' then perform runningbom_private.fail('CARD_INVALID', p_where); end if;
  v := trim(regexp_replace(regexp_replace(p #>> '{}', '[\x01-\x1f\x7f-\x9f\u2028\u2029]', ' ', 'g'),
                         '[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000\ufeff]+', ' ', 'g'));
  if v = '' or char_length(v) > 20 or v ~ '\d\.\d{4,}' then perform runningbom_private.fail('CARD_INVALID', p_where); end if;
  if runningbom_private.board_has_banned(v) then perform runningbom_private.fail('BANNED_WORD', '다시 써 주세요'); end if;
  select * into r from runningbom_private.mask_and_log('posts', coalesce(p_post::text, ''), 'card', p_author, v);
  return left(r.o_text, 20);
end $$;

-- 카드 손질(쓰기 함수 · 트리거 둘 다 이것 하나). 거절할 것은 거절하고, 모르는 이름은 버리고, 길은 스위치 · 나이로 뺌(동의 없음은 거절).
-- 판 1 모양: { v, theme, items[{kind, label, km?, sec, pace?}], total{km?, sec}, date, fields{...}, route{pts, ar, trim}?, side, faces? }
-- faces = 보일 면 ["route", "stats"] 중 겹침 없이 1개 이상(순서 뜻 없음 · 저장은 route → stats 순). 없으면 route 가 있을 때 둘 다 · 없으면 stats 만.
-- 답 faces 는 늘 route → stats 순. 길 없이 "route" 를 고른 것(실내)은 그대로 받음(check.ts 와 같음).
-- 서버가 보낸 길을 뺄 때(스위치 꺼짐 · 만 19세 미만)만 "route" 도 뺌(다 빠지면 []).
create or replace function runningbom_private.board_card_clean(p_card jsonb, p_author uuid, p_post uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_items jsonb := '[]'::jsonb; v_fields jsonb := '{}'::jsonb; v_route jsonb; v_total jsonb; v_out jsonb;
  it jsonb; f jsonb; r jsonb; v_bad text; v_at text; v_i integer := 0; v_n integer; v_ok boolean;
  v_item jsonb; v_km numeric; v_sec numeric; v_sum_sec numeric := 0; v_sum_km numeric := 0; v_has_km boolean := false;
  v_nick text; v_faces jsonb;
  v_known constant text[] := array['cadence', 'laps', 'bestKm', 'feel', 'monthKm', 'streak', 'region', 'stamp', 'nick'];
begin
  if p_card is null then return null; end if;
  if jsonb_typeof(p_card) <> 'object' then perform runningbom_private.fail('CARD_INVALID', 'not_object'); end if;
  if runningbom_private.board_json_bytes(p_card) > runningbom_private.board_cert_limit('card_bytes') then
    perform runningbom_private.fail('CARD_TOO_BIG', 'too_big');
  end if;
  v_bad := runningbom_private.board_card_find_bad(p_card);
  if v_bad = 'too_deep' then perform runningbom_private.fail('CARD_INVALID', v_bad); end if;
  if v_bad is not null then perform runningbom_private.fail('CARD_BANNED_KEY', v_bad); end if;

  if p_card -> 'v' is distinct from '1'::jsonb then perform runningbom_private.fail('CARD_INVALID', 'v'); end if;
  if jsonb_typeof(p_card -> 'theme') is distinct from 'string' or (p_card ->> 'theme') !~ '^[a-z][a-z0-9-]{0,23}$' then
    perform runningbom_private.fail('CARD_INVALID', 'theme');
  end if;
  if jsonb_typeof(p_card -> 'date') is distinct from 'string' or (p_card ->> 'date') !~ '^\d{4}-\d{2}-\d{2}$'
     or not runningbom_private.board_day_ok(p_card ->> 'date') then
    perform runningbom_private.fail('CARD_INVALID', 'date');
  end if;
  -- 2000-01-01 ~ 한국 날짜 오늘 + 1일(시간대 · 자정 넘김)
  if (p_card ->> 'date')::date not between date '2000-01-01' and (now() at time zone 'Asia/Seoul')::date + 1 then
    perform runningbom_private.fail('CARD_INVALID', 'date');
  end if;
  if (p_card -> 'side') is distinct from '"left"'::jsonb and (p_card -> 'side') is distinct from '"right"'::jsonb then
    perform runningbom_private.fail('CARD_INVALID', 'side');
  end if;
  -- 보일 면(faces): 배열 · 1개 이상 · "route" / "stats" 만 · 겹침 없음. 없으면(옛 카드) route 유무로 채움.
  if p_card ? 'faces' then
    v_faces := p_card -> 'faces';
    if jsonb_typeof(v_faces) is distinct from 'array' or jsonb_array_length(v_faces) = 0
       or exists (select 1 from jsonb_array_elements(v_faces) x where x.value not in ('"route"'::jsonb, '"stats"'::jsonb))
       or (select count(distinct x.value) from jsonb_array_elements(v_faces) x) <> jsonb_array_length(v_faces) then
      perform runningbom_private.fail('CARD_INVALID', 'faces');
    end if;
  else
    v_faces := case when p_card ? 'route' then '["route", "stats"]'::jsonb else '["stats"]'::jsonb end;
  end if;

  -- 기록 줄(1~6)
  if jsonb_typeof(p_card -> 'items') is distinct from 'array'
     or jsonb_array_length(p_card -> 'items') not between 1 and runningbom_private.board_cert_limit('items') then
    perform runningbom_private.fail('CARD_INVALID', 'items');
  end if;
  for it in select x.value from jsonb_array_elements(p_card -> 'items') x loop
    v_at := 'items[' || v_i || ']';
    if jsonb_typeof(it) <> 'object' then perform runningbom_private.fail('CARD_INVALID', v_at); end if;
    if jsonb_typeof(it -> 'kind') is distinct from 'string' or (it ->> 'kind') not in ('run', 'walk', 'walkrun', 'strength') then
      perform runningbom_private.fail('CARD_INVALID', v_at || '.kind');
    end if;
    v_item := jsonb_build_object('kind', it ->> 'kind', 'label', runningbom_private.board_card_text(it -> 'label', v_at || '.label', p_post, p_author));
    v_km := null;
    if it ? 'km' then
      if not runningbom_private.board_num_in(it -> 'km', 0, 300) then perform runningbom_private.fail('CARD_INVALID', v_at || '.km'); end if;
      v_km := (it ->> 'km')::numeric;
      v_item := v_item || jsonb_build_object('km', it -> 'km');
    end if;
    if not runningbom_private.board_num_in(it -> 'sec', 1, 172800, true) then perform runningbom_private.fail('CARD_INVALID', v_at || '.sec'); end if;
    v_sec := (it ->> 'sec')::numeric;
    v_item := v_item || jsonb_build_object('sec', it -> 'sec');
    if it ? 'pace' then
      if jsonb_typeof(it -> 'pace') is distinct from 'number' or (it ->> 'pace')::numeric <= 0 or coalesce(v_km, 0) = 0
         or not runningbom_private.board_near((it ->> 'pace')::numeric, v_sec / v_km, 1) then
        perform runningbom_private.fail('CARD_INVALID', v_at || '.pace');
      end if;
      v_item := v_item || jsonb_build_object('pace', it -> 'pace');
    end if;
    if v_km is not null then v_has_km := true; v_sum_km := v_sum_km + v_km; end if;
    v_sum_sec := v_sum_sec + v_sec;
    v_items := v_items || jsonb_build_array(v_item);
    v_i := v_i + 1;
  end loop;

  -- 합계
  if jsonb_typeof(p_card -> 'total') is distinct from 'object' then perform runningbom_private.fail('CARD_INVALID', 'total'); end if;
  if not runningbom_private.board_num_in(p_card #> '{total,sec}', 1, 172800, true)
     or not runningbom_private.board_near((p_card #>> '{total,sec}')::numeric, v_sum_sec, 1) then
    perform runningbom_private.fail('CARD_INVALID', 'total.sec');
  end if;
  v_total := jsonb_build_object('sec', p_card #> '{total,sec}');
  if p_card -> 'total' ? 'km' then
    if not runningbom_private.board_num_in(p_card #> '{total,km}', 0, 300) or not v_has_km
       or not runningbom_private.board_near((p_card #>> '{total,km}')::numeric, v_sum_km, 0.01) then
      perform runningbom_private.fail('CARD_INVALID', 'total.km');
    end if;
    v_total := v_total || jsonb_build_object('km', p_card #> '{total,km}');
  end if;

  -- 고른 칸(아는 이름만 · 6칸까지 · 모르는 이름은 버림)
  if p_card ? 'fields' then
    f := p_card -> 'fields';
    if jsonb_typeof(f) <> 'object' then perform runningbom_private.fail('CARD_INVALID', 'fields'); end if;
    if (select count(*) from unnest(v_known) k where f ? k) > 6 then perform runningbom_private.fail('CARD_INVALID', 'fields.count'); end if;
    if f ? 'cadence' then
      if not runningbom_private.board_num_in(f -> 'cadence', 100, 260) then perform runningbom_private.fail('CARD_INVALID', 'fields.cadence'); end if;
      v_fields := v_fields || jsonb_build_object('cadence', f -> 'cadence');
    end if;
    if f ? 'laps' then
      if jsonb_typeof(f -> 'laps') is distinct from 'array' or jsonb_array_length(f -> 'laps') not between 1 and 5
         or exists (select 1 from jsonb_array_elements(f -> 'laps') e where not runningbom_private.board_num_in(e.value, 100, 3600)) then
        perform runningbom_private.fail('CARD_INVALID', 'fields.laps');
      end if;
      v_fields := v_fields || jsonb_build_object('laps', f -> 'laps');
    end if;
    if f ? 'bestKm' then
      if not runningbom_private.board_num_in(f -> 'bestKm', 100, 3600) then perform runningbom_private.fail('CARD_INVALID', 'fields.bestKm'); end if;
      v_fields := v_fields || jsonb_build_object('bestKm', f -> 'bestKm');
    end if;
    if f ? 'feel' then
      if (f -> 'feel') not in ('"easy"'::jsonb, '"good"'::jsonb, '"hard"'::jsonb) then perform runningbom_private.fail('CARD_INVALID', 'fields.feel'); end if;
      v_fields := v_fields || jsonb_build_object('feel', f -> 'feel');
    end if;
    if f ? 'monthKm' then
      if not runningbom_private.board_num_in(f -> 'monthKm', 0, 5000) then perform runningbom_private.fail('CARD_INVALID', 'fields.monthKm'); end if;
      v_fields := v_fields || jsonb_build_object('monthKm', f -> 'monthKm');
    end if;
    if f ? 'streak' then
      if not runningbom_private.board_num_in(f -> 'streak', 0, 1000, true) then perform runningbom_private.fail('CARD_INVALID', 'fields.streak'); end if;
      v_fields := v_fields || jsonb_build_object('streak', f -> 'streak');
    end if;
    if f ? 'region' then
      -- 시 · 군 · 구까지(끝 글자 시/군/구 — check.ts REGION_END 와 같음). 동 · 읍 · 면 단위는 거절.
      v_fields := v_fields || jsonb_build_object('region', runningbom_private.board_card_text(f -> 'region', 'fields.region', p_post, p_author));
      if (v_fields ->> 'region') !~ '[시군구]$' then perform runningbom_private.fail('CARD_INVALID', 'fields.region'); end if;
    end if;
    if f ? 'stamp' then
      v_fields := v_fields || jsonb_build_object('stamp', runningbom_private.board_card_text(f -> 'stamp', 'fields.stamp', p_post, p_author));
    end if;
    if f ? 'nick' then
      perform runningbom_private.board_card_text(f -> 'nick', 'fields.nick', p_post, p_author);
      -- 서버만: 보낸 글 대신 글쓴이 닉네임(남의 이름 올리기 막음 · 읽을 때도 지금 닉네임으로 바꿔 줌)
      select pr.nickname into v_nick from public.profiles pr where pr.user_id = p_author;
      v_fields := v_fields || jsonb_build_object('nick', v_nick);
    end if;
  end if;

  -- 길 모양(선택): 검사는 늘(거절할 것은 거절), 저장은 스위치 켜짐 + 만 19세 이상 + 위치 동의일 때만
  if p_card ? 'route' then
    -- 길 면을 뺐는데 길 자료가 왔으면 받지 않음(길 자료는 서버에 하나도 안 옴)
    if not (v_faces ? 'route') then perform runningbom_private.fail('ROUTE_NOT_CHOSEN', 'route.face'); end if;
    r := p_card -> 'route';
    if jsonb_typeof(r) <> 'object' then perform runningbom_private.fail('ROUTE_INVALID', 'route'); end if;
    if jsonb_typeof(r -> 'pts') is distinct from 'array' or jsonb_array_length(r -> 'pts') not between 2 and runningbom_private.board_cert_limit('route_pts') then
      perform runningbom_private.fail('ROUTE_INVALID', 'route.pts');
    end if;
    select bool_and(jsonb_typeof(p.value) = 'array' and jsonb_array_length(p.value) = 2
                    and runningbom_private.board_num_in(p.value -> 0, 0, 1000, true) and runningbom_private.board_num_in(p.value -> 1, 0, 1000, true))
      into v_ok from jsonb_array_elements(r -> 'pts') p;
    if not coalesce(v_ok, false) then perform runningbom_private.fail('ROUTE_INVALID', 'route.pts'); end if;
    if not runningbom_private.board_num_in(r -> 'ar', 0.01, 100) then perform runningbom_private.fail('ROUTE_INVALID', 'route.ar'); end if;
    -- 게시판: trim 은 200 · 500 · 1000 만(0 = 끔 · 그 밖의 값은 거절) — check.ts { board: true }
    if (r -> 'trim') is null or (r -> 'trim') not in ('200'::jsonb, '500'::jsonb, '1000'::jsonb) then
      perform runningbom_private.fail('ROUTE_TRIM', 'route.trim');
    end if;
    if runningbom_private.flag_on('board.cert.route') and runningbom_private.meet_age_ok_for(p_author) then
      if not runningbom_private.board_lbs_ok(p_author) then
        perform runningbom_private.fail('ROUTE_CONSENT_REQUIRED', '위치 약관 동의가 있어야 길 모양을 올려요');
      end if;
      v_route := jsonb_build_object('pts', r -> 'pts', 'ar', r -> 'ar', 'trim', r -> 'trim');
    end if;
  end if;

  v_out := jsonb_build_object('v', 1, 'theme', p_card -> 'theme', 'items', v_items, 'total', v_total, 'date', p_card -> 'date',
                              'fields', v_fields, 'side', p_card -> 'side',
                              'faces', (case when v_faces ? 'route' and (v_route is not null or not (p_card ? 'route')) then '["route"]'::jsonb else '[]'::jsonb end)
                                       || (case when v_faces ? 'stats' then '["stats"]'::jsonb else '[]'::jsonb end));
  if v_route is not null then v_out := v_out || jsonb_build_object('route', v_route); end if;
  return v_out;
end $$;

-- 길을 뺀 카드: route 칸을 지우고 faces 에서 "route" 를 뺌(남는 게 없으면 []). 서버가 길을 지우는 모든 길에서 이것 하나.
create or replace function runningbom_private.board_card_noroute(p_card jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when p_card is null then null
              when jsonb_typeof(p_card -> 'faces') = 'array' then
                (p_card - 'route') || jsonb_build_object('faces', coalesce(
                  (select jsonb_agg(x.value order by x.n) from jsonb_array_elements(p_card -> 'faces') with ordinality x(value, n)
                    where x.value <> '"route"'::jsonb), '[]'::jsonb))
              else p_card - 'route' end
$$;

-- 읽을 때: 길(p_route)은 회원 · 길 스위치 켜짐 · 차단 사이 아님(어느 쪽이든) · 글쓴이 LBS 동의 있음일 때만 붙임 · 닉네임 칸은 지금 닉네임으로
-- 저장된 길을 이 사람에게 안 붙이면 faces 에서도 "route" 뺌. 저장된 길이 없는 글(실내 등)은 faces 그대로.
-- 손님 + 길 스위치 켜짐 + 글쓴이 동의 있음 = 길 자료 0 · faces 의 "route" 는 남기고 routeLocked: true(잠긴 길 칸 · [가입하고 보기]). 답에만 있는 이름(받을 때는 모르는 이름으로 버림).
create or replace function runningbom_private.board_card_view(p_card jsonb, p_nick text, p_author uuid, p_route jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when p_card is null then null else
    (case when p_route is null then p_card - 'route'
          when not runningbom_private.flag_on('board.cert.route') or not runningbom_private.board_lbs_ok(p_author) then runningbom_private.board_card_noroute(p_card)
          when auth.uid() is null then (p_card - 'route') || jsonb_build_object('routeLocked', true)
          when not public.can_view_user(p_author) then runningbom_private.board_card_noroute(p_card)
          else (p_card - 'route') || jsonb_build_object('route', p_route) end)
    || case when p_card -> 'fields' ? 'nick' then jsonb_build_object('fields', (p_card -> 'fields') || jsonb_build_object('nick', p_nick)) else '{}'::jsonb end
  end
$$;

-- board_rows + card(줄 순서 그대로)
create or replace function runningbom_private.board_card_rows(p_ids uuid[], p_pinned boolean)
returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean, card jsonb
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.cat, r.title, r.author_id, r.author_nickname, r.author_color, r.author_level,
         r.created_at, r.edited_at, r.up_count, r.comment_count, r.best_at, r.pinned, r.recommended, r.mine, r.link_ok,
         runningbom_private.board_card_view(p.card, r.author_nickname, p.author_id, rt.route)
    from runningbom_private.board_rows(p_ids, p_pinned) with ordinality r
    join public.posts p on p.id = r.id
    left join runningbom_private.board_cert_routes rt on rt.post_id = p.id
   order by r.ordinality;
$$;

-- 3. 지키미(트리거) -------------------------------------------------------------------------------------------
-- 3-1. 카드는 어느 길(함수 · 직접 쓰기)로 와도 같은 손질. 러닝인증 글로 들어오기 · 나가기는 회원이면 스위치 확인 · 직접 옮기기 막음.
create or replace function runningbom_private.board_cert_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_card jsonb;
begin
  if tg_op = 'INSERT' then
    if new.board_cat = '러닝인증' and auth.uid() is not null and not runningbom_private.board_cert_on() then
      perform runningbom_private.fail('BOARD_OFF', '인증 준비 중');
    end if;
  elsif new.board_cat is distinct from old.board_cat and '러닝인증' in (coalesce(new.board_cat, ''), coalesce(old.board_cat, '')) and auth.uid() is not null then
    perform runningbom_private.fail('INVALID_INPUT', '인증 글 말머리는 바꿀 수 없어요');
  end if;
  if new.card is not null and (tg_op = 'INSERT' or new.card is distinct from old.card) then
    if new.board_cat is distinct from '러닝인증' then perform runningbom_private.fail('INVALID_INPUT', '카드는 인증 글만'); end if;
    -- 길은 posts 에 두지 않음(인증 글 함수가 board_cert_routes 에 따로 넣음). 다른 길로 온 route 는 검사만 하고 버림.
    if tg_op = 'INSERT' and current_setting('runningbom.cert_card', true) = new.id::text then
      new.card := new.card - 'route';   -- 인증 글 함수가 방금 손질한 카드(길 줄은 바로 뒤에 넣음 · faces 그대로)
    elsif tg_op = 'UPDATE' and old.card is not null and new.card = runningbom_private.board_card_noroute(old.card)
          and not exists (select 1 from runningbom_private.board_cert_routes c where c.post_id = new.id) then
      null;                              -- 서버가 길을 지운 뒤 faces 에서 "route" 만 뺌
    else
      -- 이 길로 온 route 는 버림 → 그 글에 저장된 길이 없으면 faces 에서도 "route" 뺌. route 를 안 보냈으면 faces 그대로.
      v_card := runningbom_private.board_card_clean(new.card, new.author_id, new.id);
      new.card := case when v_card ? 'route' and not exists (select 1 from runningbom_private.board_cert_routes c where c.post_id = new.id)
                       then runningbom_private.board_card_noroute(v_card) else v_card - 'route' end;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists board_cert_guard on public.posts;
create trigger board_cert_guard before insert or update of card, board_cat on public.posts
  for each row execute function runningbom_private.board_cert_guard();

-- 3-2. 글쓴이가 지우면(AUTHOR_DELETED) 카드 · 길 모양 전부 · 운영이 지우면(REMOVED) 길 모양을 바로 지움. 신고 가림(QUARANTINED)은 되돌릴 수 있어 남김.
create or replace function runningbom_private.board_cert_clear() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('runningbom.route_reason', case when new.status = 'AUTHOR_DELETED' then 'removed_author_delete' else 'removed_admin' end, true);
  delete from runningbom_private.board_cert_routes where post_id = new.id;
  perform set_config('runningbom.route_reason', '', true);
  if new.status = 'AUTHOR_DELETED' then new.card := null; else new.card := runningbom_private.board_card_noroute(new.card); end if;
  return new;
end $$;
drop trigger if exists board_cert_clear on public.posts;
create trigger board_cert_clear before update of status on public.posts
  for each row when (new.board_cat = '러닝인증' and new.status in ('AUTHOR_DELETED', 'REMOVED') and old.status is distinct from new.status)
  execute function runningbom_private.board_cert_clear();

-- 3-2b. 길 모양 올림 · 지움 기록(모양 자료 없이 누가 · 어느 글 · 무엇 · 때). 이유는 지우는 쪽이 runningbom.route_reason 으로 알려 줌 · 없으면 줄 삭제(계정 · 글 줄 지움).
create or replace function runningbom_private.board_route_log_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_reason text := nullif(current_setting('runningbom.route_reason', true), '');
begin
  if tg_op = 'INSERT' then
    insert into runningbom_private.board_route_log(user_id, post_id, action) values (new.user_id, new.post_id, 'posted');
  else
    insert into runningbom_private.board_route_log(user_id, post_id, action)
    values (old.user_id, old.post_id, case when v_reason in ('removed_author_delete', 'removed_admin', 'removed_consent', 'removed_by_user') then v_reason else 'removed_row' end);
    -- 길이 지워지면 저장된 카드 faces 에서도 "route" 를 뺌. 글 지움(작성자 · 운영)은 board_cert_clear 가 같은 줄에서 이미 함.
    if v_reason is distinct from 'removed_author_delete' and v_reason is distinct from 'removed_admin' then
      update public.posts set card = runningbom_private.board_card_noroute(card)
       where id = old.post_id and card -> 'faces' ? 'route';
    end if;
  end if;
  return null;
end $$;
drop trigger if exists board_route_log on runningbom_private.board_cert_routes;
create trigger board_route_log after insert or delete on runningbom_private.board_cert_routes
  for each row execute function runningbom_private.board_route_log_write();

-- 3-2c. 인증 스위치가 꺼져 있으면 인증 글에 댓글 · 답글 · 추천(reactions)을 못 닮(어느 길이든 · 운영도 · 게시판 꺼짐과 같은 BOARD_OFF).
--   BEFORE 라서 줄이 안 생김 → 알림 트리거(댓글 insert 뒤)도 안 돎. 글 지움에 따른 댓글 상태 바꾸기 · 추천 취소(delete)는 막지 않음.
create or replace function runningbom_private.board_cert_lock() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not runningbom_private.flag_on('board.cert.enabled')
     and exists (select 1 from public.posts p where p.id = new.post_id and p.board_cat = '러닝인증') then
    perform runningbom_private.fail('BOARD_OFF', '인증 준비 중');
  end if;
  return new;
end $$;
drop trigger if exists board_cert_lock on public.comments;
create trigger board_cert_lock before insert or update of body, parent_id, post_id on public.comments
  for each row execute function runningbom_private.board_cert_lock();
drop trigger if exists board_cert_lock on public.reactions;
create trigger board_cert_lock before insert or update on public.reactions
  for each row execute function runningbom_private.board_cert_lock();

-- 3-2d. 댓글 목록 — ⑲ 원문 그대로 + 인증 글이면 인증 스위치 확인(꺼지면 BOARD_OFF · 준비 중)
create or replace function public.list_board_comments(
  p_post_id uuid, p_after timestamptz default null, p_after_id uuid default null, p_limit integer default 50
) returns table (
  id uuid, post_id uuid, parent_id uuid, author_id uuid, author_nickname text, author_color text, author_level integer,
  body text, created_at timestamptz, edited_at timestamptz, deleted boolean, is_post_author boolean, mine boolean, link_ok boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare v_author uuid; v_lim integer;
        v_min_id constant uuid := '00000000-0000-0000-0000-000000000000';
begin
  perform runningbom_private.board_require_on();
  if exists (select 1 from public.posts p where p.id = p_post_id and p.board_cat = '러닝인증') then
    perform runningbom_private.board_cert_require_on();
  end if;
  select p.author_id into v_author from public.posts p
   where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE' and runningbom_private.board_seen(p.author_id, 'POST', p.id);
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('comments_page')), 1), runningbom_private.board_limit('comments_page_max'));
  return query
  with roots as (
    select c.id as rid, c.created_at as rat,
           (c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id)) as shown
      from public.comments c
     where c.post_id = p_post_id and c.parent_id is null
       and (p_after is null or (c.created_at, c.id) > (p_after, coalesce(p_after_id, v_min_id)))
       and ((c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id))
            or exists (select 1 from public.comments x where x.parent_id = c.id and x.status = 'ACTIVE'
                         and runningbom_private.board_seen(x.author_id, 'COMMENT', x.id)))
     order by c.created_at, c.id
     limit v_lim
  ), lines as (
    select r.rid, r.rat, 0 as lvl, c.*, r.shown from roots r join public.comments c on c.id = r.rid
    union all
    select r.rid, r.rat, 1 as lvl, c.*, true from roots r join public.comments c on c.parent_id = r.rid
     where c.status = 'ACTIVE' and runningbom_private.board_seen(c.author_id, 'COMMENT', c.id)
  )
  select l.id, l.post_id, l.parent_id,
         case when not l.shown or auth.uid() is null then null else l.author_id end,
         case when l.shown then pr.nickname end, case when l.shown then pr.avatar_color end,
         case when l.shown then runningbom_private.level_for(l.author_id) end,
         case when l.shown then l.body end, l.created_at, l.edited_at, not l.shown,
         l.shown and l.author_id = v_author, l.shown and coalesce(l.author_id = auth.uid(), false),
         l.shown and runningbom_private.board_link_ok(l.author_id, l.created_at)
    from lines l left join public.profiles pr on pr.user_id = l.author_id
   order by l.rat, l.rid, l.lvl, l.created_at, l.id;
end $$;

-- 3-2e. 표를 바로 읽기(PostgREST /posts · 손님 · 회원): 인증 스위치가 꺼지면 러닝인증 줄은 안 나옴(RESTRICTIVE = 다른 읽기 정책과 AND).
--   ⑲ posts_board_switch_gate(20261212181000 · 게시판 스위치)와 같은 꼴. 피드 · 다른 말머리 줄은 그대로 통과 · 운영은 미리 보기(board_cert_on 과 같음).
--   함수(security definer)는 표 주인으로 읽어서 이 정책과 상관없음 — 함수 쪽 규칙은 board_cert_require_on.
create or replace function runningbom_private.posts_cert_gate_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('board.cert.enabled') or (auth.uid() is not null and public.is_admin());
$$;
revoke all on function runningbom_private.posts_cert_gate_open() from public, anon, authenticated;
grant execute on function runningbom_private.posts_cert_gate_open() to anon, authenticated;
drop policy if exists posts_cert_switch_gate on public.posts;
create policy posts_cert_switch_gate on public.posts
  as restrictive for select to anon, authenticated
  using (board_cat is distinct from '러닝인증' or (select runningbom_private.posts_cert_gate_open()));

-- 3-3. 도배 막기(2026-10 member_chat_automation 원문) — "1시간 안 같은 본문"이 빈 본문('', 러닝인증 글만 가능)은 건너뜀. 나머지 그대로.
create or replace function runningbom_private.guard_social_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor uuid; n integer; content text;
begin
 if tg_table_name='chat_messages' then actor:=new.sender_id;else actor:=new.author_id;end if;
 if actor is distinct from auth.uid() or not runningbom_private.member_can_write() or not exists(select 1 from public.member_handles where user_id=actor) then raise exception 'verified sign-in and member handle required';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
 content:=trim(new.body);
 if tg_table_name='chat_messages' then
  select count(*) into n from public.chat_messages where sender_id=actor and created_at>now()-interval '30 seconds';
  if n>=6 then raise exception '메시지를 잠시 쉬었다 보내 주세요.';end if;
  if exists(select 1 from public.chat_messages where sender_id=actor and body=content and created_at>now()-interval '5 minutes') then raise exception '같은 내용을 반복해서 보낼 수 없어요.';end if;
 elsif tg_table_name='posts' then
  select count(*) into n from public.posts where author_id=actor and created_at>now()-interval '1 minute';
  if n>=3 then raise exception '글을 잠시 쉬었다 올려 주세요.';end if;
  if content<>'' and exists(select 1 from public.posts where author_id=actor and body=content and created_at>now()-interval '1 hour') then raise exception '같은 글이 이미 올라와 있어요.';end if;
 else
  select count(*) into n from public.comments where author_id=actor and created_at>now()-interval '1 minute';
  if n>=10 then raise exception '댓글을 잠시 쉬었다 남겨 주세요.';end if;
 end if;
 new.body:=content;
 return new;
end;$$;

-- 4. 읽기(손님도) — ⑲ 원문 그대로 + 러닝인증(스위치 꺼짐이면 목록 · 찾기에서 빠짐) + 줄 끝 card ---------------------------
drop function if exists public.list_board(text, text, timestamptz, uuid, integer);
create function public.list_board(
  p_cat text default null, p_tab text default 'latest', p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean, card jsonb
)
language plpgsql stable security definer set search_path = '' as $$
declare v_tab text := coalesce(p_tab, 'latest'); v_lim integer; v_ids uuid[]; v_cert boolean := runningbom_private.board_cert_on();
        v_max_id constant uuid := 'ffffffff-ffff-ffff-ffff-ffffffffffff';
begin
  perform runningbom_private.board_require_on();
  if v_tab not in ('latest', 'best') or (p_cat is not null and not (p_cat = any (runningbom_private.board_cats()))) then
    perform runningbom_private.fail('INVALID_INPUT', '보기 확인');
  end if;
  if p_cat = '러닝인증' and not v_cert then perform runningbom_private.fail('BOARD_OFF', '인증 준비 중'); end if;
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('page')), 1), runningbom_private.board_limit('page_max'));
  if v_tab = 'latest' and p_cat is null and p_before is null then
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.created_at as at from public.posts p
       where p.board_cat = '공지' and p.status = 'ACTIVE' and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.created_at desc, p.id desc limit 2) x;
    return query select * from runningbom_private.board_card_rows(v_ids, true);
  end if;
  if v_tab = 'best' then
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.best_at as at from public.posts p
       where p.best_at is not null and p.board_cat is not null and p.status = 'ACTIVE'
         and (p_cat is null or p.board_cat = p_cat)
         and (v_cert or p.board_cat <> '러닝인증')
         and (p_before is null or (p.best_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
         and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.best_at desc, p.id desc limit v_lim) x;
  else
    select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
      select p.id as pid, p.created_at as at from public.posts p
       where p.board_cat is not null and p.status = 'ACTIVE'
         and (case when p_cat is null then p.board_cat <> '공지' else p.board_cat = p_cat end)
         and (v_cert or p.board_cat <> '러닝인증')
         and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
         and runningbom_private.board_seen(p.author_id, 'POST', p.id)
       order by p.created_at desc, p.id desc limit v_lim) x;
  end if;
  return query select * from runningbom_private.board_card_rows(v_ids, false);
end $$;

drop function if exists public.search_board(text, text, timestamptz, uuid, integer);
create function public.search_board(
  p_query text, p_cat text default null, p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, cat text, title text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  pinned boolean, recommended boolean, mine boolean, link_ok boolean, card jsonb
)
language plpgsql stable security definer set search_path = '' as $$
declare v_q text := regexp_replace(trim(coalesce(p_query, '')), '\s+', ' ', 'g'); v_lim integer; v_ids uuid[]; v_like text;
        v_cert boolean := runningbom_private.board_cert_on();
        v_max_id constant uuid := 'ffffffff-ffff-ffff-ffff-ffffffffffff';
begin
  perform runningbom_private.board_require_on();
  if char_length(v_q) < 2 then perform runningbom_private.fail('SEARCH_TOO_SHORT', '두 글자부터'); end if;
  if char_length(v_q) > 40 or (p_cat is not null and not (p_cat = any (runningbom_private.board_cats()))) then
    perform runningbom_private.fail('INVALID_INPUT', '찾는 말 확인');
  end if;
  if p_cat = '러닝인증' and not v_cert then perform runningbom_private.fail('BOARD_OFF', '인증 준비 중'); end if;
  v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  v_lim := least(greatest(coalesce(p_limit, runningbom_private.board_limit('page')), 1), runningbom_private.board_limit('page_max'));
  select array_agg(x.pid order by x.at desc, x.pid desc) into v_ids from (
    select p.id as pid, p.created_at as at from public.posts p
     where p.board_cat is not null and p.status = 'ACTIVE'
       and (p_cat is null or p.board_cat = p_cat)
       and (v_cert or p.board_cat <> '러닝인증')
       and p.title ilike v_like
       and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, v_max_id)))
       and runningbom_private.board_seen(p.author_id, 'POST', p.id)
     order by p.created_at desc, p.id desc limit v_lim) x;
  return query select * from runningbom_private.board_card_rows(v_ids, false);
end $$;

-- 글 하나 — ⑲ 그대로 + 줄 끝 card(손님 · 길 꺼짐이면 route 없음). 인증 스위치가 꺼지면 인증 글은 주소로 들어와도 BOARD_OFF(준비 중 · 게시판 꺼짐과 같음).
drop function if exists public.get_board_post(uuid);
create function public.get_board_post(p_post_id uuid)
returns table (
  id uuid, cat text, title text, body text, author_id uuid, author_nickname text, author_color text, author_level integer,
  created_at timestamptz, edited_at timestamptz, up_count integer, comment_count integer, best_at timestamptz,
  recommended boolean, mine boolean, link_ok boolean, card jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.board_require_on();
  if not exists (select 1 from public.posts p where p.id = p_post_id and p.board_cat is not null and p.status = 'ACTIVE'
                   and runningbom_private.board_seen(p.author_id, 'POST', p.id)) then
    perform runningbom_private.fail('NOT_FOUND', '글 없음');
  end if;
  if exists (select 1 from public.posts p where p.id = p_post_id and p.board_cat = '러닝인증') then
    perform runningbom_private.board_cert_require_on();
  end if;
  return query
  select r.id, r.cat, r.title, p.body, r.author_id, r.author_nickname, r.author_color, r.author_level,
         r.created_at, r.edited_at, r.up_count, r.comment_count, r.best_at, r.recommended, r.mine, r.link_ok, r.card
    from runningbom_private.board_card_rows(array[p_post_id], false) r
    join public.posts p on p.id = r.id;
end $$;

-- 말머리 목록(서버가 내줌 · 쓰기 칩 순서). 인증은 스위치가 켜졌을 때만 · 공지 쓰기는 운영만.
create or replace function public.board_categories()
returns table (cat text, chip text, can_write boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_member boolean := auth.uid() is not null; v_admin boolean := auth.uid() is not null and public.is_admin();
begin
  perform runningbom_private.board_require_on();
  return query
  select c.cat, c.chip, case when c.cat = '공지' then v_admin else v_member end
    from (values (1, '질문', '질문'), (2, '잡담', '잡담'), (3, '훈련', '훈련'), (4, '장비', '장비'), (5, '대회', '대회'),
                 (6, '러닝인증', '인증'), (7, '공지', '공지')) c(ord, cat, chip)
   where c.cat <> '러닝인증' or runningbom_private.board_cert_on()
   order by c.ord;
end $$;

-- 5. 쓰기(회원) ---------------------------------------------------------------------------------------------
-- 인증 글 올리기 → { id, masked, warning, route }  route = 'kept' | 'off'(스위치 꺼짐) | 'age'(만 19세 미만) | null(길 없음)
-- 본문 0~2,000자(카드가 있으면 0자 됨) · 하루 5개 · 게시판 한도(1분 1개 · 하루 10개 · 새 계정 2개) 그대로 같이 셈.
create or replace function public.create_board_cert_post(p_title text, p_body text default '', p_card jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_title text := regexp_replace(trim(coalesce(p_title, '')), '\s+', ' ', 'g'); v_body text := trim(coalesce(p_body, ''));
        v_id uuid := gen_random_uuid(); v_saved text; v_saved_title text; v_card jsonb; v_shape jsonb; v_route text; r record; n integer;
begin
  perform runningbom_private.board_require_on();
  perform runningbom_private.board_cert_require_on();
  v_uid := runningbom_private.require_feed_writer();
  if char_length(v_title) not between 2 and 60 or char_length(v_body) > 2000 or (v_body = '' and (p_card is null or jsonb_typeof(p_card) = 'null')) then
    perform runningbom_private.fail('INVALID_INPUT', '제목 2~60자 · 본문 2,000자까지(카드가 없으면 본문 필요)');
  end if;
  perform runningbom_private.board_check_text(v_title, nullif(v_body, ''));
  v_card := runningbom_private.board_card_clean(p_card, v_uid, v_id);   -- 거절은 여기서(쓰기 전에)
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 1));
  select count(*) into n from public.posts where author_id = v_uid and board_cat is not null and created_at > now() - interval '1 minute';
  if n >= runningbom_private.board_limit('post_per_min') then perform runningbom_private.fail('POST_RATE_LIMIT', '1분에 글 1개'); end if;
  select count(*) into n from public.posts where author_id = v_uid and board_cat is not null and created_at > now() - interval '1 day';
  if runningbom_private.board_is_new(v_uid) and n >= runningbom_private.board_limit('new_post_per_day') then
    perform runningbom_private.fail('NEW_ACCOUNT_LIMIT', '가입 7일 안에는 하루 글 2개까지');
  end if;
  if n >= runningbom_private.board_limit('post_per_day') then perform runningbom_private.fail('POST_RATE_LIMIT', '오늘은 글을 더 올릴 수 없어요'); end if;
  select count(*) into n from public.posts where author_id = v_uid and board_cat = '러닝인증' and created_at > now() - interval '1 day';
  if n >= runningbom_private.board_cert_limit('per_day') then perform runningbom_private.fail('CERT_RATE_LIMIT', '인증 글은 하루 5개까지'); end if;
  if v_body <> '' and exists (select 1 from public.posts where author_id = v_uid and body = v_body and created_at > now() - interval '1 hour') then
    perform runningbom_private.fail('POST_DUPLICATE', '같은 글이 이미 있어요');
  end if;
  select * into r from runningbom_private.mask_and_log('posts', v_id::text, 'title', v_uid, v_title);
  v_saved_title := r.o_text;
  if char_length(v_saved_title) not between 2 and 60 then v_saved_title := left(rpad(v_saved_title, 2, '*'), 60); end if;
  v_shape := v_card -> 'route';
  perform set_config('runningbom.cert_card', v_id::text, true);
  insert into public.posts(id, author_id, kind, body, visibility, board_cat, title, card)
  values (v_id, v_uid, 'GENERAL', v_body, 'PUBLIC', '러닝인증', v_saved_title, v_card - 'route')
  returning body into v_saved;
  perform set_config('runningbom.cert_card', '', true);
  if v_shape is not null then
    insert into runningbom_private.board_cert_routes(post_id, user_id, route) values (v_id, v_uid, v_shape);
  end if;
  v_route := case when p_card -> 'route' is null or jsonb_typeof(p_card -> 'route') = 'null' then null
                  when v_shape is not null then 'kept'
                  when not runningbom_private.flag_on('board.cert.route') then 'off'
                  else 'age' end;
  return jsonb_build_object('id', v_id, 'masked', v_saved is distinct from v_body or v_saved_title is distinct from v_title,
                            'warning', case when v_saved is distinct from v_body or v_saved_title is distinct from v_title then '연락처는 톡방 안에서만' end,
                            'route', v_route);
end $$;

-- 내 인증 글 고치기(제목 · 본문 — 빈 값은 그대로 · p_drop_route = 길 모양만 빼기). 카드 숫자는 못 고침 → { id, masked, warning }
create or replace function public.update_board_cert_post(p_post_id uuid, p_title text default null, p_body text default null, p_drop_route boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v record; v_title text; v_body text; v_saved text; v_saved_title text; r record;
begin
  perform runningbom_private.board_require_on();
  perform runningbom_private.board_cert_require_on();
  v_uid := runningbom_private.require_feed_writer();
  select p.title, p.body, p.card into v from public.posts p
   where p.id = p_post_id and p.author_id = v_uid and p.board_cat = '러닝인증' and p.status = 'ACTIVE' for update;
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  v_title := case when p_title is null then v.title else regexp_replace(trim(p_title), '\s+', ' ', 'g') end;
  v_body := case when p_body is null then v.body else trim(p_body) end;
  if char_length(v_title) not between 2 and 60 or char_length(v_body) > 2000 or (v_body = '' and v.card is null) then
    perform runningbom_private.fail('INVALID_INPUT', '제목 2~60자 · 본문 2,000자까지(카드가 없으면 본문 필요)');
  end if;
  perform runningbom_private.board_check_text(v_title, nullif(v_body, ''));
  v_saved_title := v_title;
  if v_title is distinct from v.title then
    select * into r from runningbom_private.mask_and_log('posts', p_post_id::text, 'title', v_uid, v_title);
    v_saved_title := r.o_text;
    if char_length(v_saved_title) not between 2 and 60 then v_saved_title := left(rpad(v_saved_title, 2, '*'), 60); end if;
  end if;
  if coalesce(p_drop_route, false) then
    perform set_config('runningbom.route_reason', 'removed_by_user', true);
    delete from runningbom_private.board_cert_routes where post_id = p_post_id;
    perform set_config('runningbom.route_reason', '', true);
  end if;
  update public.posts set title = v_saved_title, body = v_body, edited_at = now()
   where id = p_post_id returning body into v_saved;
  return jsonb_build_object('id', p_post_id, 'masked', v_saved is distinct from v_body or v_saved_title is distinct from v_title,
                            'warning', case when v_saved is distinct from v_body or v_saved_title is distinct from v_title then '연락처는 톡방 안에서만' end);
end $$;

-- 내가 올린 길 모양 전부 지우기(설정 · 내 글에서). 스위치 · 제재와 상관없이 됨 → { dropped }. 위치 동의 거둠은 서버가 저절로 지움(트리거).
create or replace function public.drop_my_board_routes() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return jsonb_build_object('dropped', runningbom_private.board_strip_routes(v_uid, 'removed_by_user'));
end $$;

-- 길 모양을 올릴 수 있나(처음 한 번 안내 시트 · 글쓰기 카드) → { ok, reason: null | 'off' | 'age' | 'consent' }
create or replace function public.board_cert_route_ok() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_reason text;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  v_reason := case when not runningbom_private.flag_on('board.cert.route') then 'off'
                   when not runningbom_private.meet_age_ok_for(v_uid) then 'age'
                   when not runningbom_private.board_lbs_ok(v_uid) then 'consent' end;
  return jsonb_build_object('ok', v_reason is null, 'reason', v_reason);
end $$;

-- 6. 권한 -------------------------------------------------------------------------------------------------
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, n.nspname as ns, p.proname as name
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where (n.nspname = 'runningbom_private' and p.proname in ('board_cert_limit', 'board_cats', 'board_cert_on', 'board_cert_require_on', 'board_cert_lock', 'board_card_key_bad', 'board_card_find_bad',
              'board_json_bytes', 'board_num_in', 'board_near', 'board_day_ok', 'board_card_text', 'board_card_clean', 'board_card_noroute', 'board_card_view', 'board_card_rows', 'board_cert_guard', 'board_cert_clear',
              'board_lbs_ok', 'board_strip_routes', 'board_lbs_withdrawn', 'board_route_log_write'))
        or (n.nspname = 'public' and p.proname in ('list_board', 'search_board', 'get_board_post', 'board_categories', 'create_board_cert_post',
              'update_board_cert_post', 'drop_my_board_routes', 'board_cert_route_ok'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.ns = 'public' then
      execute format('grant execute on function %s to authenticated', f.sig);
      if f.name in ('list_board', 'search_board', 'get_board_post', 'board_categories') then
        execute format('grant execute on function %s to anon', f.sig);          -- 읽기 · 말머리 목록은 손님도
      end if;
    end if;
  end loop;
end $$;

commit;
