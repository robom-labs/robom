-- v2s(대개편 v2 · 13 서버 2차 나머지) 알림 바탕(웹 푸시 + 안드로이드 앱 FCM) — 보내기는 아직 안 함
--
-- 더하는 것(전부 새 표 · 새 함수 · 있는 표는 안 바꿈):
--   1. runningbom_private.push_subscriptions — 브라우저 웹 푸시 구독(endpoint · p256dh · auth). 키는 브라우저가 주는 값.
--      서버 비밀키(VAPID private)는 이 저장소 · DB 어디에도 두지 않음(보내는 쪽 Edge Function 의 Supabase secret 으로만, 나중에).
--      endpoint 는 알려진 푸시 서비스 주소만(구글 FCM · 모질라 · 애플 · 윈도우) — 보내는 쪽이 아무 주소나 부르지 않게.
--      구독 정보(키)는 어떤 함수도 돌려주지 않음.
--   2. runningbom_private.notify_prefs — 회원 알림 고르기 5가지(좋은 시간 · 대회 접수 시작 · 정모 전날 · 내 동네 새 정모 · 프리미엄 오픈), 기본 모두 꺼짐.
--      손님(로그인 안 함)은 프리미엄 오픈만(구독 줄의 guest_topics) — 나머지는 동네 · 내 대회 · 내 정모 같은 계정 자료가 있어야 고를 수 있음.
--   3. 함수(사이트가 부름): push_subscribe · push_unsubscribe(손님도) · get_notify_prefs · set_notify_prefs(회원만).
--   4. runningbom_private.push_outbox — 보낼 줄. 쌓는 함수(push_enqueue_*)는 스위치 notify.web_push_enqueue(기본 꺼짐)일 때 아무것도 안 함.
--      내 동네 새 정모만 정모가 생길 때 트리거로 부름(꺼져 있으면 바로 끝 · 오류가 나도 정모 만들기는 그대로). 나머지는 부르는 곳 없음(cron 없음).
--   6. runningbom_private.app_push_devices — 안드로이드 로봄 앱 기기(FCM 등록 토큰 = 기기가 주는 값). 회원만 · 10대까지.
--      FCM 서버 키(서비스 계정)는 이 저장소 · DB 어디에도 두지 않음(보내는 쪽의 Supabase secret 으로만, 나중에).
--      알림 고르기는 웹 · 앱이 같은 notify_prefs 를 씀. 보낼 줄은 channel('web' | 'app') 칸으로 둘 다 쌓음.
--      앱 줄 쌓기는 따로 스위치 notify.app_push_enqueue(기본 꺼짐) — 웹 · 앱 보내는 쪽이 따로 생길 수 있어서.
--      함수: app_push_register · app_push_unregister(회원만).
--   5. 정리 함수 push_cleanup — 스위치 notify.web_push_cleanup(기본 꺼짐) · 기간 값 빈 칸 → 아무것도 안 지움. cron 없음.
-- 되돌리기: supabase/rollback/20261211100100_v2s_web_push_down.sql
begin;

-- 0. 스위치(기본 꺼짐 · 기간 빈 값) ---------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('notify.web_push_enqueue', false, '{"note":"켜면 웹 푸시 보낼 줄(push_outbox channel web)을 쌓음. 보내는 쪽(Edge Function)이 생긴 뒤에 켬"}'),
  ('notify.app_push_enqueue', false, '{"note":"켜면 앱(FCM) 보낼 줄(push_outbox channel app)을 쌓음. 앱 보내는 쪽이 생긴 뒤에 켬"}'),
  ('notify.web_push_cleanup', false,
   '{"outbox_days":null,"stale_days":null,"fail_limit":null,"batch":5000,"note":"켜고 값을 넣어야 지움: 보낸 줄 outbox_days(7 이상) · 안 쓰는 구독/앱 기기 stale_days(30 이상) · 실패 fail_limit(3 이상)번"}')
on conflict (key) do nothing;

-- 1. 구독 -----------------------------------------------------------------------------------------------------
create or replace function runningbom_private.push_endpoint_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is not null and char_length(p) between 30 and 1000 and p !~ '\s'
     and p ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^\s]+$'
$$;
revoke all on function runningbom_private.push_endpoint_ok(text) from public, anon, authenticated;

