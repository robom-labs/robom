-- =====================================================================================
-- v2s_consent_events 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s_consent_events'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261212150000 까지).
-- 사람: A …a1 · B …b1 · L …c1(옛 표 줄만 있는 옛 회원) · Z …d1(지울 계정)
-- 번호: 1 권한·RLS · 2 남의 줄 못 씀 · 3 동의→거두기→다시 동의 · 4 옛 줄만 · 5 쌓기만 · 6 계정 삭제 cascade
--       7 record_user_consent 옛 동작 + 새 표 · 8 잘못된 값 · 9 탈퇴 대기 · 10 1분 한도
-- =====================================================================================
begin;

create function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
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

-- 준비 ------------------------------------------------------------------------------------------------
insert into auth.users(id, email, aud, role, email_confirmed_at)
select id, 'ce-qa-' || right(id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now()
from unnest(array['00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1',
                  '00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000d1']::uuid[]) id;
-- L: 옛 표 줄만(이 migration 전에 가입한 회원과 같음 — 새 표 줄 없음)
insert into public.user_consents(user_id, consent_type, consent_version, action, occurred_at) values
  ('00000000-0000-4000-8000-0000000000c1', 'TERMS', '2026-12-v1', 'ACCEPTED', '2026-12-01 09:00+09'),
  ('00000000-0000-4000-8000-0000000000c1', 'MARKETING_PUSH', '2026-12-v1', 'ACCEPTED', '2026-12-01 09:00+09'),
  ('00000000-0000-4000-8000-0000000000c1', 'MARKETING_PUSH', '2026-12-v1', 'REVOKED', '2026-12-02 09:00+09');

-- 1. 권한 · RLS ---------------------------------------------------------------------------------------------
select pg_temp.ok((select relrowsecurity from pg_class where oid = 'public.user_consent_events'::regclass), '1-1 RLS 켜짐');
select pg_temp.ok(not has_table_privilege('authenticated', 'public.user_consent_events', 'INSERT'), '1-2 회원 직접 insert 권한 없음(함수로만)');
select pg_temp.ok(not has_table_privilege('authenticated', 'public.user_consent_events', 'UPDATE')
              and not has_table_privilege('authenticated', 'public.user_consent_events', 'DELETE')
              and not has_table_privilege('authenticated', 'public.user_consent_events', 'TRUNCATE'), '1-3 회원 update · delete · truncate 권한 없음');
select pg_temp.ok(not has_table_privilege('anon', 'public.user_consent_events', 'SELECT'), '1-4 손님 읽기 권한 없음');
select pg_temp.ok(not has_function_privilege('anon', 'public.record_consent_event(text, text, text)', 'EXECUTE')
              and not has_function_privilege('anon', 'public.my_consent_state()', 'EXECUTE'), '1-5 손님은 두 함수 못 부름');
select pg_temp.ok(has_function_privilege('authenticated', 'public.record_consent_event(text, text, text)', 'EXECUTE')
              and has_function_privilege('authenticated', 'public.my_consent_state()', 'EXECUTE')
              and has_function_privilege('authenticated', 'public.record_user_consent(text, text, text)', 'EXECUTE'), '1-6 회원은 세 함수 부름');
select pg_temp.ok(not has_function_privilege('authenticated', 'runningbom_private.consent_event_add(uuid, text, text, text)', 'EXECUTE')
              and not has_function_privilege('authenticated', 'runningbom_private.consent_state_of(uuid, text)', 'EXECUTE'), '1-7 속 함수는 회원이 못 부름');

-- A · B 가 한 줄씩 씀
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.ok((public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'accept') ->> 'state') = 'accepted', '1-8 A 동의 → accepted');
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1');
set local role authenticated;
select pg_temp.ok((public.record_consent_event('NIGHT_PUSH', '2026-12-v1', 'accept') ->> 'recorded')::boolean, '1-9 B 동의 → recorded true');
select pg_temp.ok((select count(*) from public.user_consent_events) = 1
              and (select bool_and(user_id = '00000000-0000-4000-8000-0000000000b1') from public.user_consent_events), '1-10 B 는 자기 줄만 보임');
select pg_temp.ok(not exists (select 1 from public.my_consent_state() where consent_type = 'MARKETING_PUSH'), '1-11 B 상태에 A 의 동의 없음');
reset role;
select pg_temp.login('');
set local role anon;
select pg_temp.expect_error($q$select public.my_consent_state()$q$, '42501');
reset role;
select pg_temp.login('');
set local role authenticated;
select pg_temp.expect_error($q$select public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'withdraw')$q$, 'AUTH_REQUIRED');
select pg_temp.expect_error($q$select * from public.my_consent_state()$q$, 'AUTH_REQUIRED');
reset role;

