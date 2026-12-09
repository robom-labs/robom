-- =====================================================================================
-- v24_nickname_unique — 닉네임 중복 확인 · 서버가 최종 지킴 (MASTER_PLAN §15-24, 12/7 피리님 "중복은 안 되게")
--
-- !!! 아직 어디에도 적용하지 않았어요. 운영에 직접 적용 금지 — deploy/sql(02_apply) 한 거래로만 !!!
-- 순서: source-v57 사슬 → v24_web_signup → v24_meet_safety → v24_meet_places_seed → v24_meet_admin → 이 파일.
--
-- 같은 닉네임 판단(사이트 lib/auth/nickname.ts 와 같음):
--   앞뒤 빈칸 없앰 → 한글 조합 정규화(NFC) → 영문 소문자.  "피리" = "피리 " = 풀어 쓴 자모 "피리",  "PIRI" = "piri".
-- 새 닉네임 규칙(웹 가입·설정 바꾸기): 2~10자, 한글·영문·숫자만(가운데 빈칸·기호 없음), 금지어(사칭 낱말 + 욕설) 안 됨.
--
-- 하는 일
--   1. runningbom_private.nickname_norm(text) — 정규화 한 곳. profiles.nickname_norm(만든 열, 같은 식)
--   2. 기존 자료 겹침 정리: 정규화가 같은 줄이 있으면 늦게 가입한 쪽 이름 뒤에 숫자(2, 3, …)를 붙임(기록 남김) → 그 뒤 unique index
--      (운영은 회원 2명. 기존 색인 profiles_nickname_normalized_unique 가 대소문자·빈칸은 이미 막아서, 남는 겹침은 NFC 차이뿐)
--   3. runningbom_private.nickname_history — 바꾼 기록 + 예전 닉네임 30일 예약(다른 사람이 못 씀). API 로 못 읽음.
--   4. runningbom_private.nickname_check_hits — 확인 버튼 속도 제한(1분 20번, 로그인 = 회원 id, 손님 = IP 해시). 5분 뒤 지움.
--   5. RPC public.nickname_check(p text) → {status: ok|taken|invalid|banned} 만. 손님(가입 전)·회원 모두. 다른 회원 정보 안 줌.
--      너무 자주 → 오류 RATE_LIMITED(hint "잠깐 뒤 다시").
--   6. complete_signup 다시 정의(인자 그대로): 저장 때 다시 확인 → NICKNAME_INVALID · NICKNAME_BANNED · NICKNAME_TAKEN(23505,
--      확인과 저장 사이에 남이 먼저 가져간 경우 포함, hint "방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로").
--   7. RPC public.change_nickname(p_nickname) — 설정에서 바꾸기. 30일에 1번(NICKNAME_CHANGE_TOO_SOON, hint = 다음 날짜),
--      예전 닉네임 30일 예약. RPC public.get_nickname_status() — 설정 화면의 "30일에 한 번" 줄.
--   8. profiles 트리거 nickname_guard — RPC 를 안 거친 바꾸기(옛 앱 0.23.8 의 직접 update·claim_member_profile)에도
--      예약·30일 규칙을 걸고 기록. 운영자·서비스(auth.uid() 없음)는 건너뜀.
-- 바꾸지 않는 것: 옛 함수 nickname_availability·check_nickname_available·claim_member_profile(옛 앱이 씀, 2~16자 규칙 그대로),
--   옛 색인 profiles_nickname_normalized_unique, profiles 의 2~16자 check. 새 규칙(2~10자·금지어)은 웹 RPC 에서만 — 표 제약으로
--   걸면 옛 앱 가입·기존 닉네임이 깨짐.
-- 되돌리기: deploy/sql/90(트리거 nickname_guard 지움) · 91(새 표 2개 · 새 함수 · 새 색인 지움, nickname_norm 열은 남김).
-- =====================================================================================

begin;

