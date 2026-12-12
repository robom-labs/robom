-- v2s 동의 기록 쌓기 표 user_consent_events — 더하기만(앱 19-A1 동의 거두기와 짝)
--
-- 왜: user_consents 는 (사람, 종류, 판, 동작)이 하나뿐이고 record_user_consent 는 on conflict do nothing.
--     그래서 동의 → 거두기 → 다시 동의(같은 판)이면 다시 동의한 줄이 안 생겨 새 폰에서 "거둔 상태"로 읽힘.
-- 무엇:
--   1. 새 표 public.user_consent_events — 동의·거두기를 일어난 차례대로 쌓기만 함(고치기·지우기 막음, 계정 삭제 cascade 만 통과).
--      칸 이름·값 규칙은 user_consents 와 같음(consent_type 2~80자 · consent_version 1~40자). 동작은 'accept' | 'withdraw'.
--   2. public.record_consent_event(p_consent_type, p_consent_version, p_action) — 내 줄만 씀(user_id = auth.uid() 를 함수가 넣음).
--      지금 상태와 같은 판·같은 동작이면 새 줄을 쓰지 않음(앱 다시 보내기에 줄이 늘지 않게). 돌려줌 = 그 종류의 지금 상태 jsonb.
--   3. public.my_consent_state() — 종류마다 마지막 상태(consent_type, consent_version, state 'accepted'|'withdrawn', decided_at).
--      옛 표 user_consents 줄도 같은 시간 줄에 넣어 읽음(ACCEPTED = 동의, REVOKED = 거둠). 같은 시각이면 새 표가 이김.
--      → 새 표 줄이 없는 옛 회원은 옛 ACCEPTED 시각 그대로 'accepted'.
--   4. record_user_consent 같은 이름·같은 인자로 다시 만듦: 옛 동작(옛 표 줄 쓰기 · 같은 id 돌려줌) 그대로 + 새 표에도 한 줄(지금 상태와 같으면 안 씀).
-- 안 바꾸는 것: user_consents 표·줄·제약, required_consents_ok · RULES_REQUIRED 같은 옛 문지기(옛 표만 읽음).
-- 되돌리기: supabase/rollback/20261212150000_v2s_consent_events_down.sql (새 표 줄은 runningbom_private 보관 표로 옮긴 뒤 지움)
begin;

-- 1. 표 ----------------------------------------------------------------------------------------------------
create table if not exists public.user_consent_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (char_length(consent_type) between 2 and 80),
  consent_version text not null check (char_length(consent_version) between 1 and 40),
  action text not null check (action in ('accept', 'withdraw')),
  created_at timestamptz not null default now()
);
create index if not exists user_consent_events_user_type_idx
  on public.user_consent_events(user_id, consent_type, created_at desc, id desc);

alter table public.user_consent_events enable row level security;
revoke all on table public.user_consent_events from public, anon, authenticated;
grant select on table public.user_consent_events to authenticated;
-- 쓰기는 record_consent_event(security definer)로만. 정책은 표를 직접 열어 줄 때를 대비해 본인 줄만.
drop policy if exists user_consent_events_own_read on public.user_consent_events;
create policy user_consent_events_own_read on public.user_consent_events for select to authenticated
  using (user_id = auth.uid());
drop policy if exists user_consent_events_own_insert on public.user_consent_events;
create policy user_consent_events_own_insert on public.user_consent_events for insert to authenticated
  with check (user_id = auth.uid());

-- 2. 쌓기만: 고치기·지우기·비우기 막음. 지우기는 auth.users 줄이 이미 없을 때(= 계정 삭제 cascade)만 통과.
create or replace function runningbom_private.consent_events_append_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from auth.users u where u.id = old.user_id) then
      return old;
    end if;
  end if;
  raise exception 'CONSENT_EVENTS_APPEND_ONLY' using errcode = '42501', hint = '동의 기록은 쌓기만 함';
end $$;
revoke all on function runningbom_private.consent_events_append_only() from public, anon, authenticated;

drop trigger if exists user_consent_events_append_only on public.user_consent_events;
create trigger user_consent_events_append_only before update or delete on public.user_consent_events
  for each row execute function runningbom_private.consent_events_append_only();
drop trigger if exists user_consent_events_no_truncate on public.user_consent_events;
create trigger user_consent_events_no_truncate before truncate on public.user_consent_events
  for each statement execute function runningbom_private.consent_events_append_only();

