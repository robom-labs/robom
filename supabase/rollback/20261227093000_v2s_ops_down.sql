-- 20261227093000 되돌리기. admin_set_flag 는 앞의 세 이름만 받던 것으로 돌려놓음.
begin;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.unschedule('runningbom-ops-purge'); end if;
end $$;
drop function if exists public.report_ui_error(text, text, text, text, text), public.admin_list_ui_errors(integer), public.admin_space(), runningbom_private.ops_daily_purge();
drop table if exists runningbom_private.ui_errors;
delete from public.feature_flags where key = 'ops.ui_errors';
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
commit;