-- 2. 남의 줄은 못 씀 ----------------------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000000b1');
set local role authenticated;
select pg_temp.expect_error($q$insert into public.user_consent_events(user_id, consent_type, consent_version, action) values ('00000000-0000-4000-8000-0000000000a1', 'MARKETING_PUSH', '2026-12-v1', 'withdraw')$q$, '42501');
select pg_temp.expect_error($q$insert into public.user_consent_events(user_id, consent_type, consent_version, action) values ('00000000-0000-4000-8000-0000000000b1', 'MARKETING_PUSH', '2026-12-v1', 'withdraw')$q$, '42501');
-- 함수에는 사람 인자가 없음: B 가 부른 거두기는 B 줄로만 들어감
select public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'withdraw');
reset role;
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000a1' and action = 'withdraw') = 0
              and (select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000b1' and consent_type = 'MARKETING_PUSH') = 1,
  '2-3 B 의 거두기는 B 줄 · A 는 그대로');
select pg_temp.ok((select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                   where n.nspname = 'public' and p.proname = 'record_consent_event'
                     and pg_get_function_identity_arguments(p.oid) = 'p_consent_type text, p_consent_version text, p_action text') = 1, '2-4 record_consent_event 인자 = 종류 · 판 · 동작뿐(사람 인자 없음)');

-- 3. 동의 → 거두기 → 다시 동의(같은 판) ------------------------------------------------------------------------
-- 한 거래 안은 now() 가 같아서, 시각이 흐른 것처럼 보이게 줄마다 created_at 을 따로 넣음(시험만 · 소유자 권한).
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.ok((public.record_consent_event('LBS', '2026-12-v1', 'accept') ->> 'state') = 'accepted', '3-1 LBS 동의');
select pg_temp.ok((public.record_consent_event('LBS', '2026-12-v1', 'accept') ->> 'recorded')::boolean = false, '3-2 같은 동의 다시 보내면 새 줄 안 씀');
reset role;
alter table public.user_consent_events disable trigger user_consent_events_append_only;
update public.user_consent_events set created_at = '2026-11-01 10:00+09' where user_id = '00000000-0000-4000-8000-0000000000a1' and consent_type = 'LBS';
alter table public.user_consent_events enable trigger user_consent_events_append_only;
insert into public.user_consent_events(user_id, consent_type, consent_version, action, created_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'LBS', '2026-12-v1', 'withdraw', '2026-11-01 11:00+09');
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.ok((select state = 'withdrawn' and decided_at = '2026-11-01 11:00+09' from public.my_consent_state() where consent_type = 'LBS'), '3-3 거둔 뒤 = withdrawn(11-01 11:00)');
select pg_temp.ok((public.record_consent_event('LBS', '2026-12-v1', 'accept') ->> 'recorded')::boolean, '3-4 다시 동의 → 새 줄 씀');
select pg_temp.ok((select state = 'accepted' and decided_at = now() and consent_version = '2026-12-v1' from public.my_consent_state() where consent_type = 'LBS'),
  '3-5 다시 동의 = accepted · 마지막 시각(now)');
select pg_temp.ok((select count(*) from public.user_consent_events where consent_type = 'LBS') = 3, '3-6 LBS 줄 3개(동의 · 거둠 · 다시 동의) 다 남음');
-- 같은 시각에 거두기와 다시 동의가 있어도 나중 줄(id)이 이김
select public.record_consent_event('LBS', '2026-12-v1', 'withdraw');
select pg_temp.ok((select state from public.my_consent_state() where consent_type = 'LBS') = 'withdrawn', '3-7 같은 시각 거두기 = withdrawn');
select public.record_consent_event('LBS', '2026-12-v1', 'accept');
select pg_temp.ok((select state from public.my_consent_state() where consent_type = 'LBS') = 'accepted', '3-8 같은 시각 다시 동의 = accepted');
-- 새 판 동의는 판이 바뀜
select pg_temp.ok((public.record_consent_event('LBS', '2027-01-v2', 'accept') ->> 'consent_version') = '2027-01-v2', '3-9 새 판 동의 = 새 판');
reset role;

-- 4. 옛 표 줄만 있는 옛 회원 -------------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000000c1');
set local role authenticated;
select pg_temp.ok((select state = 'accepted' and decided_at = '2026-12-01 09:00+09' and consent_version = '2026-12-v1'
                   from public.my_consent_state() where consent_type = 'TERMS'), '4-1 옛 ACCEPTED 만 = accepted · 그 시각');
