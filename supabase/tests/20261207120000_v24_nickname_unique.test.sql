-- =====================================================================================
-- v24_nickname_unique 시험 — 스테이징·오프라인(PGlite)에서만. 한 덩어리로 실행. 맨 끝이 rollback 이라 시험 자료는 남지 않아요.
-- 앞에 적용돼 있어야 하는 것: source-v57 사슬 → v24_web_signup → v24_meet_safety → (장소 씨앗) → v24_meet_admin → v24_nickname_unique.
-- 다른 시험과 같은 거래 안에서 이어 돌려도 되게(deploy 01_dryrun): 도우미는 create or replace, 사람 id 는 …02xx(겹치지 않음).
-- 사람: A …02a1 "피리시험"(있는 회원) · B …02b1 "RunnerQA" · C …02c1(웹 가입) · D …02d1(설정 바꾸기) · E …02e1(옛 앱 길)
--       Z1~Z4 …02f1~02f4(기존 자료 겹침: 같은 이름의 NFC / 풀어 쓴 자모 NFD)
-- =====================================================================================
begin;

create temp table if not exists ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create or replace function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create or replace function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
create or replace function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
create or replace function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create or replace function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_code in sqlerrm) = 0 and sqlstate <> p_code then
      raise exception 'FAIL: % → 기대 %, 실제 % (%)', p_sql, p_code, sqlerrm, sqlstate;
    end if;
    raise notice 'PASS: % → %', left(p_sql, 70), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
-- 판정만 꺼내기
create or replace function pg_temp.st(p text) returns text language sql as $$ select public.nickname_check(p)->>'status' $$;
create or replace function pg_temp.ip(p text) returns void language sql as $$
  select set_config('request.headers', json_build_object('cf-connecting-ip', p, 'x-forwarded-for', p || ', 10.0.0.1')::text, true) $$;

select pg_temp.login('');   -- 앞 시험이 남긴 로그인 지움(01_dryrun 은 한 거래)

-- 준비 --------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000002a1'::uuid, '피리시험', 400),
      ('00000000-0000-4000-8000-0000000002b1'::uuid, 'RunnerQA', 300),
      ('00000000-0000-4000-8000-0000000002c1'::uuid, null, 2),
      ('00000000-0000-4000-8000-0000000002d1'::uuid, 'D시험러너', 200),
      ('00000000-0000-4000-8000-0000000002e1'::uuid, 'E시험러너', 100)) t(id, nick, days) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'nick-qa-' || right(r.id::text, 3) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - make_interval(days => r.days), now());
    insert into auth.identities(provider_id, user_id, identity_data, provider) values (r.id::text, r.id, jsonb_build_object('sub', r.id::text), 'kakao');
    if r.nick is not null then
      insert into public.member_handles(user_id, handle) values (r.id, 'qa_nick_' || right(r.id::text, 3));
      insert into public.profiles(user_id, nickname, signup_completed_at, created_at) values (r.id, r.nick, now() - make_interval(days => r.days), now() - make_interval(days => r.days));
    end if;
  end loop;
  insert into public.user_consents(user_id, consent_type, consent_version, action)
  select '00000000-0000-4000-8000-0000000002c1', consent_type, current_version, 'ACCEPTED' from public.consent_requirements where required_for_signup;
end $$;

-- ===== 0. 모양: 열 · 색인 · 트리거 =====
do $$ begin
  perform pg_temp.ok((select attgenerated = 's' from pg_attribute where attrelid = 'public.profiles'::regclass and attname = 'nickname_norm'), '0 profiles.nickname_norm 은 만든 열');
  perform pg_temp.ok(to_regclass('public.profiles_nickname_norm_unique') is not null
    and (select indisunique from pg_index where indexrelid = 'public.profiles_nickname_norm_unique'::regclass), '0 정규화 닉네임 unique index');
  perform pg_temp.ok(exists (select 1 from pg_trigger where tgname = 'nickname_guard' and tgrelid = 'public.profiles'::regclass and not tgisinternal), '0 nickname_guard 트리거');
  perform pg_temp.ok(not exists (select 1 from public.profiles where nickname_norm is distinct from runningbom_private.nickname_norm(nickname)), '0 열 = 함수(같은 식)');