do $pre$
begin
  if to_regclass('public.profiles') is null or to_regprocedure('public.complete_signup(text,integer,text,text,text,boolean)') is null
     or to_regprocedure('runningbom_private.member_can_write()') is null then
    raise exception 'v24_nickname_unique: source-v57 사슬과 v24_web_signup 이 먼저 적용돼 있어야 해요';
  end if;
end $pre$;

-- 1. 정규화 ------------------------------------------------------------------------------------
create or replace function runningbom_private.nickname_norm(p text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(normalize(regexp_replace(p, '^[[:space:]]+|[[:space:]]+$', '', 'g'), NFC))
$$;
revoke all on function runningbom_private.nickname_norm(text) from public, anon, authenticated;

-- 만든 열(같은 식을 그대로 — 함수에 기대지 않아 되돌리기 때 함수를 지워도 열은 남음)
alter table public.profiles
  add column if not exists nickname_norm text
  generated always as (lower(normalize(regexp_replace(nickname, '^[[:space:]]+|[[:space:]]+$', '', 'g'), NFC))) stored;

-- 2. 기록 · 예약 · 속도 제한 표 ---------------------------------------------------------------------
create table if not exists runningbom_private.nickname_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  old_nickname text not null,
  old_norm text not null,
  new_nickname text not null,
  reason text not null default 'change' check (reason in ('change', 'dedupe', 'admin')),
  changed_at timestamptz not null default now(),
  reserved_until timestamptz not null default now() + interval '30 days'
);
create index if not exists nickname_history_norm_idx on runningbom_private.nickname_history(old_norm, reserved_until);
create index if not exists nickname_history_user_idx on runningbom_private.nickname_history(user_id, changed_at desc);
alter table runningbom_private.nickname_history enable row level security;
revoke all on runningbom_private.nickname_history from public, anon, authenticated;

create table if not exists runningbom_private.nickname_check_hits (
  id bigint generated always as identity primary key,
  k text not null,
  at timestamptz not null default now()
);
create index if not exists nickname_check_hits_k_idx on runningbom_private.nickname_check_hits(k, at);
create index if not exists nickname_check_hits_at_idx on runningbom_private.nickname_check_hits(at);
alter table runningbom_private.nickname_check_hits enable row level security;
revoke all on runningbom_private.nickname_check_hits from public, anon, authenticated;

-- 3. 기존 자료 겹침 정리 → unique index ---------------------------------------------------------------
-- 정규화가 같은 줄 묶음마다 가장 먼저 만든 줄은 그대로, 나머지는 이름 뒤에 숫자. 16자(옛 check)를 넘지 않게 앞을 줄임.
-- 새 이름은 옛 색인(소문자·빈칸 합침)·새 정규화·예약 어디에도 겹치지 않는 첫 숫자. 돌려준 값 = 바꾼 줄 수.
create or replace function runningbom_private.nickname_dedupe() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n integer;
  cand text;
  renamed integer := 0;
begin
  for r in
    select p.user_id, p.nickname, p.nickname_norm
    from (select q.user_id, q.nickname, q.nickname_norm,
                 row_number() over (partition by q.nickname_norm order by q.created_at, q.user_id) as rn
          from public.profiles q) p
    where p.rn > 1
    order by p.nickname_norm, p.rn
  loop
    n := 2;
    loop
      cand := left(regexp_replace(normalize(r.nickname, NFC), '^[[:space:]]+|[[:space:]]+$', '', 'g'), 16 - char_length(n::text)) || n::text;
      exit when not exists (select 1 from public.profiles x
                              where x.nickname_norm = runningbom_private.nickname_norm(cand)
                                 or lower(regexp_replace(trim(x.nickname), '\s+', ' ', 'g')) = lower(regexp_replace(trim(cand), '\s+', ' ', 'g')))
            and not exists (select 1 from runningbom_private.nickname_history h
                              where h.old_norm = runningbom_private.nickname_norm(cand) and h.reserved_until > now());
      n := n + 1;
      if n > 9999 then raise exception 'nickname_dedupe: 빈 이름을 못 찾음'; end if;
    end loop;
    update public.profiles set nickname = cand, updated_at = now() where user_id = r.user_id;
    insert into runningbom_private.nickname_history(user_id, old_nickname, old_norm, new_nickname, reason, reserved_until)
    values (r.user_id, r.nickname, r.nickname_norm, cand, 'dedupe', now());
    renamed := renamed + 1;
  end loop;
  return renamed;