select pg_temp.ok((select state = 'withdrawn' and decided_at = '2026-12-02 09:00+09' from public.my_consent_state() where consent_type = 'MARKETING_PUSH'),
  '4-2 옛 REVOKED 가 더 늦으면 = withdrawn');
select pg_temp.ok((select count(*) from public.my_consent_state()) = 2, '4-3 종류 2개');
select pg_temp.ok((select count(*) from public.user_consent_events) = 0, '4-4 읽기만으로 새 표 줄 안 생김');
-- 옛 동의 위에 새 표로 거두기 → withdrawn, 옛 표는 그대로
select public.record_consent_event('TERMS', '2026-12-v1', 'withdraw');
select pg_temp.ok((select state from public.my_consent_state() where consent_type = 'TERMS') = 'withdrawn', '4-5 옛 동의 위 새 거두기 = withdrawn');
-- 옛 함수로 다시 동의(옛 표는 줄이 이미 있어 아무것도 안 씀) → 새 표가 받아 accepted
select public.record_user_consent('TERMS', '2026-12-v1', 'ACCEPTED');
select pg_temp.ok((select state = 'accepted' and decided_at = now() from public.my_consent_state() where consent_type = 'TERMS'), '4-6 옛 함수 다시 동의도 = accepted(새 표)');
reset role;
select pg_temp.ok((select count(*) from public.user_consents where user_id = '00000000-0000-4000-8000-0000000000c1') = 3, '4-7 옛 표 줄 3개 그대로(안 바꿈)');