end $$;

-- ===== 1. 정규화: 앞뒤 빈칸 · NFC · 영문 소문자 =====
do $$ begin
  perform pg_temp.ok(runningbom_private.nickname_norm(E'  PiRi\t') = 'piri', '1 앞뒤 빈칸·탭 없앰 + 소문자');
  perform pg_temp.ok(runningbom_private.nickname_norm(normalize('피리', NFD)) = '피리' and normalize('피리', NFD) <> '피리', '1 풀어 쓴 자모(NFD) = 조합(NFC)');
  perform pg_temp.ok(runningbom_private.nickname_norm('피리 런') = '피리 런', '1 가운데 빈칸은 그대로(규칙에서 막음)');
end $$;

-- ===== 2. 기존 자료 겹침 정리(운영 회원끼리 겹쳐도 migration 이 멈추지 않음) =====
-- 옛 색인(소문자·빈칸 합침)은 NFC 차이를 못 잡음 → 같은 이름 NFC/NFD 두 줄이 운영에 있을 수 있음. 정리 함수가 늦은 쪽에 숫자를 붙임.
drop index public.profiles_nickname_norm_unique;
do $$
declare n integer;
begin
  insert into auth.users(id, email, aud, role, email_confirmed_at, created_at)
  select x.id, 'nick-dup-' || right(x.id::text, 3) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '50 days'
  from unnest(array['00000000-0000-4000-8000-0000000002f1', '00000000-0000-4000-8000-0000000002f2', '00000000-0000-4000-8000-0000000002f3', '00000000-0000-4000-8000-0000000002f4']::uuid[]) x(id);
  insert into public.profiles(user_id, nickname, created_at) values
    ('00000000-0000-4000-8000-0000000002f1', '겹침시험', now() - interval '50 days'),
    ('00000000-0000-4000-8000-0000000002f2', normalize('겹침시험', NFD), now() - interval '10 days'),
    ('00000000-0000-4000-8000-0000000002f3', 'abcdefghijklmn가', now() - interval '50 days'),
    ('00000000-0000-4000-8000-0000000002f4', normalize('abcdefghijklmn가', NFD), now() - interval '9 days');   -- NFD = 16글자(옛 check 끝)
  perform pg_temp.ok((select count(*) from public.profiles where nickname_norm = '겹침시험') = 2, '2 준비: 정규화가 같은 두 줄(NFC·NFD)');
  -- 다음 숫자가 이미 쓰이면 건너뜀: "겹침시험2" 를 다른 사람이 쓰는 중 → 늦은 쪽은 "겹침시험3"
  insert into auth.users(id, email, aud, role, email_confirmed_at) values ('00000000-0000-4000-8000-0000000002f5', 'nick-dup-2f5@example.invalid', 'authenticated', 'authenticated', now());
  insert into public.profiles(user_id, nickname) values ('00000000-0000-4000-8000-0000000002f5', '겹침시험2');
  n := runningbom_private.nickname_dedupe();
  perform pg_temp.ok(n = 2, '2 겹친 2쌍 → 2줄 바꿈');
  perform pg_temp.ok((select nickname from public.profiles where user_id = '00000000-0000-4000-8000-0000000002f1') = '겹침시험', '2 먼저 가입한 쪽은 그대로');
  perform pg_temp.ok((select nickname from public.profiles where user_id = '00000000-0000-4000-8000-0000000002f2') = '겹침시험3', '2 늦은 쪽 = 이름 + 다음 빈 숫자(2 는 쓰는 중 → 3)');
  perform pg_temp.ok((select nickname from public.profiles where user_id = '00000000-0000-4000-8000-0000000002f4') = 'abcdefghijklmn가2', '2 새 이름은 NFC + 숫자, 16자 안(옛 check)');
  perform pg_temp.ok((select count(*) from runningbom_private.nickname_history where reason = 'dedupe' and reserved_until <= now()
    and user_id in ('00000000-0000-4000-8000-0000000002f2', '00000000-0000-4000-8000-0000000002f4')) = 2, '2 바꾼 것 기록(dedupe, 예약 없음)');
  perform pg_temp.ok(runningbom_private.nickname_dedupe() = 0, '2 다시 돌려도 0');