create table if not exists runningbom_private.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,              -- 빈 값 = 손님
  endpoint text not null unique check (char_length(endpoint) between 30 and 1000 and endpoint !~ '\s'      -- push_endpoint_ok 와 같은 규칙(되돌리기 때 함수만 지울 수 있게 글로 씀)
    and endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[^\s]+$'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}={0,2}$'),  -- 브라우저 공개키(65바이트, base64url)
  auth_key text not null check (auth_key ~ '^[A-Za-z0-9_-]{16,32}={0,2}$'),
  guest_topics text[] not null default '{}' check (guest_topics <@ array['premium_open']::text[]),
  user_agent text check (user_agent is null or char_length(user_agent) <= 120),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  fail_count smallint not null default 0 check (fail_count between 0 and 1000),
  disabled_at timestamptz
);
create index if not exists push_subscriptions_user_idx on runningbom_private.push_subscriptions(user_id) where user_id is not null;
create index if not exists push_subscriptions_guest_idx on runningbom_private.push_subscriptions(created_at) where user_id is null;
alter table runningbom_private.push_subscriptions enable row level security;
revoke all on runningbom_private.push_subscriptions from public, anon, authenticated;

-- 2. 알림 고르기(회원) ------------------------------------------------------------------------------------------
create table if not exists runningbom_private.notify_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  good_time boolean not null default false,       -- 오늘 달리기 좋은 시간(내 동네 날씨)
  race_open boolean not null default false,       -- 대회 접수 시작(내 대회에서 알림을 켠 대회 · my_races.alert)
  meetup_eve boolean not null default false,      -- 정모 전날(참석하는 정모)
  dong_meetup boolean not null default false,     -- 내 동네 새 정모
  premium_open boolean not null default false,    -- 프리미엄 정식 오픈
  good_time_hour smallint check (good_time_hour is null or good_time_hour between 5 and 21),  -- 빈 값 = 07시
  updated_at timestamptz not null default now()
);
alter table runningbom_private.notify_prefs enable row level security;
revoke all on runningbom_private.notify_prefs from public, anon, authenticated;

create or replace function runningbom_private.notify_prefs_json(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'good_time', coalesce(n.good_time, false), 'race_open', coalesce(n.race_open, false), 'meetup_eve', coalesce(n.meetup_eve, false),
    'dong_meetup', coalesce(n.dong_meetup, false), 'premium_open', coalesce(n.premium_open, false), 'good_time_hour', n.good_time_hour)
  from (select 1) one left join runningbom_private.notify_prefs n on n.user_id = p_user
$$;
revoke all on function runningbom_private.notify_prefs_json(uuid) from public, anon, authenticated;

-- 2-1. 앱 기기(안드로이드 로봄 앱 · FCM 등록 토큰) ------------------------------------------------------------------
create table if not exists runningbom_private.app_push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique check (char_length(token) between 100 and 4096 and token ~ '^[A-Za-z0-9_:-]+$'),   -- FCM 등록 토큰(기기가 주는 값)
  platform text not null default 'android' check (platform in ('android')),
  app_version text check (app_version is null or app_version ~ '^[0-9A-Za-z.+_-]{1,40}$'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  fail_count smallint not null default 0 check (fail_count between 0 and 1000),
  disabled_at timestamptz
);
create index if not exists app_push_devices_user_idx on runningbom_private.app_push_devices(user_id);
alter table runningbom_private.app_push_devices enable row level security;
revoke all on runningbom_private.app_push_devices from public, anon, authenticated;

-- 웹 · 앱 쌓기 스위치 중 하나라도 켜졌는지(쌓기 함수 · 트리거가 먼저 봄)
create or replace function runningbom_private.push_any_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('notify.web_push_enqueue') or runningbom_private.flag_on('notify.app_push_enqueue')
$$;
revoke all on function runningbom_private.push_any_on() from public, anon, authenticated;