-- 5. 쌓기만 ---------------------------------------------------------------------------------------------
select pg_temp.expect_error($q$update public.user_consent_events set action = 'accept' where action = 'withdraw'$q$, 'CONSENT_EVENTS_APPEND_ONLY');
select pg_temp.expect_error($q$delete from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000a1'$q$, 'CONSENT_EVENTS_APPEND_ONLY');
select pg_temp.expect_error($q$truncate public.user_consent_events$q$, 'CONSENT_EVENTS_APPEND_ONLY');
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.expect_error($q$update public.user_consent_events set action = 'accept'$q$, '42501');
select pg_temp.expect_error($q$delete from public.user_consent_events$q$, '42501');
reset role;
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000a1') = 7, '5-6 A 줄 7개 그대로');

-- 6. 계정 삭제 cascade -----------------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000000d1');
set local role authenticated;
select public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'accept');
select public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'withdraw');
select public.record_user_consent('TERMS', '2026-12-v1', 'ACCEPTED');
reset role;
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000d1') = 3, '6-1 Z 줄 3개');
delete from auth.users where id = '00000000-0000-4000-8000-0000000000d1';
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000d1') = 0
              and (select count(*) from public.user_consents where user_id = '00000000-0000-4000-8000-0000000000d1') = 0, '6-2 계정 지우면 새 표 · 옛 표 줄 같이 지워짐');
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000a1') = 7, '6-3 남의 줄은 그대로');
-- 탈퇴 일꾼 함수(process_account_deletions)로 지워도 됨
do $$
begin
  if to_regprocedure('runningbom_private.process_account_deletions()') is not null then
    insert into public.deletion_jobs(user_id, status) values ('00000000-0000-4000-8000-0000000000b1', 'REQUESTED');
    perform runningbom_private.process_account_deletions();
    perform pg_temp.ok(not exists (select 1 from auth.users where id = '00000000-0000-4000-8000-0000000000b1')
                   and not exists (select 1 from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000b1'), '6-4 탈퇴 일꾼으로 지워도 cascade 통과');
  else
    raise notice 'PASS: 6-4 탈퇴 일꾼 함수 없음(이 DB) — 6-2 로 확인';
  end if;
end $$;

-- 7. record_user_consent 옛 동작 그대로 + 새 표 ----------------------------------------------------------------
create temp table ids(k text primary key, v uuid);
grant all on ids to authenticated;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
insert into ids values ('first', public.record_user_consent('HEALTH_DATA', '2026-12-v1', 'ACCEPTED'));
insert into ids values ('again', public.record_user_consent('HEALTH_DATA', '2026-12-v1', 'ACCEPTED'));
reset role;
select pg_temp.ok((select v from ids where k = 'first') = (select v from ids where k = 'again')
              and (select v from ids where k = 'first') = (select id from public.user_consents where user_id = '00000000-0000-4000-8000-0000000000a1' and consent_type = 'HEALTH_DATA'),
  '7-1 같은 동의 두 번 = 같은 옛 줄 id(옛 동작)');
select pg_temp.ok((select count(*) from public.user_consents where user_id = '00000000-0000-4000-8000-0000000000a1' and consent_type = 'HEALTH_DATA') = 1, '7-2 옛 표 줄 1개(옛 동작)');
select pg_temp.ok((select count(*) from public.user_consent_events where user_id = '00000000-0000-4000-8000-0000000000a1' and consent_type = 'HEALTH_DATA' and action = 'accept') = 1,
  '7-3 새 표 동의 1개(두 번째는 안 씀)');
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select public.record_user_consent('HEALTH_DATA', '2026-12-v1', 'REVOKED');
select pg_temp.ok((select state from public.my_consent_state() where consent_type = 'HEALTH_DATA') = 'withdrawn', '7-4 옛 함수 REVOKED = withdrawn');
select pg_temp.expect_error($q$select public.record_user_consent('HEALTH_DATA', '2026-12-v1', 'accept')$q$, 'invalid consent event');
select pg_temp.expect_error($q$select public.record_user_consent('H', '2026-12-v1', 'ACCEPTED')$q$, 'invalid consent event');
reset role;
select pg_temp.login('');
set local role authenticated;
select pg_temp.expect_error($q$select public.record_user_consent('TERMS', '2026-12-v1', 'ACCEPTED')$q$, 'account is not writable');
reset role;

-- 8. 잘못된 값 ------------------------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.expect_error($q$select public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'maybe')$q$, 'INVALID_CONSENT');
select pg_temp.expect_error($q$select public.record_consent_event('마케팅', '2026-12-v1', 'accept')$q$, 'INVALID_CONSENT');
select pg_temp.expect_error($q$select public.record_consent_event('MARKETING_PUSH', '', 'accept')$q$, 'INVALID_CONSENT');
select pg_temp.expect_error($q$select public.record_consent_event('MARKETING_PUSH', repeat('1', 41), 'accept')$q$, 'INVALID_CONSENT');
select pg_temp.expect_error($q$select public.record_consent_event(null, '2026-12-v1', 'accept')$q$, 'INVALID_CONSENT');
select pg_temp.ok((public.record_consent_event(' night_push ', '2026-12-v1', 'REVOKED') ->> 'consent_type') = 'NIGHT_PUSH', '8-6 종류는 대문자로 · REVOKED = withdraw');
select pg_temp.ok((select state from public.my_consent_state() where consent_type = 'NIGHT_PUSH') = 'withdrawn', '8-7 NIGHT_PUSH = withdrawn');
reset role;

-- 9. 탈퇴 대기 중: 동의는 막고 거두기는 받음 -----------------------------------------------------------------
insert into public.deletion_jobs(user_id, status) values ('00000000-0000-4000-8000-0000000000a1', 'REQUESTED');
select pg_temp.login('00000000-0000-4000-8000-0000000000a1');
set local role authenticated;
select pg_temp.expect_error($q$select public.record_consent_event('NIGHT_PUSH', '2026-12-v1', 'accept')$q$, 'ACCOUNT_NOT_WRITABLE');
select pg_temp.ok((public.record_consent_event('MARKETING_PUSH', '2026-12-v1', 'withdraw') ->> 'state') = 'withdrawn', '9-2 탈퇴 대기 중에도 거두기 됨');
reset role;

-- 10. 1분 30줄 ------------------------------------------------------------------------------------------
select pg_temp.login('00000000-0000-4000-8000-0000000000c1');
set local role authenticated;
do $$
declare i integer;
begin
  -- L 은 4장에서 2줄 씀 → 28줄 더 = 30줄
  for i in 1..28 loop
    perform public.record_consent_event('NIGHT_PUSH', '2026-12-v1', case when i % 2 = 1 then 'accept' else 'withdraw' end);
  end loop;
end $$;
select pg_temp.ok((select count(*) from public.user_consent_events) = 30, '10-1 L 30줄');
select pg_temp.expect_error($q$select public.record_consent_event('NIGHT_PUSH', '2026-12-v1', 'accept')$q$, 'RATE_LIMITED');
-- 옛 함수(가입 화면 · 방 규칙)는 한도와 관계없이 옛 동작
select pg_temp.ok(public.record_user_consent('PRIVACY', '2026-12-v1', 'ACCEPTED') is not null, '10-3 옛 함수는 한도 밖');
reset role;

do $$ begin raise notice 'ALL PASS — v2s_consent_events'; end $$;
rollback;