end $$;
create unique index profiles_nickname_norm_unique on public.profiles(nickname_norm);
do $$ begin
  perform pg_temp.expect_error($q$insert into public.profiles(user_id, nickname) values ('00000000-0000-4000-8000-0000000002c1', 'RUNNERqa')$q$, '23505');
  perform pg_temp.expect_error(format($q$insert into public.profiles(user_id, nickname) values ('00000000-0000-4000-8000-0000000002c1', %L)$q$, normalize('피리시험', NFD)), '23505');
end $$;

-- ===== 3. 중복 확인(손님 = 가입 전) =====
reset role; select pg_temp.login(''); select pg_temp.ip('203.0.113.7');
set local role anon;
do $$ begin
  perform pg_temp.ok(pg_temp.st('새이름시험') = 'ok', '3 새 이름 → ok');
  perform pg_temp.ok(pg_temp.st('피리시험') = 'taken', '3 있는 이름 → taken');
  perform pg_temp.ok(pg_temp.st('  피리시험 ') = 'taken', '3 앞뒤 빈칸 = 같은 이름');
  perform pg_temp.ok(pg_temp.st(normalize('피리시험', NFD)) = 'taken', '3 NFD = 같은 이름');
  perform pg_temp.ok(pg_temp.st('runnerqa') = 'taken' and pg_temp.st('RUNNERQA') = 'taken', '3 영문 대소문자 = 같은 이름');
  perform pg_temp.ok(pg_temp.st('피') = 'invalid' and pg_temp.st('가나다라마바사아자차카') = 'invalid', '3 1자 · 11자 → invalid');
  perform pg_temp.ok(pg_temp.st('피리 런') = 'invalid' and pg_temp.st('피리_런') = 'invalid' and pg_temp.st('ㅍㄹ') = 'invalid', '3 빈칸 · 기호 · 자모만 → invalid');
  perform pg_temp.ok(pg_temp.st('') = 'invalid' and pg_temp.st(null) = 'invalid', '3 빈 값 → invalid');
  perform pg_temp.ok(pg_temp.st('로봄공식') = 'banned' and pg_temp.st('Admin7') = 'banned' and pg_temp.st('xROBOMx') = 'banned', '3 사칭 낱말(부분·대소문자) → banned');
  perform pg_temp.ok(pg_temp.st('관리자') = 'banned' and pg_temp.st('씨발러너') = 'banned', '3 운영 사칭 · 욕설 → banned');
  perform pg_temp.ok((select array_agg(k order by k) from jsonb_object_keys(public.nickname_check('피리시험')) k) = array['status'], '3 돌려주는 칸은 status 하나(다른 회원 정보 없음)');
end $$;
-- 속도 제한: 같은 IP 1분 20번, 21번째 막힘, 다른 IP 는 따로
select pg_temp.ip('198.51.100.9');
do $$ declare i integer; begin
  for i in 1..20 loop perform pg_temp.st('속도시험' || i); end loop;
  perform pg_temp.expect_error($q$select public.nickname_check('속도시험21')$q$, 'RATE_LIMITED');
