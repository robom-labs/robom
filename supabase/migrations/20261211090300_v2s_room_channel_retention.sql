-- v2s(대개편 v2 · 13 서버 2차) 방 채널 넓히기 · 톡 정리 작업(꺼진 채로) — 더하기만
--
-- 1. 방 채널(Broadcast): ov13 이 만든 room:<방 id> 채널(스위치 meet.room_broadcast, 기본 꺼짐)에
--    방 정보가 바뀔 때(상태 · 사람 수 · 제목 · 공지 · 닫기 예고)도 'ROOM' 이벤트를 보냄 → 화면이 postgres_changes 없이
--    "열림 · 멈춤 · 닫힘 · 사람 수"를 바로 앎. 같은 스위치 · 같은 받는 사람(그 방을 읽을 수 있는 사람) 정책 그대로.
--    운영 Supabase 에 realtime 스키마가 있을 때만 만듦.
-- 2. 톡 정리 작업: runningbom_private.chat_retention_sweep(p_now, p_dry_run)
--    스위치 meet.chat_retention 기본 꺼짐 · 보관 기간 값(payload.meetup_days · default_days)은 비워 둠(피리님 결정 전).
--    꺼져 있거나 기간이 비면 아무것도 지우지 않고 까닭만 돌려줌. 시험 돌리기(p_dry_run, 기본 true)는 셀 뿐.
--    지우지 않는 것: 고정 공지 · 신고된 말 · 검토함에 있는 말 · 가려진(QUARANTINED) 말.
--    정해진 시간 작업(cron)은 등록하지 않음 → 기간을 정한 뒤 APPLY.md 의 한 줄로 등록.
-- 되돌리기: supabase/rollback/20261211090300_v2s_room_channel_retention_down.sql
begin;

-- 1. 방 정보 → 방 채널
do $outer$
begin
  if to_regprocedure('realtime.broadcast_changes(text,text,text,text,text,record,record,text)') is null
     or to_regclass('realtime.messages') is null or to_regprocedure('realtime.topic()') is null then
    raise notice 'realtime 스키마 없음 — 방 정보 채널은 건너뜀';
    return;
  end if;
  execute $f$
    create or replace function runningbom_private.broadcast_chat_room() returns trigger
    language plpgsql security definer set search_path = '' as $b$
    begin
      if not runningbom_private.flag_on('meet.room_broadcast') then return null; end if;
      if new.status is not distinct from old.status and new.member_count is not distinct from old.member_count
         and new.title is not distinct from old.title and new.pinned_message_id is not distinct from old.pinned_message_id
         and new.close_at is not distinct from old.close_at and new.description is not distinct from old.description
         and new.rules is not distinct from old.rules then
        return null;
      end if;
      perform realtime.broadcast_changes('room:' || new.id, 'ROOM', tg_op, tg_table_name, tg_table_schema, new, old, 'ROW');
      return null;
    end $b$;
  $f$;
  execute 'revoke all on function runningbom_private.broadcast_chat_room() from public, anon, authenticated';
  execute 'drop trigger if exists zz_room_broadcast_info on public.chat_rooms';
  execute 'create trigger zz_room_broadcast_info after update on public.chat_rooms for each row execute function runningbom_private.broadcast_chat_room()';
end $outer$;

-- 2. 톡 정리 작업(꺼진 채로)
insert into public.feature_flags(key, enabled, payload) values
  ('meet.chat_retention', false,
   '{"meetup_days":null,"default_days":null,"batch":5000,"note":"톡 보관 기간(피리님 결정 전 비움). 켜고 기간(30일 이상)을 넣어야 지움"}')
on conflict (key) do nothing;

create or replace function runningbom_private.chat_retention_sweep(p_now timestamptz default now(), p_dry_run boolean default true)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  f public.feature_flags%rowtype; v_meetup integer; v_default integer; v_batch integer; v_meetup_n integer := 0; v_default_n integer := 0;
  v_ids_meetup uuid[] := '{}'; v_ids_default uuid[] := '{}';
begin
  select * into f from public.feature_flags where key = 'meet.chat_retention';
  if not coalesce(f.enabled, false) then return jsonb_build_object('skipped', 'flag_off'); end if;
  v_meetup := case when f.payload ->> 'meetup_days' ~ '^[0-9]{1,5}$' then (f.payload ->> 'meetup_days')::integer end;
  v_default := case when f.payload ->> 'default_days' ~ '^[0-9]{1,5}$' then (f.payload ->> 'default_days')::integer end;
  if v_meetup is not null and v_meetup < 30 then v_meetup := null; end if;     -- 30일보다 짧게는 지우지 않음
  if v_default is not null and v_default < 30 then v_default := null; end if;
  if v_meetup is null and v_default is null then return jsonb_build_object('skipped', 'days_unset'); end if;
  v_batch := case when f.payload ->> 'batch' ~ '^[0-9]{1,6}$' then least(50000, greatest(1, (f.payload ->> 'batch')::integer)) else 5000 end;

  -- 정모 방: 닫힌 지 meetup_days 지난 방의 말
  if v_meetup is not null then
    v_ids_meetup := array(
      select c.id from public.chat_messages c join public.chat_rooms r on r.id = c.room_id
      where r.room_type = 'meetup' and r.status = 'closed' and r.closed_at < p_now - make_interval(days => v_meetup)
        and c.status in ('ACTIVE', 'REMOVED')
        and c.id is distinct from r.pinned_message_id
        and not exists (select 1 from public.chat_reports x where x.message_id = c.id)
        and not exists (select 1 from runningbom_private.review_queue q where q.target_id = c.id)
      order by c.created_at limit v_batch);
  end if;
  -- 그 밖의 방: default_days 지난 말
  if v_default is not null then
    v_ids_default := array(
      select c.id from public.chat_messages c join public.chat_rooms r on r.id = c.room_id
      where coalesce(r.room_type, '') <> 'meetup' and c.created_at < p_now - make_interval(days => v_default)
        and c.status in ('ACTIVE', 'REMOVED')
        and c.id is distinct from r.pinned_message_id
        and not exists (select 1 from public.chat_reports x where x.message_id = c.id)
        and not exists (select 1 from runningbom_private.review_queue q where q.target_id = c.id)
      order by c.created_at limit v_batch);
  end if;
  v_meetup_n := cardinality(v_ids_meetup);
  v_default_n := cardinality(v_ids_default);
  if not p_dry_run and v_meetup_n + v_default_n > 0 then
    delete from public.chat_messages c where c.id = any(v_ids_meetup || v_ids_default);
    insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
    values (null, 'CHAT_RETENTION', 'CHAT', 'retention',
            jsonb_build_object('meetup', v_meetup_n, 'default', v_default_n, 'meetup_days', v_meetup, 'default_days', v_default));
  end if;
  return jsonb_build_object('dry_run', p_dry_run, 'meetup', v_meetup_n, 'default', v_default_n,
                            'meetup_days', v_meetup, 'default_days', v_default, 'batch', v_batch);
end $$;
revoke all on function runningbom_private.chat_retention_sweep(timestamptz, boolean) from public, anon, authenticated;

commit;
