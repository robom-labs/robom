-- 내 신고 취소. 더하기만(표와 있는 함수는 안 고침).
--   cancel_my_report(kind, target): kind 는 CHAT, POST, COMMENT, PROFILE. 내 신고 한 줄만 지움. 다시 신고할 수 있음. 신고당한 사람에게는 아무 알림도 없음.
--     이미 정해졌거나 이미 모두에게 가려졌으면 REPORT_DECIDED, 신고한 적이 없으면 REPORT_NOT_FOUND.
--   취소한 신고도 신고 횟수(톡 한 시간 20번, 글과 사람 한 시간 10번)에 셈. 그래서 취소한 때와 종류만 하루 둠(무엇을 신고했는지는 안 적음).
-- 먼저 있어야 하는 것: 20261210090700. 되돌리기: supabase/rollback/20261227097000_v2s_report_cancel_down.sql
begin;

create table if not exists runningbom_private.report_cancels (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('CHAT', 'POST', 'COMMENT', 'PROFILE')),
  created_at timestamptz not null default now()
);
create index if not exists report_cancels_user_idx on runningbom_private.report_cancels(user_id, created_at);
alter table runningbom_private.report_cancels enable row level security;
revoke all on runningbom_private.report_cancels from public, anon, authenticated;

create or replace function public.cancel_my_report(p_kind text, p_target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_at timestamptz; v_status text; v_open boolean;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('CHAT', 'POST', 'COMMENT', 'PROFILE') or p_target is null then perform runningbom_private.fail('REPORT_NOT_FOUND', '신고한 적 없음'); end if;
  -- 세 번째 신고가 같은 때에 들어와 가려지는 것과 겹치지 않게, 신고가 쓰는 것과 같은 자물쇠.
  perform pg_advisory_xact_lock(hashtextextended(p_target::text, 2));
  if p_kind = 'CHAT' then
    select m.status into v_status from public.chat_messages m where m.id = p_target for update;
    select c.id, c.created_at into v_id, v_at from public.chat_reports c where c.reporter_id = v_uid and c.message_id = p_target for update;
    if v_id is null then perform runningbom_private.fail('REPORT_NOT_FOUND', '신고한 적 없음'); end if;
    v_open := v_status = 'ACTIVE' and not exists (select 1 from runningbom_private.report_decisions d where d.target_type = 'CHAT' and d.target_id = p_target and d.decided_at >= v_at);
  else
    select r.id, r.status in ('OPEN', 'REVIEWING') into v_id, v_open from public.reports r
      where r.reporter_id = v_uid and r.target_type = p_kind and r.target_id = p_target order by r.created_at desc limit 1 for update;
    if v_id is null then perform runningbom_private.fail('REPORT_NOT_FOUND', '신고한 적 없음'); end if;
    if p_kind = 'POST' then v_open := v_open and exists (select 1 from public.posts p where p.id = p_target and p.status = 'ACTIVE');
    elsif p_kind = 'COMMENT' then v_open := v_open and exists (select 1 from public.comments c where c.id = p_target and c.status = 'ACTIVE'); end if;
  end if;
  if not coalesce(v_open, false) then perform runningbom_private.fail('REPORT_DECIDED', '이미 정해짐'); end if;
  if p_kind = 'CHAT' then delete from public.chat_reports where id = v_id; else delete from public.reports where id = v_id; end if;
  delete from runningbom_private.report_cancels where created_at < now() - interval '1 day';
  insert into runningbom_private.report_cancels(user_id, kind) values (v_uid, p_kind);
end $$;

-- 취소한 만큼도 신고 횟수에 셈. 지금 있는 횟수 막기는 그대로 두고 하나 더 봄.
create or replace function runningbom_private.report_cancel_rate_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_gone integer; v_now integer; v_chat boolean := tg_table_name = 'chat_reports';
begin
  select count(*) into v_gone from runningbom_private.report_cancels c
    where c.user_id = new.reporter_id and c.created_at > now() - interval '1 hour' and (c.kind = 'CHAT') = v_chat;
  if v_gone = 0 then return new; end if;
  if v_chat then select count(*) into v_now from public.chat_reports where reporter_id = new.reporter_id and created_at > now() - interval '1 hour';
  else select count(*) into v_now from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 hour'; end if;
  if v_gone + v_now >= (case when v_chat then 20 else 10 end) then perform runningbom_private.fail('REPORT_RATE_LIMIT', '신고는 잠시 뒤에'); end if;
  return new;
end $$;
drop trigger if exists report_cancel_rate_guard on public.chat_reports;
create trigger report_cancel_rate_guard before insert on public.chat_reports for each row execute function runningbom_private.report_cancel_rate_guard();
drop trigger if exists report_cancel_rate_guard on public.reports;
create trigger report_cancel_rate_guard before insert on public.reports for each row execute function runningbom_private.report_cancel_rate_guard();

revoke all on function runningbom_private.report_cancel_rate_guard() from public, anon, authenticated;
revoke all on function public.cancel_my_report(text, uuid) from public, anon, authenticated;
grant execute on function public.cancel_my_report(text, uuid) to authenticated, service_role;

commit;