end $$;
select pg_temp.ip('198.51.100.10');
do $$ begin perform pg_temp.ok(pg_temp.st('속도시험22') = 'ok', '3 다른 IP 는 따로 셈'); end $$;
do $$ begin
  perform pg_temp.expect_error($q$select count(*) from runningbom_private.nickname_history$q$, '42501');
  perform pg_temp.expect_error($q$select count(*) from runningbom_private.nickname_check_hits$q$, '42501');
  perform pg_temp.expect_error($q$select public.change_nickname('손님바꿈')$q$, '42501');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from runningbom_private.nickname_check_hits where k like '%203.0.113%' or k like '%198.51%'), '3 IP 원문은 저장 안 함(해시만)');
  perform pg_temp.ok((select count(distinct k) from runningbom_private.nickname_check_hits where k like 'ip:%') = 3, '3 IP 마다 다른 열쇠');
end $$;
-- 로그인한 회원은 회원 id 로 셈(IP 와 따로)
select pg_temp.login('00000000-0000-4000-8000-0000000002b1'); select pg_temp.ip('198.51.100.9');
set local role authenticated;
do $$ declare i integer; begin
  perform pg_temp.ok(pg_temp.st('RunnerQA') = 'ok', '3 회원 본인 지금 이름 → ok(본인은 겹침 아님)');
  for i in 2..20 loop perform pg_temp.st('회원속도' || i); end loop;
  perform pg_temp.expect_error($q$select public.nickname_check('회원속도21')$q$, 'RATE_LIMITED');
end $$;
reset role;

-- ===== 4. 가입 저장(complete_signup): 저장 때 다시 확인 · 먼저 가져가면 NICKNAME_TAKEN =====
select pg_temp.login('00000000-0000-4000-8000-0000000002c1');
set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.complete_signup('피 리', 1990, '서울 마포구')$q$, 'NICKNAME_INVALID');
  perform pg_temp.expect_error($q$select public.complete_signup('로봄러너', 1990, '서울 마포구')$q$, 'NICKNAME_BANNED');
  perform pg_temp.expect_error($q$select public.complete_signup('피리시험', 1990, '서울 마포구')$q$, 'NICKNAME_TAKEN');
  perform pg_temp.expect_error($q$select public.complete_signup('runnerqa', 1990, '서울 마포구')$q$, '23505');
end $$;
reset role;
-- 확인과 저장 사이에 남이 먼저 가져감: 시험용 트리거가 C 의 저장 바로 전에 다른 사람(…02f6)이 같은 이름을 가져가게 함
insert into auth.users(id, email, aud, role, email_confirmed_at) values ('00000000-0000-4000-8000-0000000002f6', 'nick-race@example.invalid', 'authenticated', 'authenticated', now());
create function public.qa_nick_race() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id = '00000000-0000-4000-8000-0000000002c1' and new.nickname = '경주시험' then
    insert into public.profiles(user_id, nickname) values ('00000000-0000-4000-8000-0000000002f6', '경주시험');
  end if;
  return new;
end $$;
create trigger qa_nick_race before insert on public.profiles for each row execute function public.qa_nick_race();
select pg_temp.login('00000000-0000-4000-8000-0000000002c1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.st('경주시험') = 'ok', '4 확인 때는 쓸 수 있음');
  perform pg_temp.expect_error($q$select public.complete_signup('경주시험', 1990, '서울 마포구')$q$, 'NICKNAME_TAKEN');
end $$;
do $$ declare e text; h text; begin
  begin perform public.complete_signup('경주시험', 1990, '서울 마포구');
  exception when others then get stacked diagnostics e = returned_sqlstate, h = pg_exception_hint; end;
  perform pg_temp.ok(e = '23505' and h = '방금 다른 분이 쓰기 시작했어요. 다른 닉네임으로', '4 먼저 가져가면: 23505 + "방금 다른 분이 쓰기 시작했어요" 한 줄');
end $$;
reset role;
drop trigger qa_nick_race on public.profiles;
drop function public.qa_nick_race();
do $$ begin perform pg_temp.ok(not exists (select 1 from public.profiles where user_id = '00000000-0000-4000-8000-0000000002f6'), '4 실패한 저장은 아무것도 안 남김'); end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000002c1');
set local role authenticated;
do $$ declare r jsonb; begin
  r := public.complete_signup(normalize(' 새벽시험C ', NFD), 1990, '서울 마포구');
  perform pg_temp.ok(r->>'nickname' = '새벽시험C', '4 저장: 앞뒤 빈칸 없앰 + NFC');
  perform pg_temp.ok((select nickname from public.profiles where user_id = auth.uid()) = '새벽시험C', '4 profiles 에 NFC 로 저장');
  -- 가입 흐름 안에서 뒤로 가 다른 이름으로 다시 저장 → "바꾸기 30일"로 세지 않음
  r := public.complete_signup('새벽시험씨', 1990, '서울 마포구');
  perform pg_temp.ok((select nickname from public.profiles where user_id = auth.uid()) = '새벽시험씨', '4 가입 중 다시 고르기 됨');
  perform pg_temp.ok((public.get_nickname_status()->>'can_change')::boolean and public.get_nickname_status()->>'next_change_at' is null, '4 가입 중 다시 고르기는 바꾸기로 안 셈');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not exists (select 1 from runningbom_private.nickname_history where user_id = '00000000-0000-4000-8000-0000000002c1'), '4 기록 없음 · 예약 없음');
