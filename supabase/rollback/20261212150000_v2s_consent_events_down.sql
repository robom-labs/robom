-- 되돌리기: 20261212150000_v2s_consent_events.sql
-- 1) 새 표 줄을 보관 표 runningbom_private.user_consent_events_backup 으로 옮겨 둠(되돌릴 때마다 그때 줄을 더함 · 지우지 않음).
-- 2) record_user_consent 를 옛 몸(20261018090404_vnext_social_foundation 원문)으로.
-- 3) 새 함수 · 트리거 · 표를 지움. user_consents 는 건드리지 않음.
-- 다시 적용하면 새 표는 빈 채로 다시 생김. 보관 줄을 되살리려면(손으로, 새 id):
--   insert into public.user_consent_events(user_id, consent_type, consent_version, action, created_at)
--   select user_id, consent_type, consent_version, action, created_at from runningbom_private.user_consent_events_backup b
--   where exists (select 1 from auth.users u where u.id = b.user_id) order by created_at, id;
begin;

create table if not exists runningbom_private.user_consent_events_backup (
  id bigint not null,
  user_id uuid not null references auth.users(id) on delete cascade,  -- 탈퇴하면 보관 줄도 같이 지워짐
  consent_type text not null,
  consent_version text not null,
  action text not null,
  created_at timestamptz not null,
  backed_up_at timestamptz not null default now()
);
revoke all on table runningbom_private.user_consent_events_backup from public, anon, authenticated;

do $$
begin
  if to_regclass('public.user_consent_events') is not null then
    insert into runningbom_private.user_consent_events_backup(id, user_id, consent_type, consent_version, action, created_at)
    select id, user_id, consent_type, consent_version, action, created_at from public.user_consent_events;
  end if;
end $$;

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

drop function if exists public.my_consent_state();
drop function if exists public.record_consent_event(text, text, text);
drop function if exists runningbom_private.consent_event_add(uuid, text, text, text);
drop function if exists runningbom_private.consent_state_of(uuid, text);
-- 표를 지우면 트리거·정책·색인도 같이 지워짐(트리거가 지우기를 막지 않음: drop table 은 행 지우기가 아님).
drop table if exists public.user_consent_events;
drop function if exists runningbom_private.consent_events_append_only();

commit;