end $$;
revoke all on function runningbom_private.nickname_dedupe() from public, anon, authenticated;

drop trigger if exists nickname_guard on public.profiles;   -- 다시 적용할 때: 정리 update 가 규칙에 걸리지 않게(아래에서 다시 만듦)
do $dedupe$
declare n integer;
begin
  n := runningbom_private.nickname_dedupe();
  if n > 0 then raise notice 'v24_nickname_unique: 겹친 닉네임 % 개 뒤에 숫자를 붙임(nickname_history reason=dedupe)', n; end if;
end $dedupe$;
create unique index if not exists profiles_nickname_norm_unique on public.profiles(nickname_norm);

-- 4. 판정 -------------------------------------------------------------------------------------------
-- 금지어: 사칭 낱말 + 욕설. 정규화한 이름 안에 들어 있으면(부분) 금지. 사이트 lib/auth/nickname.ts 의 BANNED 와 같은 목록
-- (모임 연락처 가림 mask_contacts 에는 욕설 목록이 없어 여기 한 곳에 둠 — 통합 시험이 두 목록이 같은지 봄).
create or replace function runningbom_private.nickname_banned(p_norm text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select exists (select 1 from unnest(array[
    '로봄', '러닝봄', '운영자', '운영진', '운영팀', '관리자', '공식', '고객센터', 'admin', 'robom', 'runningbom', 'operator',
    '시발', '씨발', '씨팔', '시팔', '병신', '븅신', '좆', '존나', '개새', '새끼', '썅', '지랄', '염병', '미친놈', '미친년',
    '느금', '니미', '엠창', '섹스', '보지', '자지', '창녀', 'fuck', 'shit', 'bitch', 'porn', 'sex'
  ]) w where position(w in coalesce(p_norm, '')) > 0)
$$;
revoke all on function runningbom_private.nickname_banned(text) from public, anon, authenticated;

-- 이름 하나 판정: invalid → banned → taken → ok. p_uid 본인의 지금 닉네임·예약은 겹침으로 보지 않음.
create or replace function runningbom_private.nickname_verdict(p_raw text, p_uid uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v text := normalize(regexp_replace(coalesce(p_raw, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g'), NFC);
  k text := lower(v);
begin
  if char_length(v) not between 2 and 10 or v !~ '^[가-힣A-Za-z0-9]+$' then return 'invalid'; end if;
  if runningbom_private.nickname_banned(k) then return 'banned'; end if;
  if exists (select 1 from public.profiles p where p.nickname_norm = k and p.user_id is distinct from p_uid)
     or exists (select 1 from runningbom_private.nickname_history h
                 where h.old_norm = k and h.reserved_until > now() and h.user_id is distinct from p_uid) then
    return 'taken';
  end if;
  return 'ok';
end $$;
revoke all on function runningbom_private.nickname_verdict(text, uuid) from public, anon, authenticated;

-- 저장할 모양: 앞뒤 빈칸 없앰 + NFC(대소문자는 쓴 그대로)
create or replace function runningbom_private.nickname_clean(p_raw text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select normalize(regexp_replace(coalesce(p_raw, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g'), NFC)
$$;
revoke all on function runningbom_private.nickname_clean(text) from public, anon, authenticated;

-- 판정 결과 → 오류(저장 때)
create or replace function runningbom_private.nickname_raise(p_verdict text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_verdict = 'invalid' then raise exception 'NICKNAME_INVALID' using errcode = 'P0001', hint = '2~10자, 한글·영문·숫자만'; end if;
  if p_verdict = 'banned' then raise exception 'NICKNAME_BANNED' using errcode = 'P0001', hint = '쓸 수 없는 말'; end if;
  if p_verdict = 'taken' then raise exception 'NICKNAME_TAKEN' using errcode = '23505', hint = '방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로'; end if;
end $$;
revoke all on function runningbom_private.nickname_raise(text) from public, anon, authenticated;

-- 5. 중복 확인 RPC ------------------------------------------------------------------------------------
-- 돌려주는 것: {status} 하나뿐(다른 회원의 id·닉네임·가입일 없음). 속도: 같은 열쇠 1분 20번, 손님 전체 1분 600번.
-- 손님 열쇠 = IP 해시(cf-connecting-ip → x-real-ip → x-forwarded-for 첫 칸). 원래 IP 는 저장하지 않음.
create or replace function public.nickname_check(p text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  h jsonb;
  ip text;
  key text;
begin
  if uid is not null then
    key := 'u:' || uid::text;
  else
    begin
      h := nullif(current_setting('request.headers', true), '')::jsonb;
    exception when others then h := null;
    end;
    ip := btrim(coalesce(h->>'cf-connecting-ip', h->>'x-real-ip', split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1), ''));
    key := 'ip:' || encode(sha256(convert_to('robom-nick:' || coalesce(nullif(ip, ''), 'unknown'), 'UTF8')), 'hex');
    if (select count(*) from runningbom_private.nickname_check_hits x where x.k like 'ip:%' and x.at > now() - interval '1 minute') >= 600 then
      raise exception 'RATE_LIMITED' using errcode = 'P0001', hint = '잠깐 뒤 다시';
    end if;
  end if;
  if (select count(*) from runningbom_private.nickname_check_hits x where x.k = key and x.at > now() - interval '1 minute') >= 20 then
    raise exception 'RATE_LIMITED' using errcode = 'P0001', hint = '잠깐 뒤 다시';
  end if;
  delete from runningbom_private.nickname_check_hits x where x.at < now() - interval '5 minutes';
  insert into runningbom_private.nickname_check_hits(k) values (key);
  return jsonb_build_object('status', runningbom_private.nickname_verdict(p, uid));
end $$;
revoke all on function public.nickname_check(text) from public;
grant execute on function public.nickname_check(text) to anon, authenticated;

-- 6. 가입 저장(complete_signup) — v24_web_signup 과 인자·돌려주는 값 같음, 닉네임 부분만 새 규칙 ---------------------
create or replace function public.complete_signup(
  p_nickname text,
  p_birth_year integer,
  p_region_code text,
  p_avatar_color text default null,
  p_install_id text default 'web',
  p_birthday_passed boolean default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  v_nick text := runningbom_private.nickname_clean(p_nickname);
  boundary integer := extract(year from (now() at time zone 'Asia/Seoul'))::integer - 14;
  region public.regions%rowtype;
  v_member_no bigint;
begin
  if uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not runningbom_private.member_can_write() then raise exception '이메일 확인 후 다시 로그인해 주세요.' using errcode = '42501'; end if;
  if not runningbom_private.required_consents_ok(uid) then raise exception 'CONSENT_REQUIRED' using errcode = 'P0001'; end if;
  if p_birth_year is null or p_birth_year < 1900 then raise exception 'invalid birth year' using errcode = '22023'; end if;
  if p_birth_year > boundary or (p_birth_year = boundary and p_birthday_passed is not true) then
    raise exception '만 14세부터 가입할 수 있어요' using errcode = 'P0001';
  end if;
  select * into region from public.regions where code = p_region_code;
  if not found then raise exception 'invalid region' using errcode = '22023'; end if;
  if p_avatar_color is not null and p_avatar_color !~ '^#[0-9a-fA-F]{6}(,#[0-9a-fA-F]{6})?$' then raise exception 'invalid avatar color' using errcode = '22023'; end if;
  if p_install_id is not null and char_length(p_install_id) > 64 then raise exception 'invalid install id' using errcode = '22023'; end if;

  -- 저장 때 다시 확인(확인 버튼 뒤에 남이 먼저 가져갔으면 여기서 NICKNAME_TAKEN)
  perform runningbom_private.nickname_raise(runningbom_private.nickname_verdict(v_nick, uid));

  insert into public.member_handles(user_id, handle)
  values (uid, 'r' || substr(replace(uid::text, '-', ''), 1, 19))
  on conflict (user_id) do nothing;

  -- 가입 흐름 안에서 이름을 다시 고르는 것(뒤로 가서 바꿈)은 "바꾸기 30일"로 세지 않음(트리거가 이 표시를 봄)
  perform set_config('robom.nickname_via', 'signup', true);
  begin
    insert into public.profiles(user_id, nickname, region_code, region_label, avatar_color, signup_completed_at)
    values (uid, v_nick, region.code, region.label, p_avatar_color, now())
    on conflict (user_id) do update set
      nickname = excluded.nickname, region_code = excluded.region_code, region_label = excluded.region_label,
      avatar_color = coalesce(excluded.avatar_color, public.profiles.avatar_color),
      signup_completed_at = coalesce(public.profiles.signup_completed_at, now()), updated_at = now();
  exception when unique_violation then
    perform set_config('robom.nickname_via', '', true);
    raise exception 'NICKNAME_TAKEN' using errcode = '23505', hint = '방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로';
  end;
  perform set_config('robom.nickname_via', '', true);

  insert into public.profile_private(user_id, birth_year) values (uid, p_birth_year::smallint)
  on conflict (user_id) do update set birth_year = excluded.birth_year, updated_at = now();

  select member_no into v_member_no from public.profiles where user_id = uid;
  return jsonb_build_object('ok', true, 'nickname', v_nick, 'member_no', v_member_no, 'region_label', region.label);
end;$$;
revoke all on function public.complete_signup(text, integer, text, text, text, boolean) from public, anon;
grant execute on function public.complete_signup(text, integer, text, text, text, boolean) to authenticated;

-- 7. 설정에서 바꾸기 · 상태 ---------------------------------------------------------------------------
create or replace function public.get_nickname_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  v_nick text;
  last_at timestamptz;
begin
  if uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  select p.nickname into v_nick from public.profiles p where p.user_id = uid;
  select max(h.changed_at) into last_at from runningbom_private.nickname_history h where h.user_id = uid and h.reason = 'change';
  return jsonb_build_object(
    'nickname', v_nick,
    'last_changed_at', last_at,
    'can_change', v_nick is not null and (last_at is null or last_at <= now() - interval '30 days'),
    'next_change_at', case when last_at is not null and last_at > now() - interval '30 days' then last_at + interval '30 days' end);
end $$;
revoke all on function public.get_nickname_status() from public, anon;
grant execute on function public.get_nickname_status() to authenticated;

create or replace function public.change_nickname(p_nickname text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  v_nick text := runningbom_private.nickname_clean(p_nickname);
  cur record;
  last_at timestamptz;
begin
  if uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not runningbom_private.member_can_write() then raise exception '이메일 확인 후 다시 로그인해 주세요.' using errcode = '42501'; end if;
  select p.nickname, p.nickname_norm into cur from public.profiles p where p.user_id = uid;
  if not found then raise exception 'PROFILE_REQUIRED' using errcode = 'P0001', hint = '가입 마무리 필요'; end if;
  perform runningbom_private.nickname_raise(runningbom_private.nickname_verdict(v_nick, uid));
  if lower(v_nick) = cur.nickname_norm then
    -- 대소문자만 바꿈(같은 닉네임) → 바꾸기로 세지 않음
    update public.profiles set nickname = v_nick, updated_at = now() where user_id = uid;
    return jsonb_build_object('ok', true, 'nickname', v_nick, 'counted', false, 'next_change_at', null);
  end if;
  select max(h.changed_at) into last_at from runningbom_private.nickname_history h where h.user_id = uid and h.reason = 'change';
  if last_at is not null and last_at > now() - interval '30 days' then
    raise exception 'NICKNAME_CHANGE_TOO_SOON' using errcode = 'P0001',
      hint = to_char((last_at + interval '30 days') at time zone 'Asia/Seoul', 'YYYY-MM-DD');
  end if;
  perform set_config('robom.nickname_via', 'rpc', true);
  begin
    update public.profiles set nickname = v_nick, updated_at = now() where user_id = uid;
  exception when unique_violation then
    perform set_config('robom.nickname_via', '', true);
    raise exception 'NICKNAME_TAKEN' using errcode = '23505', hint = '방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로';
  end;
  perform set_config('robom.nickname_via', '', true);
  insert into runningbom_private.nickname_history(user_id, old_nickname, old_norm, new_nickname, reason)
  values (uid, cur.nickname, cur.nickname_norm, v_nick, 'change');
  return jsonb_build_object('ok', true, 'nickname', v_nick, 'counted', true, 'next_change_at', now() + interval '30 days');
end $$;
revoke all on function public.change_nickname(text) from public, anon;
grant execute on function public.change_nickname(text) to authenticated;

-- 8. 트리거: RPC 밖의 바꾸기(옛 앱 직접 update · claim_member_profile)에도 예약 · 30일 ---------------------------
create or replace function runningbom_private.nickname_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  via text := coalesce(current_setting('robom.nickname_via', true), '');
  v_new text := runningbom_private.nickname_norm(new.nickname);
  last_at timestamptz;
begin
  if tg_op = 'UPDATE' and v_new is not distinct from runningbom_private.nickname_norm(old.nickname) then return new; end if;
  if uid is null or via = 'rpc' then return new; end if;   -- 운영자·서비스·migration, change_nickname(스스로 확인·기록)
  if exists (select 1 from runningbom_private.nickname_history h
              where h.old_norm = v_new and h.reserved_until > now() and h.user_id is distinct from new.user_id) then
    raise exception 'NICKNAME_TAKEN' using errcode = '23505', hint = '방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로';
  end if;
  if tg_op = 'UPDATE' then
    if via = 'signup' and (old.signup_completed_at is null or old.signup_completed_at > now() - interval '1 day') then return new; end if;
    select max(h.changed_at) into last_at from runningbom_private.nickname_history h where h.user_id = new.user_id and h.reason = 'change';
    if last_at is not null and last_at > now() - interval '30 days' then
      raise exception 'NICKNAME_CHANGE_TOO_SOON' using errcode = 'P0001',
        hint = to_char((last_at + interval '30 days') at time zone 'Asia/Seoul', 'YYYY-MM-DD');
    end if;
    insert into runningbom_private.nickname_history(user_id, old_nickname, old_norm, new_nickname, reason)
    values (new.user_id, old.nickname, runningbom_private.nickname_norm(old.nickname), new.nickname, 'change');
  end if;
  return new;
end $$;
revoke all on function runningbom_private.nickname_guard() from public, anon, authenticated;
create trigger nickname_guard before insert or update of nickname on public.profiles
  for each row execute function runningbom_private.nickname_guard();

commit;

-- 되돌리기(손으로 하지 말고 deploy/sql/90 · 91):
--   drop trigger if exists nickname_guard on public.profiles;
--   drop index if exists public.profiles_nickname_norm_unique;
--   drop table if exists runningbom_private.nickname_history, runningbom_private.nickname_check_hits;
--   drop function public.nickname_check(text), public.change_nickname(text), public.get_nickname_status(), runningbom_private.nickname_*(…);
--   complete_signup 은 v24_web_signup 판으로(91 은 그 함수도 지움).