end $$;

-- ===== 5. 설정에서 바꾸기(change_nickname): 30일에 1번 · 예전 이름 30일 예약 =====
select pg_temp.login('00000000-0000-4000-8000-0000000002d1');
set local role authenticated;
do $$ declare r jsonb; begin
  perform pg_temp.ok((public.get_nickname_status()->>'can_change')::boolean, '5 처음엔 바꿀 수 있음');
  perform pg_temp.expect_error($q$select public.change_nickname('피리시험')$q$, 'NICKNAME_TAKEN');
  perform pg_temp.expect_error($q$select public.change_nickname('관리자D')$q$, 'NICKNAME_BANNED');
  perform pg_temp.expect_error($q$select public.change_nickname('가')$q$, 'NICKNAME_INVALID');
  r := public.change_nickname('D새이름');
  perform pg_temp.ok((r->>'ok')::boolean and (r->>'counted')::boolean and r->>'next_change_at' is not null, '5 바꿈 → 다음은 30일 뒤');
  r := public.change_nickname('d새이름');
  perform pg_temp.ok(not (r->>'counted')::boolean and (select nickname from public.profiles where user_id = auth.uid()) = 'd새이름', '5 대소문자만 바꾸기는 셈 안 함');
  perform pg_temp.expect_error($q$select public.change_nickname('D또바꿈')$q$, 'NICKNAME_CHANGE_TOO_SOON');
  perform pg_temp.ok(not (public.get_nickname_status()->>'can_change')::boolean and public.get_nickname_status()->>'next_change_at' is not null, '5 상태: 아직 못 바꿈 + 다음 날짜');
  perform pg_temp.ok(pg_temp.st('D시험러너') = 'ok', '5 본인의 예전 이름은 본인에게 ok');