-- 3. 사이트 · 앱이 부르는 함수 ---------------------------------------------------------------------------------
-- 구독(손님 · 회원). 같은 브라우저(endpoint + auth 가 같음)면 고쳐 씀. 다른 사람 구독은 못 건드림.
--   손님: p_topics 는 프리미엄 오픈만(빈 값 = ['premium_open']). 회원: p_topics 를 주면 그 알림만 켬(나머지 끔) · 빈 값이면 고르기 그대로.
--   돌려주는 값: { subscribed, guest, topics(켜진 알림) }
create or replace function public.push_subscribe(
  p_endpoint text, p_p256dh text, p_auth text, p_topics text[] default null, p_user_agent text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_topics text[]; v_row runningbom_private.push_subscriptions%rowtype; n integer;
  v_all constant text[] := array['good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open'];
  v_ua text := nullif(left(regexp_replace(coalesce(p_user_agent, ''), '[[:cntrl:]]', '', 'g'), 120), '');
begin
  if v_uid is not null and not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not runningbom_private.push_endpoint_ok(p_endpoint) or coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{80,100}={0,2}$'
     or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{16,32}={0,2}$' then
    perform runningbom_private.fail('PUSH_INVALID', '알림 구독 정보 확인');
  end if;
  select array(select distinct t from unnest(coalesce(p_topics, '{}')) t order by 1) into v_topics;
  if not v_topics <@ v_all then perform runningbom_private.fail('PUSH_TOPIC', '알림 종류 확인'); end if;
  if v_uid is null then
    if p_topics is null then v_topics := array['premium_open']; end if;
    if cardinality(v_topics) = 0 or not v_topics <@ array['premium_open'] then
      perform runningbom_private.fail('GUEST_TOPIC', '손님은 프리미엄 오픈 알림만');
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('push:' || p_endpoint, 7));
  select * into v_row from runningbom_private.push_subscriptions where endpoint = p_endpoint;
  if found and v_row.auth_key <> p_auth and (v_uid is null or v_row.user_id is distinct from v_uid) then
    perform runningbom_private.fail('PUSH_INVALID', '알림 구독 정보 확인');     -- 남의 구독(키가 다름)은 못 바꿈
  end if;
  if not found then
    if v_uid is null then                                                        -- 손님 새 구독: 전체 1분 30개까지
      select count(*) into n from runningbom_private.push_subscriptions where user_id is null and created_at > now() - interval '1 minute';
      if n >= 30 then perform runningbom_private.fail('PUSH_RATE_LIMIT', '잠시 뒤 다시'); end if;
    else                                                                         -- 회원: 브라우저 10개까지
      select count(*) into n from runningbom_private.push_subscriptions where user_id = v_uid;
      if n >= 10 then perform runningbom_private.fail('PUSH_LIMIT', '알림 받는 기기는 10개까지'); end if;
    end if;
    insert into runningbom_private.push_subscriptions(user_id, endpoint, p256dh, auth_key, guest_topics, user_agent)
    values (v_uid, p_endpoint, p_p256dh, p_auth, case when v_uid is null then v_topics else '{}' end, v_ua);
  else
    update runningbom_private.push_subscriptions s
       set user_id = coalesce(v_uid, s.user_id),                                -- 손님으로 부르면 회원 줄은 그대로(프리미엄 오픈만 더함)
           p256dh = p_p256dh, auth_key = p_auth,
           guest_topics = case when v_uid is null then array(select distinct t from unnest(s.guest_topics || v_topics) t order by 1) else s.guest_topics end,
           user_agent = coalesce(v_ua, s.user_agent), last_seen_at = now(), fail_count = 0, disabled_at = null
     where s.id = v_row.id;
  end if;

  if v_uid is not null and p_topics is not null then
    insert into runningbom_private.notify_prefs(user_id, good_time, race_open, meetup_eve, dong_meetup, premium_open)
    values (v_uid, 'good_time' = any(v_topics), 'race_open' = any(v_topics), 'meetup_eve' = any(v_topics), 'dong_meetup' = any(v_topics), 'premium_open' = any(v_topics))
    on conflict (user_id) do update set good_time = excluded.good_time, race_open = excluded.race_open, meetup_eve = excluded.meetup_eve,
      dong_meetup = excluded.dong_meetup, premium_open = excluded.premium_open, updated_at = now();
  end if;

  if v_uid is null then
    return jsonb_build_object('subscribed', true, 'guest', true,
      'topics', to_jsonb((select guest_topics from runningbom_private.push_subscriptions where endpoint = p_endpoint)));
  end if;
  return jsonb_build_object('subscribed', true, 'guest', false,
    'topics', (select coalesce(jsonb_agg(k order by k), '[]'::jsonb) from jsonb_each(runningbom_private.notify_prefs_json(v_uid)) e(k, v) where v = 'true'::jsonb));
