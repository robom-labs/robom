-- 운영에 드는 것. 더하기만. 넣어도 화면 오류 받기는 꺼져 있음(스위치 ops.ui_errors).
--   1. 화면 오류 알림: 종류, 화면 이름, 파일과 줄, 화면 판, 기기 종류만. 회원 번호, 주소, 접속 IP, 오류 글은 받지도 두지도 않음.
--      날마다 같은 오류는 한 줄에 수만 더함. 하루 300줄까지. 90일 뒤 지움.
--   2. 방장이 가린 글의 원문(talk_hidden_originals): 90일 뒤 지움. 말은 가려진 채로 남음.
--   3. 운영 화면에서 켜고 끌 수 있는 스위치에 톡 더하기, 정모 더하기, 친구, 화면 오류를 더함.
-- 되돌리기: supabase/rollback/20261227093000_v2s_ops_down.sql
begin;

insert into public.feature_flags(key, enabled, payload) values ('ops.ui_errors', false, '{"note":"방침 시행일부터"}') on conflict (key) do nothing;

create table if not exists runningbom_private.ui_errors (
  day date not null,
  kind text not null, place text not null, screen text not null, build text not null, device text not null,
  n integer not null default 1,
  first_at timestamptz not null default now(), last_at timestamptz not null default now(),
  primary key (day, kind, place, screen, build, device)
);
alter table runningbom_private.ui_errors enable row level security;
revoke all on runningbom_private.ui_errors from public, anon, authenticated;

-- 손님도 부름. 정한 글자 말고는 모두 버려서 사람이 쓴 글이나 주소가 섞여 들어올 수 없음.
create or replace function public.report_ui_error(p_kind text, p_place text, p_screen text, p_build text, p_device text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_day date := (now() at time zone 'Asia/Seoul')::date;
begin
  if not runningbom_private.flag_on('ops.ui_errors') then return false; end if;
  if coalesce(p_kind, '') !~ '^[A-Za-z]{3,40}$' or coalesce(p_place, '') !~ '^[a-z0-9_-]{1,40}(\.[a-z0-9]{1,16})?\.js:[0-9]{1,7}(:[0-9]{1,7})?$'
     or coalesce(p_screen, '') !~ '^[a-z0-9]{1,16}$' or coalesce(p_build, '') !~ '^[a-z0-9-]{1,20}$'
     or coalesce(p_device, '') not in ('phone', 'tablet', 'pc', 'app') then return false; end if;
  update runningbom_private.ui_errors set n = least(n + 1, 1000000), last_at = now()
    where day = v_day and kind = p_kind and place = p_place and screen = p_screen and build = p_build and device = p_device;
  if found then return true; end if;
  perform pg_advisory_xact_lock(hashtextextended('ui-errors', 27));
  if (select count(*) from runningbom_private.ui_errors where day = v_day) >= 300 then return false; end if;
  insert into runningbom_private.ui_errors(day, kind, place, screen, build, device) values (v_day, p_kind, p_place, p_screen, p_build, p_device)
    on conflict (day, kind, place, screen, build, device) do update set n = runningbom_private.ui_errors.n + 1, last_at = now();
  return true;
end $$;

-- 운영자: 지난 며칠의 오류를 많은 것부터.
create or replace function public.admin_list_ui_errors(p_days integer default 7)
returns table (kind text, place text, screen text, build text, device text, n bigint, days bigint, last_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  return query select e.kind, e.place, e.screen, e.build, e.device, sum(e.n), count(*), max(e.last_at) from runningbom_private.ui_errors e
    where e.day > (now() at time zone 'Asia/Seoul')::date - least(greatest(coalesce(p_days, 7), 1), 90)
    group by 1, 2, 3, 4, 5 order by 6 desc, 8 desc limit 100;
end $$;

-- 운영자: 사진 저장과 DB 가 찬 만큼(바이트).
create or replace function public.admin_space() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  return jsonb_build_object('files', (select count(*) from storage.objects), 'photo', (select coalesce(sum(nullif(o.metadata ->> 'size', '')::bigint), 0) from storage.objects o), 'db', pg_database_size(current_database()));
end $$;

create or replace function runningbom_private.ops_daily_purge() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a integer; b integer := 0;
begin
  delete from runningbom_private.ui_errors where day < (now() at time zone 'Asia/Seoul')::date - 90;
  get diagnostics a = row_count;
  if to_regclass('runningbom_private.talk_hidden_originals') is not null then
    execute 'delete from runningbom_private.talk_hidden_originals where hidden_at < now() - interval ''90 days''';
    get diagnostics b = row_count;
  end if;
  return jsonb_build_object('ui_errors', a, 'hidden_originals', b);
end $$;

-- 앞의 것(20261207100000)과 같고 켜고 끌 수 있는 이름만 더함.
create or replace function public.admin_set_flag(p_key text, p_enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid;
begin
  v_admin := runningbom_private.require_admin();
  if p_key not in ('crew.create_conditions', 'meet.create_min_temp', 'meet.legacy_rooms_enforce',
    'talk.reply', 'talk.photo', 'talk.poll', 'talk.place', 'meet.edit', 'meet.seat_alert', 'friend.on', 'ops.ui_errors', 'notify.app_push_enqueue', 'talk.kick_hide') then
    raise exception 'unknown meet flag' using errcode = '22023';
  end if;
  update public.feature_flags set enabled = p_enabled, updated_at = now() where key = p_key;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'FLAG_SET', 'FEATURE_FLAG', p_key, jsonb_build_object('enabled', p_enabled));
end $$;

revoke all on function public.report_ui_error(text, text, text, text, text), public.admin_list_ui_errors(integer), public.admin_space(), runningbom_private.ops_daily_purge() from public, anon, authenticated;
grant execute on function public.report_ui_error(text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_list_ui_errors(integer), public.admin_space() to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('runningbom-ops-purge', '50 18 * * *', 'select runningbom_private.ops_daily_purge()');   -- 매일 03:50 KST
  end if;
end $$;

commit;