end $$;
do $$ declare h text; begin
  begin perform public.change_nickname('D또바꿈'); exception when others then get stacked diagnostics h = pg_exception_hint; end;
  perform pg_temp.ok(h = to_char((now() + interval '30 days') at time zone 'Asia/Seoul', 'YYYY-MM-DD'), '5 막힘 hint = 다음 바꿀 수 있는 날(서울 날짜)');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) from runningbom_private.nickname_history where user_id = '00000000-0000-4000-8000-0000000002d1' and reason = 'change'
    and old_nickname = 'D시험러너' and reserved_until > now() + interval '29 days') = 1, '5 기록 1줄 · 예전 이름 30일 예약');
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000002e1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok(pg_temp.st('D시험러너') = 'taken' and pg_temp.st('d시험러너') = 'taken', '5 남의 예전 이름(30일 안) → taken');
  perform pg_temp.expect_error($q$select public.change_nickname('D시험러너')$q$, 'NICKNAME_TAKEN');
  -- 옛 앱 길(직접 update): 트리거가 같은 규칙
  perform pg_temp.expect_error($q$update public.profiles set nickname = 'D시험러너' where user_id = auth.uid()$q$, 'NICKNAME_TAKEN');
  update public.profiles set nickname = 'E옛앱바꿈' where user_id = auth.uid();
  perform pg_temp.ok((select nickname from public.profiles where user_id = auth.uid()) = 'E옛앱바꿈', '5 옛 앱 길 첫 바꾸기 됨');
  perform pg_temp.expect_error($q$update public.profiles set nickname = 'E또바꿈' where user_id = auth.uid()$q$, 'NICKNAME_CHANGE_TOO_SOON');
  perform pg_temp.ok(pg_temp.st('E시험러너') = 'ok', '5 본인 예전 이름');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) from runningbom_private.nickname_history where user_id = '00000000-0000-4000-8000-0000000002e1' and old_nickname = 'E시험러너') = 1, '5 옛 앱 길도 기록 · 예약');
  -- 운영자·서비스(로그인 없음)는 규칙 밖(고객센터 정정)
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '', true);
  update public.profiles set nickname = 'E운영정정' where user_id = '00000000-0000-4000-8000-0000000002e1';
  perform pg_temp.ok((select nickname from public.profiles where user_id = '00000000-0000-4000-8000-0000000002e1') = 'E운영정정', '5 운영자 정정은 30일 규칙 밖');
  -- 31일 지남
  update runningbom_private.nickname_history set changed_at = changed_at - interval '31 days', reserved_until = reserved_until - interval '31 days'
   where user_id = '00000000-0000-4000-8000-0000000002d1';
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000002e1');
set local role authenticated;
do $$ begin perform pg_temp.ok(pg_temp.st('D시험러너') = 'ok', '5 30일 지나면 예전 이름 풀림'); end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000002d1');
set local role authenticated;
do $$ begin
  perform pg_temp.ok((public.get_nickname_status()->>'can_change')::boolean, '5 30일 지나면 다시 바꿀 수 있음');
  perform pg_temp.ok((public.change_nickname('D셋째이름')->>'ok')::boolean, '5 30일 뒤 바꾸기 됨');
end $$;
reset role;

-- ===== 6. 권한 · 잠금 =====
do $$ begin
  perform pg_temp.ok(not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where p.prosecdef and p.proname in ('nickname_check', 'change_nickname', 'get_nickname_status', 'complete_signup', 'nickname_guard', 'nickname_dedupe', 'nickname_verdict')
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}'::text[])) c where c like 'search_path=%')), '6 SECURITY DEFINER 함수 search_path 고정');
  perform pg_temp.ok(has_function_privilege('anon', 'public.nickname_check(text)', 'execute') and has_function_privilege('authenticated', 'public.nickname_check(text)', 'execute'), '6 확인은 손님·회원 모두');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.change_nickname(text)', 'execute') and not has_function_privilege('anon', 'public.get_nickname_status()', 'execute'), '6 바꾸기·상태는 회원만');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.nickname_dedupe()', 'execute')
    and not has_function_privilege('authenticated', 'runningbom_private.nickname_verdict(text, uuid)', 'execute'), '6 정리·판정 속 함수는 API 로 못 부름');
  perform pg_temp.ok(not has_table_privilege('authenticated', 'runningbom_private.nickname_history', 'select')
    and not has_table_privilege('anon', 'runningbom_private.nickname_check_hits', 'select'), '6 기록·속도 표는 API 로 못 읽음');
  perform pg_temp.ok((select relrowsecurity from pg_class where oid = 'runningbom_private.nickname_history'::regclass)
    and (select relrowsecurity from pg_class where oid = 'runningbom_private.nickname_check_hits'::regclass), '6 새 표 RLS 켜짐');
end $$;

do $$ begin raise notice 'ALL PASS — v24_nickname_unique'; end $$;
rollback;