-- 3. 한 사람·한 종류의 지금 상태(새 표 + 옛 표를 한 시간 줄로). 같은 시각이면 새 표, 새 표 안에서는 나중 id.
create or replace function runningbom_private.consent_state_of(p_user uuid, p_type text)
returns table(consent_type text, consent_version text, state text, decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.consent_type, t.consent_version,
         case when t.action = 'accept' then 'accepted' else 'withdrawn' end, t.at
  from (
    select e.consent_type, e.consent_version, e.action, e.created_at as at, 1 as src, e.id as seq
    from public.user_consent_events e
    where e.user_id = p_user and (p_type is null or e.consent_type = p_type)
    union all
    select c.consent_type, c.consent_version, case c.action when 'ACCEPTED' then 'accept' else 'withdraw' end, c.occurred_at, 0, 0
    from public.user_consents c
    where c.user_id = p_user and (p_type is null or c.consent_type = p_type)
  ) t
  order by t.at desc, t.src desc, t.seq desc
  limit 1;
$$;
revoke all on function runningbom_private.consent_state_of(uuid, text) from public, anon, authenticated;

-- 새 표에 한 줄(지금 상태가 같은 판·같은 동작이면 안 씀). 돌려줌 = 새로 썼나.
create or replace function runningbom_private.consent_event_add(p_user uuid, p_type text, p_version text, p_action text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_now record;
begin
  select * into v_now from runningbom_private.consent_state_of(p_user, p_type);
  if found and v_now.consent_version = p_version
     and v_now.state = (case p_action when 'accept' then 'accepted' else 'withdrawn' end) then
    return false;
  end if;
  insert into public.user_consent_events(user_id, consent_type, consent_version, action)
  values (p_user, p_type, p_version, p_action);
  return true;
end $$;
revoke all on function runningbom_private.consent_event_add(uuid, text, text, text) from public, anon, authenticated;

-- 4. 앱·웹이 부르는 함수 -------------------------------------------------------------------------------------
-- 오류: AUTH_REQUIRED(42501) 로그인 없음 · ACCOUNT_NOT_WRITABLE(42501) 탈퇴 대기 중 동의(거두기는 됨)
--       INVALID_CONSENT(P0001) 종류·판·동작 모양이 틀림 · RATE_LIMITED(P0001) 1분 30줄 넘음
create or replace function public.record_consent_event(p_consent_type text, p_consent_version text, p_action text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_type text := upper(trim(coalesce(p_consent_type, '')));
  v_version text := trim(coalesce(p_consent_version, ''));
  v_action text := case lower(trim(coalesce(p_action, '')))
                     when 'accept' then 'accept' when 'accepted' then 'accept'
                     when 'withdraw' then 'withdraw' when 'revoked' then 'withdraw' else null end;
  v_recorded boolean;
  v_now record;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if v_action is null
     or v_type !~ '^[A-Z][A-Z0-9_]{1,79}$'
     or v_version !~ '^[0-9A-Za-z][0-9A-Za-z._-]{0,39}$' then
    perform runningbom_private.fail('INVALID_CONSENT', '종류 · 판 · accept|withdraw');
  end if;
  -- 동의는 쓸 수 있는 계정만(옛 record_user_consent 와 같음). 거두기는 탈퇴 대기 중에도 받음.
  if v_action = 'accept' and not public.account_can_write() then
    raise exception 'ACCOUNT_NOT_WRITABLE' using errcode = '42501';
  end if;
  if (select count(*) from public.user_consent_events e
      where e.user_id = v_uid and e.created_at > now() - interval '1 minute') >= 30 then
    perform runningbom_private.fail('RATE_LIMITED', '1분 30줄');
  end if;
  v_recorded := runningbom_private.consent_event_add(v_uid, v_type, v_version, v_action);
  select * into v_now from runningbom_private.consent_state_of(v_uid, v_type);
  return jsonb_build_object('consent_type', v_now.consent_type, 'consent_version', v_now.consent_version,
    'state', v_now.state, 'decided_at', v_now.decided_at, 'recorded', v_recorded);
end $$;
revoke all on function public.record_consent_event(text, text, text) from public, anon, authenticated;
grant execute on function public.record_consent_event(text, text, text) to authenticated;

create or replace function public.my_consent_state()
returns table(consent_type text, consent_version text, state text, decided_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return query
    select s.consent_type, s.consent_version, s.state, s.decided_at
    from (select distinct k.consent_type as kind
          from (select e.consent_type from public.user_consent_events e where e.user_id = v_uid
                union select c.consent_type from public.user_consents c where c.user_id = v_uid) k) kinds
    cross join lateral runningbom_private.consent_state_of(v_uid, kinds.kind) s
    order by s.consent_type;
end $$;
revoke all on function public.my_consent_state() from public, anon, authenticated;
grant execute on function public.my_consent_state() to authenticated;

-- 5. record_user_consent: 같은 이름·같은 인자·같은 돌려줌. 옛 몸 그대로 + 새 표 한 줄(더하기만).
create or replace function public.record_user_consent(
  next_consent_type text,
  next_consent_version text,
  next_action text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  consent_id uuid;
begin
  if caller_id is null or not public.account_can_write() then
    raise exception 'account is not writable';
  end if;
  if char_length(trim(next_consent_type)) not between 2 and 80
    or char_length(trim(next_consent_version)) not between 1 and 40
    or next_action not in ('ACCEPTED', 'REVOKED') then
    raise exception 'invalid consent event';
  end if;

  -- v2s 더함: 새 표에도 한 줄(옛 줄을 쓰기 전 상태와 같으면 안 씀). 같은 판 다시 동의가 옛 표에서 사라지던 것을 새 표가 받음.
  perform runningbom_private.consent_event_add(caller_id, trim(next_consent_type), trim(next_consent_version),
    case next_action when 'ACCEPTED' then 'accept' else 'withdraw' end);

  insert into public.user_consents(user_id, consent_type, consent_version, action)
  values (caller_id, trim(next_consent_type), trim(next_consent_version), next_action)
  on conflict (user_id, consent_type, consent_version, action)
  do nothing
  returning id into consent_id;
  if consent_id is null then
    select id into consent_id
    from public.user_consents
    where user_id = caller_id
      and consent_type = trim(next_consent_type)
      and consent_version = trim(next_consent_version)
      and action = next_action;
  end if;
  return consent_id;
end;
$$;

-- 권한은 create or replace 가 그대로 둠(authenticated 실행 · public 없음).

commit;