end $$;
revoke all on function public.push_subscribe(text, text, text, text[], text) from public, anon, authenticated;
grant execute on function public.push_subscribe(text, text, text, text[], text) to anon, authenticated;

-- 구독 끊기(이 브라우저). 같은 브라우저(endpoint + auth)이거나 내 구독일 때만. 돌려주는 값: 지웠는지.
create or replace function public.push_unsubscribe(p_endpoint text, p_auth text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if p_endpoint is null or char_length(p_endpoint) > 1000 then perform runningbom_private.fail('PUSH_INVALID', '알림 구독 정보 확인'); end if;
  delete from runningbom_private.push_subscriptions s
   where s.endpoint = p_endpoint and ((p_auth is not null and s.auth_key = p_auth) or (v_uid is not null and s.user_id = v_uid));
  return found;
end $$;
revoke all on function public.push_unsubscribe(text, text) from public, anon, authenticated;
grant execute on function public.push_unsubscribe(text, text) to anon, authenticated;

-- 내 알림 고르기(회원 · 웹 · 앱 같은 표). p_endpoint 를 주면 이 브라우저가 내 구독인지도 알려 줌.
-- 돌려주는 값: { prefs, devices(웹), this_device, app_devices(앱), switch_on(웹 쌓기), app_switch_on(앱 쌓기) }
create or replace function public.get_notify_prefs(p_endpoint text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return jsonb_build_object(
    'prefs', runningbom_private.notify_prefs_json(v_uid),
    'devices', (select count(*) from runningbom_private.push_subscriptions where user_id = v_uid and disabled_at is null),
    'this_device', p_endpoint is not null and exists (select 1 from runningbom_private.push_subscriptions where user_id = v_uid and endpoint = p_endpoint and disabled_at is null),
    'app_devices', (select count(*) from runningbom_private.app_push_devices where user_id = v_uid and disabled_at is null),
    'switch_on', runningbom_private.flag_on('notify.web_push_enqueue'),
    'app_switch_on', runningbom_private.flag_on('notify.app_push_enqueue'));
end $$;
revoke all on function public.get_notify_prefs(text) from public, anon, authenticated;
grant execute on function public.get_notify_prefs(text) to authenticated;

-- 알림 고르기 바꾸기(회원 · 설정 "알림" 칸). null = 그대로. p_good_time_hour: 5~21 · 0 = 빈 값(07시).
create or replace function public.set_notify_prefs(
  p_good_time boolean default null, p_race_open boolean default null, p_meetup_eve boolean default null,
  p_dong_meetup boolean default null, p_premium_open boolean default null, p_good_time_hour integer default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_good_time_hour is not null and p_good_time_hour <> 0 and p_good_time_hour not between 5 and 21 then
    perform runningbom_private.fail('INVALID_INPUT', '알림 시각 5~21시');
  end if;
  insert into runningbom_private.notify_prefs(user_id) values (v_uid) on conflict (user_id) do nothing;
  update runningbom_private.notify_prefs n
     set good_time = coalesce(p_good_time, n.good_time), race_open = coalesce(p_race_open, n.race_open),
         meetup_eve = coalesce(p_meetup_eve, n.meetup_eve), dong_meetup = coalesce(p_dong_meetup, n.dong_meetup),
         premium_open = coalesce(p_premium_open, n.premium_open),
         good_time_hour = case when p_good_time_hour is null then n.good_time_hour when p_good_time_hour = 0 then null else p_good_time_hour::smallint end,
         updated_at = now()
   where n.user_id = v_uid;
  return runningbom_private.notify_prefs_json(v_uid);
end $$;
revoke all on function public.set_notify_prefs(boolean, boolean, boolean, boolean, boolean, integer) from public, anon, authenticated;
grant execute on function public.set_notify_prefs(boolean, boolean, boolean, boolean, boolean, integer) to authenticated;

-- 앱 기기 등록(회원만 · 로봄 앱이 FCM 토큰을 받거나 바뀔 때). 같은 토큰이 다른 계정에 있으면 지금 로그인한 계정으로 옮김
-- (토큰은 기기 것 — 그 기기에서 로그인한 사람이 받음). p_topics 를 주면 그 알림만 켬(웹과 같은 고르기 표) · 빈 값이면 그대로.
-- 돌려주는 값: { registered, topics(켜진 알림) }
create or replace function public.app_push_register(
  p_token text, p_platform text default 'android', p_app_version text default null, p_topics text[] default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_topics text[]; v_id uuid; v_owner uuid; n integer;
  v_all constant text[] := array['good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open'];
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if coalesce(char_length(p_token), 0) not between 100 and 4096 or p_token !~ '^[A-Za-z0-9_:-]+$' or coalesce(p_platform, 'android') <> 'android'
     or (p_app_version is not null and p_app_version !~ '^[0-9A-Za-z.+_-]{1,40}$') then
    perform runningbom_private.fail('APP_PUSH_INVALID', '앱 알림 등록 정보 확인');
  end if;
  select array(select distinct t from unnest(coalesce(p_topics, '{}')) t order by 1) into v_topics;
  if not v_topics <@ v_all then perform runningbom_private.fail('PUSH_TOPIC', '알림 종류 확인'); end if;

  perform pg_advisory_xact_lock(hashtextextended('app-push:' || p_token, 7));
  select id, user_id into v_id, v_owner from runningbom_private.app_push_devices where token = p_token;
  if v_id is null or v_owner <> v_uid then
    select count(*) into n from runningbom_private.app_push_devices where user_id = v_uid;
    if n >= 10 then perform runningbom_private.fail('PUSH_LIMIT', '알림 받는 기기는 10개까지'); end if;
  end if;
  if v_id is null then
    insert into runningbom_private.app_push_devices(user_id, token, platform, app_version) values (v_uid, p_token, 'android', p_app_version);
  else
    update runningbom_private.app_push_devices d
       set user_id = v_uid, app_version = coalesce(p_app_version, d.app_version), last_seen_at = now(), fail_count = 0, disabled_at = null
     where d.id = v_id;
  end if;

  if p_topics is not null then
    insert into runningbom_private.notify_prefs(user_id, good_time, race_open, meetup_eve, dong_meetup, premium_open)
    values (v_uid, 'good_time' = any(v_topics), 'race_open' = any(v_topics), 'meetup_eve' = any(v_topics), 'dong_meetup' = any(v_topics), 'premium_open' = any(v_topics))
    on conflict (user_id) do update set good_time = excluded.good_time, race_open = excluded.race_open, meetup_eve = excluded.meetup_eve,
      dong_meetup = excluded.dong_meetup, premium_open = excluded.premium_open, updated_at = now();
  end if;
  return jsonb_build_object('registered', true,
    'topics', (select coalesce(jsonb_agg(k order by k), '[]'::jsonb) from jsonb_each(runningbom_private.notify_prefs_json(v_uid)) e(k, v) where v = 'true'::jsonb));
end $$;
revoke all on function public.app_push_register(text, text, text, text[]) from public, anon, authenticated;
grant execute on function public.app_push_register(text, text, text, text[]) to authenticated;

-- 앱 기기 해지(로그아웃 · 알림 끄기). 내 기기만. 돌려주는 값: 지웠는지.
create or replace function public.app_push_unregister(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_token is null or char_length(p_token) > 4096 then perform runningbom_private.fail('APP_PUSH_INVALID', '앱 알림 등록 정보 확인'); end if;
  delete from runningbom_private.app_push_devices where token = p_token and user_id = v_uid;
  return found;
end $$;
revoke all on function public.app_push_unregister(text) from public, anon, authenticated;
grant execute on function public.app_push_unregister(text) to authenticated;

-- 4. 보낼 줄 ----------------------------------------------------------------------------------------------------
create table if not exists runningbom_private.push_outbox (
  id bigint generated always as identity primary key,
  channel text not null default 'web' check (channel in ('web', 'app')),                  -- web = 브라우저 구독 · app = 앱 기기(FCM)
  subscription_id uuid references runningbom_private.push_subscriptions(id) on delete cascade,
  app_device_id uuid references runningbom_private.app_push_devices(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  topic text not null check (topic in ('good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open')),
  dedupe_key text not null check (char_length(dedupe_key) between 1 and 200),
  title text not null check (char_length(title) between 1 and 60),
  body text not null default '' check (char_length(body) <= 160),
  url text not null default '/' check (url ~ '^/([^/\\][^\s]*)?$' and char_length(url) <= 300),   -- 사이트 안 주소만
  send_after timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts smallint not null default 0 check (attempts between 0 and 100),
  last_error text check (last_error is null or char_length(last_error) <= 300),
  check ((channel = 'web' and subscription_id is not null and app_device_id is null)
      or (channel = 'app' and app_device_id is not null and subscription_id is null)),
  unique (subscription_id, topic, dedupe_key),
  unique (app_device_id, topic, dedupe_key)
);
create index if not exists push_outbox_due_idx on runningbom_private.push_outbox(send_after) where sent_at is null;
alter table runningbom_private.push_outbox enable row level security;
revoke all on runningbom_private.push_outbox from public, anon, authenticated;

-- 쌓기(바탕). 웹 줄은 notify.web_push_enqueue, 앱 줄은 notify.app_push_enqueue 가 켜졌을 때만(둘 다 꺼지면 0).
-- p_user_ids 빈 값 = 그 알림을 고른 모든 회원(+ 웹 손님 구독의 guest_topics). 회원은 notify_prefs(웹 · 앱 같은 표)의 그 칸이 켜져 있어야.
-- 끊긴 구독 · 기기(disabled_at)는 빼고 · 같은 (구독 또는 기기, 알림, dedupe) 는 한 번만.
create or replace function runningbom_private.push_enqueue(
  p_topic text, p_dedupe text, p_title text, p_body text default '', p_url text default '/',
  p_user_ids uuid[] default null, p_send_after timestamptz default now()
) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer; v_total integer := 0;
begin
  if runningbom_private.flag_on('notify.web_push_enqueue') then
  insert into runningbom_private.push_outbox(channel, subscription_id, user_id, topic, dedupe_key, title, body, url, send_after)
  select 'web', s.id, s.user_id, p_topic, p_dedupe, left(p_title, 60), left(coalesce(p_body, ''), 160), coalesce(p_url, '/'), coalesce(p_send_after, now())
    from runningbom_private.push_subscriptions s
    left join runningbom_private.notify_prefs n on n.user_id = s.user_id
   where s.disabled_at is null
     and ((s.user_id is not null and (p_user_ids is null or s.user_id = any(p_user_ids))
           and case p_topic when 'good_time' then n.good_time when 'race_open' then n.race_open when 'meetup_eve' then n.meetup_eve
                            when 'dong_meetup' then n.dong_meetup when 'premium_open' then n.premium_open else false end)
          or (p_user_ids is null and p_topic = any(s.guest_topics)))
  on conflict (subscription_id, topic, dedupe_key) do nothing;
  get diagnostics n = row_count;
  v_total := v_total + n;
  end if;
  if runningbom_private.flag_on('notify.app_push_enqueue') then
    insert into runningbom_private.push_outbox(channel, app_device_id, user_id, topic, dedupe_key, title, body, url, send_after)
    select 'app', d.id, d.user_id, p_topic, p_dedupe, left(p_title, 60), left(coalesce(p_body, ''), 160), coalesce(p_url, '/'), coalesce(p_send_after, now())
      from runningbom_private.app_push_devices d
      join runningbom_private.notify_prefs n on n.user_id = d.user_id
     where d.disabled_at is null and (p_user_ids is null or d.user_id = any(p_user_ids))
       and case p_topic when 'good_time' then n.good_time when 'race_open' then n.race_open when 'meetup_eve' then n.meetup_eve
                        when 'dong_meetup' then n.dong_meetup when 'premium_open' then n.premium_open else false end
    on conflict (app_device_id, topic, dedupe_key) do nothing;
    get diagnostics n = row_count;
    v_total := v_total + n;
  end if;
  return v_total;
end $$;
revoke all on function runningbom_private.push_enqueue(text, text, text, text, text, uuid[], timestamptz) from public, anon, authenticated;

-- 정모 전날: 한국 날짜로 내일 열리는 정모(모집 · 확정)의 참석자. 저녁 7시에 보냄.
create or replace function runningbom_private.push_enqueue_meetup_eve(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare m record; v_total integer := 0; v_day date := (p_now at time zone 'Asia/Seoul')::date + 1;
begin
  if not runningbom_private.push_any_on() then return 0; end if;
  for m in select x.id, x.title, x.starts_at from public.meetups x
            where x.status in ('recruiting', 'confirmed') and (x.starts_at at time zone 'Asia/Seoul')::date = v_day loop
    v_total := v_total + runningbom_private.push_enqueue('meetup_eve', 'meetup:' || m.id, '내일 정모',
      m.title || ' · ' || to_char(m.starts_at at time zone 'Asia/Seoul', 'HH24:MI'), '/meet/?m=' || m.id,
      array(select mm.user_id from public.meetup_members mm where mm.meetup_id = m.id and mm.status = 'going'),
      greatest(p_now, ((v_day - 1) + time '19:00') at time zone 'Asia/Seoul'));
  end loop;
  return v_total;
end $$;
revoke all on function runningbom_private.push_enqueue_meetup_eve(timestamptz) from public, anon, authenticated;

-- 내 동네 새 정모: 정모 동네(region_code)가 내 프로필 동네와 같은 어른 회원(연 사람 · 서로 막은 사이 제외).
create or replace function runningbom_private.push_enqueue_dong_meetup(p_meetup_id uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare m public.meetups%rowtype;
begin
  if not runningbom_private.push_any_on() then return 0; end if;
  select * into m from public.meetups where id = p_meetup_id and status in ('recruiting', 'confirmed') and region_code is not null;
  if not found then return 0; end if;
  return runningbom_private.push_enqueue('dong_meetup', 'meetup:' || m.id, '우리 동네 새 정모',
    m.title || ' · ' || to_char(m.starts_at at time zone 'Asia/Seoul', 'MM/DD HH24:MI'), '/meet/?m=' || m.id,
    array(select p.user_id from public.profiles p
           where p.region_code = m.region_code and p.user_id <> m.host_id
             and runningbom_private.meet_age_ok_for(p.user_id)
             and not exists (select 1 from public.blocks b where (b.blocker_id = p.user_id and b.blocked_id = m.host_id)
                                                           or (b.blocker_id = m.host_id and b.blocked_id = p.user_id))));
end $$;
revoke all on function runningbom_private.push_enqueue_dong_meetup(uuid) from public, anon, authenticated;

create or replace function runningbom_private.push_on_meetup_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not runningbom_private.push_any_on() then return null; end if;
  begin
    perform runningbom_private.push_enqueue_dong_meetup(new.id);
  exception when others then
    return null;                                                   -- 알림 줄이 안 쌓여도 정모 만들기는 그대로
  end;
  return null;
end $$;
revoke all on function runningbom_private.push_on_meetup_insert() from public, anon, authenticated;
drop trigger if exists zz_push_dong_meetup on public.meetups;
create trigger zz_push_dong_meetup after insert on public.meetups
  for each row execute function runningbom_private.push_on_meetup_insert();

-- 대회 접수 시작: 내 대회(my_races)에서 그 대회 알림을 켠 회원. 부르는 곳(대회 자료 자동 갱신)은 나중에.
create or replace function runningbom_private.push_enqueue_race_open(p_race_id text, p_title text, p_url text default null) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  if not runningbom_private.push_any_on() then return 0; end if;
  if p_race_id is null or p_race_id !~ '^[a-z0-9][a-z0-9-]{1,119}$' or coalesce(trim(p_title), '') = '' then return 0; end if;
  return runningbom_private.push_enqueue('race_open', 'race-open:' || p_race_id, '대회 접수 시작', trim(p_title),
    coalesce(p_url, '/races/' || p_race_id || '/'),
    array(select r.user_id from public.my_races r where r.race_id = p_race_id and r.alert));
end $$;
revoke all on function runningbom_private.push_enqueue_race_open(text, text, text) from public, anon, authenticated;

-- 좋은 시간: 동네(region_code) · 날짜 하나에 한 번. 회원이 고른 시각(빈 값 07시)에 보냄.
create or replace function runningbom_private.push_enqueue_good_time(p_region_code text, p_day date, p_title text, p_body text default '') returns integer
language plpgsql security definer set search_path = '' as $$
declare h record; v_total integer := 0;
begin
  if not runningbom_private.push_any_on() then return 0; end if;
  if p_region_code is null or p_day is null or coalesce(trim(p_title), '') = '' then return 0; end if;
  for h in select coalesce(n.good_time_hour, 7) as hour, array_agg(n.user_id) as users
             from runningbom_private.notify_prefs n join public.profiles p on p.user_id = n.user_id
            where n.good_time and p.region_code = p_region_code
            group by 1 loop
    v_total := v_total + runningbom_private.push_enqueue('good_time', 'good:' || p_day, trim(p_title), p_body, '/',
      h.users, (p_day + make_time(h.hour, 0, 0)) at time zone 'Asia/Seoul');
  end loop;
  return v_total;
end $$;
revoke all on function runningbom_private.push_enqueue_good_time(text, date, text, text) from public, anon, authenticated;

-- 프리미엄 오픈: 고른 회원 + 손님 구독. 한 번만(dedupe 'premium-open').
create or replace function runningbom_private.push_enqueue_premium_open(p_title text default '로봄 프리미엄 오픈', p_body text default '') returns integer
language sql security definer set search_path = '' as $$
  select runningbom_private.push_enqueue('premium_open', 'premium-open', coalesce(nullif(trim(p_title), ''), '로봄 프리미엄 오픈'), p_body, '/premium/')
$$;
revoke all on function runningbom_private.push_enqueue_premium_open(text, text) from public, anon, authenticated;

-- 5. 정리(꺼진 채로) --------------------------------------------------------------------------------------------
create or replace function runningbom_private.push_cleanup(p_now timestamptz default now(), p_dry_run boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  f public.feature_flags%rowtype; v_out integer; v_stale integer; v_fail integer; v_batch integer;
  v_out_ids bigint[] := '{}'; v_sub_ids uuid[] := '{}'; v_dev_ids uuid[] := '{}';
begin
  select * into f from public.feature_flags where key = 'notify.web_push_cleanup';
  if not coalesce(f.enabled, false) then return jsonb_build_object('skipped', 'flag_off'); end if;
  v_out := case when f.payload ->> 'outbox_days' ~ '^[0-9]{1,5}$' then (f.payload ->> 'outbox_days')::integer end;
  v_stale := case when f.payload ->> 'stale_days' ~ '^[0-9]{1,5}$' then (f.payload ->> 'stale_days')::integer end;
  v_fail := case when f.payload ->> 'fail_limit' ~ '^[0-9]{1,4}$' then (f.payload ->> 'fail_limit')::integer end;
  if v_out is not null and v_out < 7 then v_out := null; end if;          -- 너무 짧은 값은 무시
  if v_stale is not null and v_stale < 30 then v_stale := null; end if;
  if v_fail is not null and v_fail < 3 then v_fail := null; end if;
  if v_out is null and v_stale is null and v_fail is null then return jsonb_build_object('skipped', 'days_unset'); end if;
  v_batch := case when f.payload ->> 'batch' ~ '^[0-9]{1,6}$' then least(50000, greatest(1, (f.payload ->> 'batch')::integer)) else 5000 end;
  if v_out is not null then
    v_out_ids := array(select o.id from runningbom_private.push_outbox o
                        where o.sent_at is not null and o.sent_at < p_now - make_interval(days => v_out) order by o.id limit v_batch);
  end if;
  if v_stale is not null or v_fail is not null then
    v_sub_ids := array(select s.id from runningbom_private.push_subscriptions s
                        where (v_stale is not null and s.last_seen_at < p_now - make_interval(days => v_stale))
                           or (v_fail is not null and s.fail_count >= v_fail)
                        order by s.last_seen_at limit v_batch);
    v_dev_ids := array(select d.id from runningbom_private.app_push_devices d
                        where (v_stale is not null and d.last_seen_at < p_now - make_interval(days => v_stale))
                           or (v_fail is not null and d.fail_count >= v_fail)
                        order by d.last_seen_at limit v_batch);
  end if;
  if not p_dry_run then
    delete from runningbom_private.push_outbox where id = any(v_out_ids);
    delete from runningbom_private.push_subscriptions where id = any(v_sub_ids);
    delete from runningbom_private.app_push_devices where id = any(v_dev_ids);
  end if;
  return jsonb_build_object('dry_run', p_dry_run, 'outbox', cardinality(v_out_ids), 'subscriptions', cardinality(v_sub_ids), 'app_devices', cardinality(v_dev_ids),
                            'outbox_days', v_out, 'stale_days', v_stale, 'fail_limit', v_fail, 'batch', v_batch);
end $$;
revoke all on function runningbom_private.push_cleanup(timestamptz, boolean) from public, anon, authenticated;

commit;
