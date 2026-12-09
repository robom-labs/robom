-- =====================================================================================
-- v24_meet_admin — 모임·톡방 남은 회원 화면과 운영 화면에 필요한 서버 함수(더하기만 하는 migration **초안**).
-- 근거: MASTER_PLAN §15-5(안전) · §15-12(온도) · §15-13(방장 권한·기록·남용 신고) · §15-20(한도) · LIVE_WIRING_NOTES §9 남은 것.
-- 화면: 보드 PcTop(알림 패널) · PcChat 4~6(톡방 정보 편집 · 내보낸 사람 · 방장 활동 기록) · PcMeet 4(장소 요청 핀) · PcAdmin(운영).
--
-- !!! 아직 어디에도 적용하지 않았어요. 운영에 직접 적용 금지 !!!
-- 순서: source-v57 사슬 → 20261207090000_v24_web_signup.sql → 20261207100000_v24_meet_safety.sql → (장소 씨앗) → 이 파일
--       → 20261207110000_v24_meet_admin.test.sql(끝 rollback, ALL PASS).
--
-- 하는 일
--   1. 알림: 종류 4개 더함(정모 알림 · 새 멤버 · 모집 닫힘 예고 · 정모 취소 위험) · 새 멤버 트리거 · 10분마다 알림 작업 ·
--      내 알림 목록(list_my_notifications) · 모두 읽음(mark_all_meet_notifications_read) · 안 읽은 수.
--   2. 방장: 톡방 정보 편집(update_room_settings: 이름·소개·지역·페이스 조·규칙 3줄, 방장만, 가림은 기존 트리거) ·
--      내보낸 사람 목록(list_room_bans, 방장·부방장) · 방장 활동 기록(get_room_action_log, 멤버 모두 · 사유는 방장만 · 행동마다 신고 가능 여부).
--   3. 운영(전부 is_admin() + audit_logs): 장소 요청 목록·승인(종류·좌표 고침)·거절(사유 필수) · 신고함(대기 줄 + 사람 신고 + 1~2명 톡 신고) ·
--      신고 결정(확정 = 기존 admin_confirm_report · 기각 = 가린 말 되살림) · 제재 목록(이의 신청 포함) · 한도 숫자 바꾸기(plan_limits).
-- 바꾸지 않는 것: 기존 함수·정책. 예외 하나 — meet_notifications.kind 검사 제약을 같은 이름으로 넓힘(값을 더하기만 함).
-- 오류 모양: meet_safety 와 같음(message = 코드, hint = 화면 한 줄).
-- =====================================================================================

begin;

-- 0. 앞 단계 확인 -----------------------------------------------------------------------
do $$
begin
  if to_regclass('public.chat_room_actions') is null or to_regclass('public.meet_notifications') is null
     or to_regclass('public.meet_place_requests') is null then
    raise exception 'v24_meet_safety(20261207100000) 를 먼저 적용하세요';
  end if;
end $$;

-- 1. 표 넓히기 -------------------------------------------------------------------------------
-- 1-1. 톡방 페이스 조(방장이 고름, 없으면 null). 꼴은 정모와 같음.
alter table public.chat_rooms add column if not exists pace_label text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chat_rooms_pace_label_check') then
    alter table public.chat_rooms add constraint chat_rooms_pace_label_check check (pace_label is null or pace_label ~ '^[3-9]:[0-5][0-9]$');
  end if;
end $$;

-- 1-2. 알림 종류 더함(값을 넓히기만). 같은 이름 제약을 지우고 다시 만듦.
alter table public.meet_notifications drop constraint if exists meet_notifications_kind_check;
alter table public.meet_notifications add constraint meet_notifications_kind_check check (kind in (
  'meetup_confirmed', 'meetup_cancelled', 'room_opened', 'room_paused', 'room_closed',
  'room_close_notice', 'room_kicked', 'room_muted', 'room_leader_changed', 'sanction', 'meetup_join_ban',
  'appeal_result', 'place_request_result',
  'meetup_reminder',          -- 정모 24시간 전(참석자)
  'room_member_joined',       -- 크루방 새 멤버(방장·부방장)
  'room_recruit_expiring',    -- 모집 중 크루방 48시간 안 자동 닫힘(멤버)
  'meetup_at_risk'));         -- 출발 6시간 안 3명 미만 → 2시간 전 자동 취소 예고(연 사람)
create index if not exists meet_notifications_dedupe_idx on public.meet_notifications(user_id, kind, ref_id);

-- 1-3. 운영자 신고 결정(신고함에서 빠지게). API 로 못 읽음(정책 없음) — 운영 RPC 로만.
create table if not exists runningbom_private.report_decisions (
  target_type text not null,
  target_id uuid not null,
  decision text not null check (decision in ('ACTIONED', 'DISMISSED')),
  note text check (note is null or char_length(note) <= 200),
  decided_by uuid,
  decided_at timestamptz not null default now(),
  primary key (target_type, target_id)
);
alter table runningbom_private.report_decisions enable row level security;
revoke all on runningbom_private.report_decisions from public, anon, authenticated;

-- 2. 알림 ------------------------------------------------------------------------------------
-- 2-1. 크루방 새 멤버 → 방장·부방장에게(들어온 사람 빼고). 공식 동네방은 운영자 방이라 안 보냄.
create or replace function runningbom_private.meet_notify_member_joined() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record; u record; v_nick text;
begin
  select id, title, kind into r from public.chat_rooms where id = new.room_id;
  if r.kind is distinct from 'crew' or new.role <> 'member' then return new; end if;
  select nickname into v_nick from public.profiles where user_id = new.user_id;
  for u in select user_id from public.chat_members where room_id = new.room_id and role in ('leader', 'co_leader') and user_id <> new.user_id loop
    perform runningbom_private.notify(u.user_id, 'room_member_joined', new.room_id,
      jsonb_build_object('title', r.title, 'nickname', coalesce(v_nick, '러너'),
        'members', (select count(*) from public.chat_members c where c.room_id = new.room_id)));
  end loop;
  return new;
end $$;
drop trigger if exists meet_admin_member_joined on public.chat_members;
create trigger meet_admin_member_joined after insert on public.chat_members
  for each row execute function runningbom_private.meet_notify_member_joined();

-- 2-2. 10분마다: 정모 24시간 전 알림 · 출발 6시간 안 3명 미만 예고(연 사람) · 모집 크루방 48시간 안 닫힘 예고. 한 사람에 한 번씩(같은 종류·같은 대상).
create or replace function runningbom_private.meet_notify_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; u record; v_rem integer := 0; v_risk integer := 0; v_exp integer := 0; v_place text;
begin
  for x in select m.id, m.title, m.starts_at, m.host_id, m.going_count, m.status, m.meet_place_id from public.meetups m
           where m.status in ('recruiting', 'confirmed') and m.starts_at > p_now and m.starts_at <= p_now + interval '24 hours' loop
    select name into v_place from public.meet_places where id = x.meet_place_id;
    for u in select mm.user_id from public.meetup_members mm where mm.meetup_id = x.id and mm.status = 'going'
             and not exists (select 1 from public.meet_notifications n where n.user_id = mm.user_id and n.kind = 'meetup_reminder' and n.ref_id = x.id::text) loop
      perform runningbom_private.notify(u.user_id, 'meetup_reminder', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'place', v_place));
      v_rem := v_rem + 1;
    end loop;
    if x.status = 'recruiting' and x.going_count < 3 and x.starts_at <= p_now + interval '6 hours' and x.starts_at > p_now + interval '2 hours'
       and not exists (select 1 from public.meet_notifications n where n.user_id = x.host_id and n.kind = 'meetup_at_risk' and n.ref_id = x.id::text) then
      perform runningbom_private.notify(x.host_id, 'meetup_at_risk', x.id::text,
        jsonb_build_object('title', x.title, 'starts_at', x.starts_at, 'going', x.going_count, 'cancel_at', x.starts_at - interval '2 hours'));
      v_risk := v_risk + 1;
    end if;
  end loop;
  for x in select r.id, r.title, r.recruit_deadline, r.member_count from public.chat_rooms r
           where r.kind = 'crew' and r.status = 'recruiting' and r.recruit_deadline > p_now and r.recruit_deadline <= p_now + interval '48 hours' loop
    for u in select m.user_id from public.chat_members m where m.room_id = x.id
             and not exists (select 1 from public.meet_notifications n where n.user_id = m.user_id and n.kind = 'room_recruit_expiring' and n.ref_id = x.id) loop
      perform runningbom_private.notify(u.user_id, 'room_recruit_expiring', x.id,
        jsonb_build_object('title', x.title, 'close_at', x.recruit_deadline, 'members', x.member_count));
      v_exp := v_exp + 1;
    end loop;
  end loop;
  return jsonb_build_object('reminders', v_rem, 'at_risk', v_risk, 'recruit_expiring', v_exp);
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('runningbom-meet-notify', '*/10 * * * *', 'select runningbom_private.meet_notify_sweep()');
  else
    raise notice 'pg_cron 없음 — meet_notify_sweep 을 Edge Function cron 으로 부르세요';
  end if;
end $$;

-- 2-3. 내 알림(새 것이 위). 내보냄 알림에는 그 내보내기 행동 id 를 붙임(방장 행동 신고로 이어짐).
create or replace function public.list_my_notifications(p_limit integer default 30, p_before bigint default null)
returns table (id bigint, kind text, ref_id text, payload jsonb, created_at timestamptz, read_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, n.kind, n.ref_id,
         case when n.kind = 'room_kicked' then n.payload || coalesce((
           select jsonb_build_object('action_id', a.id) from public.chat_room_actions a
           where a.room_id = n.ref_id and a.target_id = n.user_id and a.action = 'kick' and a.created_at <= n.created_at + interval '1 minute'
           order by a.created_at desc limit 1), '{}'::jsonb) else n.payload end,
         n.created_at, n.read_at
  from public.meet_notifications n
  where n.user_id = auth.uid() and (p_before is null or n.id < p_before)
  order by n.id desc limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

create or replace function public.count_my_unread_notifications() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.meet_notifications where user_id = auth.uid() and read_at is null;
$$;

create or replace function public.mark_all_meet_notifications_read() returns integer
language sql security definer set search_path = '' as $$
  with u as (update public.meet_notifications set read_at = now() where user_id = auth.uid() and read_at is null returning 1)
  select count(*)::integer from u;
$$;

-- 3. 방장 ------------------------------------------------------------------------------------
-- 3-1. 톡방 정보 편집(방장만 · 공식방은 운영자). 규칙은 3줄까지, 줄마다 40자. 연락처는 기존 트리거(meet_safety_mask)가 가림.
create or replace function public.update_room_settings(p_room_id text, p_title text, p_description text, p_region_code text,
  p_pace_label text, p_rules text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_sido text; v_rules text; v_changed text[] := '{}'; v_line text;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  select * into r from public.chat_rooms where id = p_room_id for update;
  if not found or r.status = 'closed' then perform runningbom_private.fail('ROOM_CLOSED', '닫힌 방'); end if;
  if char_length(trim(coalesce(p_title, ''))) not between 2 and 30 then perform runningbom_private.fail('ROOM_TITLE_LENGTH', '방 이름 2~30자'); end if;
  if char_length(coalesce(p_description, '')) > 300 then perform runningbom_private.fail('ROOM_TEXT_LENGTH', '소개 300자까지'); end if;
  if p_pace_label is not null and p_pace_label !~ '^[3-9]:[0-5][0-9]$' then perform runningbom_private.fail('INVALID_PACE', '페이스 확인'); end if;
  if cardinality(coalesce(p_rules, '{}'::text[])) > 3 then perform runningbom_private.fail('ROOM_RULES_LIMIT', '규칙 3줄까지'); end if;
  foreach v_line in array coalesce(p_rules, '{}'::text[]) loop
    if char_length(trim(v_line)) > 40 or position(E'\n' in v_line) > 0 then perform runningbom_private.fail('ROOM_RULES_LIMIT', '규칙 줄마다 40자'); end if;
  end loop;
  if p_region_code is not null then
    select sido into v_sido from public.regions where code = p_region_code;
    if v_sido is null then perform runningbom_private.fail('INVALID_REGION', '지역 확인'); end if;
  end if;
  if r.kind = 'official' and (p_region_code is distinct from r.region_code) and not public.is_admin() then
    perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '공식방 지역은 운영팀');
  end if;
  v_rules := array_to_string(array(select trim(x) from unnest(coalesce(p_rules, '{}'::text[])) x where trim(x) <> ''), E'\n');
  if trim(p_title) is distinct from r.title then v_changed := v_changed || '이름'::text; end if;
  if coalesce(p_description, '') is distinct from r.description then v_changed := v_changed || '소개'::text; end if;
  if p_region_code is distinct from r.region_code then v_changed := v_changed || '지역'::text; end if;
  if p_pace_label is distinct from r.pace_label then v_changed := v_changed || '페이스 조'::text; end if;
  if v_rules is distinct from r.rules then v_changed := v_changed || '규칙'::text; end if;
  if cardinality(v_changed) = 0 then
    return jsonb_build_object('changed', '[]'::jsonb, 'masked', r.masked, 'mask_kinds', to_jsonb(r.mask_kinds));
  end if;
  update public.chat_rooms set title = trim(p_title), description = coalesce(p_description, ''), rules = v_rules,
    region_code = case when r.kind = 'official' and not public.is_admin() then region_code else p_region_code end,
    sido = case when r.kind = 'official' and not public.is_admin() then sido else coalesce(v_sido, sido) end,
    pace_label = p_pace_label
  where id = p_room_id;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), null, 'edit_info', null, array_to_string(v_changed, ' · '));
  return (select jsonb_build_object('changed', to_jsonb(v_changed), 'masked', x.masked, 'mask_kinds', to_jsonb(x.mask_kinds),
            'title', x.title, 'description', x.description, 'rules', x.rules) from public.chat_rooms x where x.id = p_room_id);
end $$;

-- 3-2. 내보낸 사람(방장·부방장 · 운영자). 지금 막힌 사람 + 최근 30일 안에 푼 사람.
create or replace function public.list_room_bans(p_room_id text)
returns table (user_id uuid, nickname text, reason text, banned_by_nickname text, banned_by_role text, created_at timestamptz,
  lifted_at timestamptz, lifted_by_nickname text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not runningbom_private.is_room_manager(p_room_id) then perform runningbom_private.fail('ROOM_MANAGER_REQUIRED', '방장·부방장만'); end if;
  return query
    select b.user_id, coalesce(pt.nickname, '러너'), b.reason, pb.nickname,
           coalesce(runningbom_private.room_role(p_room_id, b.banned_by), case when b.banned_by is null then 'system' else 'former' end),
           b.created_at, b.lifted_at, pl.nickname
    from public.chat_room_bans b
    left join public.profiles pt on pt.user_id = b.user_id
    left join public.profiles pb on pb.user_id = b.banned_by
    left join public.profiles pl on pl.user_id = b.lifted_by
    where b.room_id = p_room_id and (b.lifted_at is null or b.lifted_at > now() - interval '30 days')
    order by (b.lifted_at is null) desc, b.created_at desc
    limit 200;
end $$;

-- 3-3. 방장 활동 기록(멤버 모두). 사유는 방장·부방장·운영자만. 말 막기 길이·바꾼 칸 이름은 모두에게.
--      reportable = 사람이 한 행동 · 내가 한 것 아님 · 아직 내가 신고 안 함(report_room_action 과 같은 조건).
create or replace function public.get_room_action_log(p_room_id text, p_limit integer default 50, p_before timestamptz default null)
returns table (id uuid, action text, actor_nickname text, actor_role text, target_nickname text, reason text, detail text,
  created_at timestamptz, reportable boolean, reported boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_mgr boolean; v_uid uuid := auth.uid();
begin
  if not runningbom_private.is_room_member(p_room_id) and not public.is_admin() then perform runningbom_private.fail('NOT_ROOM_MEMBER'); end if;
  v_mgr := runningbom_private.is_room_manager(p_room_id);
  return query
    select a.id, a.action, pa.nickname,
           case when a.actor_id is null then 'system'
                when a.action = 'admin_revoke' or exists (select 1 from runningbom_private.admin_users au where au.user_id = a.actor_id) then 'admin'
                else coalesce(runningbom_private.room_role(p_room_id, a.actor_id), 'former') end,
           pt.nickname,
           case when v_mgr then a.reason end,
           case when a.action in ('mute', 'edit_info') then a.note when a.action = 'close' then a.reason end,
           a.created_at,
           (a.actor_id is not null and a.actor_id <> v_uid
             and not exists (select 1 from public.chat_room_action_reports x where x.action_id = a.id and x.reporter_id = v_uid)),
           exists (select 1 from public.chat_room_action_reports x where x.action_id = a.id and x.reporter_id = v_uid)
    from public.chat_room_actions a
    left join public.profiles pa on pa.user_id = a.actor_id
    left join public.profiles pt on pt.user_id = a.target_id
    where a.room_id = p_room_id and a.action <> 'create' and (p_before is null or a.created_at < p_before)
    order by a.created_at desc limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;

-- 4. 운영 ------------------------------------------------------------------------------------
-- 4-1. 장소 요청 목록(검토 대기 = 오래된 순 · 그 밖 = 새 것 순)
create or replace function public.admin_list_place_requests(p_status text default 'PENDING', p_limit integer default 50)
returns table (id uuid, name text, category text, lat double precision, lon double precision, region_code text, note text, source_url text,
  status text, user_id uuid, nickname text, user_pending integer, created_at timestamptz, decided_at timestamptz, decision_note text, meet_place_id uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  if p_status not in ('PENDING', 'APPROVED', 'REJECTED') then raise exception 'invalid status' using errcode = '22023'; end if;
  return query
    select q.id, q.name, q.category, q.lat, q.lon, q.region_code, q.note, q.source_url, q.status, q.user_id, coalesce(p.nickname, '러너'),
           (select count(*)::integer from public.meet_place_requests z where z.user_id = q.user_id and z.status = 'PENDING'),
           q.created_at, q.decided_at, q.decision_note, q.meet_place_id
    from public.meet_place_requests q left join public.profiles p on p.user_id = q.user_id
    where q.status = p_status
    order by case when p_status = 'PENDING' then extract(epoch from q.created_at) else -extract(epoch from q.created_at) end
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

-- 4-2. 승인(이름·종류·좌표를 운영자가 고쳐서) → 정모 장소(source 'request') + 알림.
create or replace function public.admin_approve_place_request(p_request_id uuid, p_name text, p_category text, p_lat double precision,
  p_lon double precision, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; q public.meet_place_requests%rowtype; v_place uuid; v_name text := trim(coalesce(p_name, ''));
begin
  v_admin := runningbom_private.require_admin();
  select * into q from public.meet_place_requests where id = p_request_id and status = 'PENDING' for update;
  if not found then perform runningbom_private.fail('PLACE_REQUEST_NOT_FOUND', '없는 요청'); end if;
  if char_length(v_name) not between 2 and 60 then perform runningbom_private.fail('INVALID_INPUT', '장소 이름 2~60자'); end if;
  if not exists (select 1 from public.meet_place_categories where category = p_category and allowed) then
    perform runningbom_private.fail('PLACE_CATEGORY_NOT_ALLOWED', '공공장소 종류만');
  end if;
  if p_lat is null or p_lon is null or p_lat not between 33 and 39 or p_lon not between 124 and 132 then
    perform runningbom_private.fail('INVALID_COORD', '좌표 확인 · 위도 33~39 · 경도 124~132');
  end if;
  insert into public.meet_places(source, source_ref, name, category, lat, lon, sido, region_code, verified_by)
  values ('request', 'req:' || q.id, v_name, p_category, p_lat, p_lon, (select sido from public.regions where code = q.region_code), q.region_code, 'admin')
  on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category, lat = excluded.lat, lon = excluded.lon,
    status = 'ACTIVE', updated_at = now()
  returning id into v_place;
  update public.meet_place_requests set status = 'APPROVED', decided_by = v_admin, decided_at = now(), decision_note = left(p_note, 200), meet_place_id = v_place
  where id = p_request_id;
  perform runningbom_private.notify(q.user_id, 'place_request_result', p_request_id::text,
    jsonb_build_object('approved', true, 'name', v_name, 'meet_place_id', v_place));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'PLACE_REQUEST_DECIDED', 'MEET_PLACE_REQUEST', p_request_id::text,
          jsonb_build_object('approved', true, 'meet_place_id', v_place, 'category', p_category, 'lat', p_lat, 'lon', p_lon,
                             'moved', (abs(p_lat - q.lat) > 0.00001 or abs(p_lon - q.lon) > 0.00001)));
  return v_place;
end $$;

-- 4-3. 거절(사유 필수, 요청한 사람에게 사유와 함께 알림).
create or replace function public.admin_reject_place_request(p_request_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; q public.meet_place_requests%rowtype; v_reason text := trim(coalesce(p_reason, ''));
begin
  v_admin := runningbom_private.require_admin();
  if char_length(v_reason) not between 2 and 200 then perform runningbom_private.fail('REASON_REQUIRED', '거절 사유 필요'); end if;
  select * into q from public.meet_place_requests where id = p_request_id and status = 'PENDING' for update;
  if not found then perform runningbom_private.fail('PLACE_REQUEST_NOT_FOUND', '없는 요청'); end if;
  update public.meet_place_requests set status = 'REJECTED', decided_by = v_admin, decided_at = now(), decision_note = v_reason where id = p_request_id;
  perform runningbom_private.notify(q.user_id, 'place_request_result', p_request_id::text,
    jsonb_build_object('approved', false, 'name', q.name, 'reason', v_reason));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'PLACE_REQUEST_DECIDED', 'MEET_PLACE_REQUEST', p_request_id::text, jsonb_build_object('approved', false, 'reason', v_reason));
end $$;

-- 4-4. 신고함 한 목록: ① 대기 줄(review_queue: 3명 가림 톡 · 회비 요구 · 방장 행동 …) ② 사람·글 신고(reports OPEN) ③ 아직 1~2명인 톡 신고.
--      결정한 대상(report_decisions)은 그 뒤 새 신고가 없으면 빠짐. 우선순위 높은 것 → 오래된 것.
create or replace function public.admin_report_queue(p_limit integer default 100)
returns table (target_type text, target_id uuid, reason text, priority integer, report_count integer, created_at timestamptz,
  room_id text, room_title text, target_user_id uuid, target_nickname text, preview text, status text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  return query
  with items as (
    select q.target_type as t, q.target_id as i, q.reason as why, q.priority::integer as pri, q.created_at as at from runningbom_private.review_queue q
    where q.target_type <> 'ACCOUNT_DELETE'
    union all
    select r.target_type, r.target_id, min(r.reason), 0, min(r.created_at) from public.reports r
    where r.status in ('OPEN', 'REVIEWING') group by r.target_type, r.target_id
    union all
    select 'CHAT', c.message_id, min(c.reason), 0, min(c.created_at) from public.chat_reports c group by c.message_id
  ), merged as (
    select t, i, (array_agg(why order by pri desc, at))[1] as why, max(pri) as pri, min(at) as at from items group by t, i
  )
  select m.t, m.i, m.why, m.pri,
         (case m.t when 'CHAT' then (select count(*) from public.chat_reports c where c.message_id = m.i)
                   when 'ROOM_ACTION' then (select count(*) from public.chat_room_action_reports x where x.action_id = m.i)
                   else (select count(*) from public.reports r where r.target_id = m.i and r.target_type = m.t) end)::integer,
         m.at,
         coalesce(msg.room_id, act.room_id, room.id, meet.room_id),
         coalesce(mr.title, ar.title, room.title, meet.title),
         coalesce(msg.sender_id, act.actor_id, room.owner_id, meet.host_id, case when m.t = 'PROFILE' then m.i end),
         coalesce(pm.nickname, pa.nickname, po.nickname, ph.nickname, pp.nickname),
         left(coalesce(msg.body, case when act.id is not null then act.action || coalesce(' · ' || act.reason, '') end, room.description, meet.title, ''), 160),
         coalesce(msg.status, 'OPEN')
  from merged m
  left join public.chat_messages msg on m.t = 'CHAT' and msg.id = m.i
  left join public.chat_rooms mr on mr.id = msg.room_id
  left join public.chat_room_actions act on m.t = 'ROOM_ACTION' and act.id = m.i
  left join public.chat_rooms ar on ar.id = act.room_id
  left join public.chat_rooms room on m.t = 'CHAT_ROOM' and room.room_uuid = m.i
  left join public.meetups meet on m.t = 'MEETUP' and meet.id = m.i
  left join public.profiles pm on pm.user_id = msg.sender_id
  left join public.profiles pa on pa.user_id = act.actor_id
  left join public.profiles po on po.user_id = room.owner_id
  left join public.profiles ph on ph.user_id = meet.host_id
  left join public.profiles pp on m.t = 'PROFILE' and pp.user_id = m.i
  where not exists (select 1 from runningbom_private.report_decisions d where d.target_type = m.t and d.target_id = m.i and d.decided_at >= m.at
                    and not exists (select 1 from public.chat_reports c where m.t = 'CHAT' and c.message_id = m.i and c.created_at > d.decided_at))
  order by m.pri desc, m.at
  limit least(greatest(coalesce(p_limit, 100), 1), 300);
end $$;

-- 4-5. 신고 결정. 확정 = 기존 admin_confirm_report(온도 −1.0/−2.0/−5.0 · 제재 단계) · 방장 행동이면 방장 권한 회수 선택.
--      기각 = 신고로 가린 톡을 되살림. 둘 다 대기 줄에서 빼고 신고 줄 상태를 맞추고 결정 기록을 남김.
create or replace function public.admin_decide_report(p_target_type text, p_target_id uuid, p_confirm boolean, p_severity text default null,
  p_stage integer default null, p_note text default null, p_revoke_leader boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_user uuid; v_room text; v_result jsonb := '{}'::jsonb; v_ref text;
begin
  v_admin := runningbom_private.require_admin();
  if p_target_type not in ('CHAT', 'CHAT_ROOM', 'MEETUP', 'ROOM_ACTION', 'PROFILE', 'POST', 'COMMENT', 'CREW') then
    raise exception 'invalid target type' using errcode = '22023';
  end if;
  v_ref := lower(p_target_type) || ':' || p_target_id;
  if p_confirm then
    if coalesce(p_severity, '') not in ('light', 'heavy', 'severe') then perform runningbom_private.fail('SEVERITY_REQUIRED', '확정 세기 선택'); end if;
    v_user := case p_target_type
      when 'CHAT' then (select sender_id from public.chat_messages where id = p_target_id)
      when 'CHAT_ROOM' then (select owner_id from public.chat_rooms where room_uuid = p_target_id)
      when 'MEETUP' then (select host_id from public.meetups where id = p_target_id)
      when 'ROOM_ACTION' then (select actor_id from public.chat_room_actions where id = p_target_id)
      when 'PROFILE' then p_target_id
      when 'POST' then (select author_id from public.posts where id = p_target_id)
      when 'COMMENT' then (select author_id from public.comments where id = p_target_id)
      else null end;
    if v_user is null then perform runningbom_private.fail('REPORT_TARGET_GONE', '대상 없음'); end if;
    v_result := public.admin_confirm_report(v_user, v_ref, p_severity, coalesce(nullif(trim(p_note), ''), '신고 확정'), p_stage is not null, p_stage, null);
    if p_target_type = 'ROOM_ACTION' then
      update public.chat_room_action_reports set status = 'ACTIONED' where action_id = p_target_id and status = 'OPEN';
      if p_revoke_leader then
        select room_id into v_room from public.chat_room_actions where id = p_target_id;
        if v_room is not null and (select owner_id from public.chat_rooms where id = v_room) = v_user then
          v_result := v_result || jsonb_build_object('new_leader', public.admin_revoke_room_leader(v_room, '방장 권한 남용 신고 확정', null));
        end if;
      end if;
    end if;
  else
    if p_target_type = 'CHAT' then
      update public.chat_messages set status = 'ACTIVE' where id = p_target_id and status = 'QUARANTINED';
    elsif p_target_type = 'ROOM_ACTION' then
      update public.chat_room_action_reports set status = 'DISMISSED' where action_id = p_target_id and status = 'OPEN';
    end if;
  end if;
  update public.reports set status = case when p_confirm then 'ACTIONED' else 'DISMISSED' end
  where target_id = p_target_id and target_type = p_target_type and status in ('OPEN', 'REVIEWING');
  delete from runningbom_private.review_queue where target_type = p_target_type and target_id = p_target_id;
  insert into runningbom_private.report_decisions(target_type, target_id, decision, note, decided_by)
  values (p_target_type, p_target_id, case when p_confirm then 'ACTIONED' else 'DISMISSED' end, left(p_note, 200), v_admin)
  on conflict (target_type, target_id) do update set decision = excluded.decision, note = excluded.note, decided_by = excluded.decided_by, decided_at = now();
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, case when p_confirm then 'REPORT_ACTIONED' else 'REPORT_DISMISSED' end, p_target_type, p_target_id::text,
          jsonb_build_object('severity', p_severity, 'stage', p_stage, 'note', p_note, 'revoke_leader', p_revoke_leader));
  return v_result || jsonb_build_object('decision', case when p_confirm then 'ACTIONED' else 'DISMISSED' end, 'user_id', v_user);
end $$;

-- 4-6. 제재 목록(진행 중 = 안 풀렸고 안 끝남 · 그 밖 = 최근 90일). 이의 신청이 있으면 함께.
create or replace function public.admin_list_sanctions(p_active_only boolean default true, p_limit integer default 100)
returns table (id uuid, user_id uuid, nickname text, stage integer, reason text, starts_at timestamptz, ends_at timestamptz, lifted_at timestamptz,
  lift_reason text, appeal_id uuid, appeal_status text, appeal_body text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform runningbom_private.require_admin();
  return query
    select s.id, s.user_id, coalesce(p.nickname, '러너'), s.stage::integer, s.reason, s.starts_at, s.ends_at, s.lifted_at, s.lift_reason,
           a.id, a.status, a.body
    from public.sanctions s
    left join public.profiles p on p.user_id = s.user_id
    left join public.appeals a on a.moderation_action_id = s.moderation_action_id and s.moderation_action_id is not null
    where case when p_active_only then s.lifted_at is null and (s.ends_at is null or s.ends_at > now())
               else s.created_at > now() - interval '90 days' end
    order by (a.status = 'OPEN') desc nulls last, s.created_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 300);
end $$;

-- 4-7. 한도 숫자(plan_limits) 바꾸기. null = 무제한. 0~10000.
create or replace function public.admin_set_plan_limit(p_key text, p_free integer, p_pass integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid; v_old record;
begin
  v_admin := runningbom_private.require_admin();
  select free_limit, pass_limit into v_old from public.plan_limits where key = p_key for update;
  if not found then perform runningbom_private.fail('UNKNOWN_LIMIT', '없는 한도'); end if;
  if (p_free is not null and p_free not between 0 and 10000) or (p_pass is not null and p_pass not between 0 and 10000) then
    perform runningbom_private.fail('INVALID_INPUT', '0~10000 또는 무제한');
  end if;
  update public.plan_limits set free_limit = p_free, pass_limit = p_pass where key = p_key;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (v_admin, 'PLAN_LIMIT_SET', 'PLAN_LIMIT', p_key,
          jsonb_build_object('free', p_free, 'pass', p_pass, 'old_free', v_old.free_limit, 'old_pass', v_old.pass_limit));
end $$;

-- 5. 권한 -------------------------------------------------------------------------------------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, n.nspname as ns, p.proname as name
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'runningbom_private' and p.proname in ('meet_notify_member_joined', 'meet_notify_sweep'))
              or (n.nspname = 'public' and p.proname in ('list_my_notifications', 'count_my_unread_notifications',
                    'mark_all_meet_notifications_read', 'update_room_settings', 'list_room_bans', 'get_room_action_log',
                    'admin_list_place_requests', 'admin_approve_place_request', 'admin_reject_place_request', 'admin_report_queue',
                    'admin_decide_report', 'admin_list_sanctions', 'admin_set_plan_limit'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.ns = 'public' then
      execute format('grant execute on function %s to authenticated', f.sig);   -- admin_* 는 안에서 is_admin() 확인
    end if;
  end loop;
end $$;
grant all on runningbom_private.report_decisions to service_role;

commit;

-- 되돌리기(필요할 때만, 자료 손실 작음): deploy/sql/91_rollback_full.sql 이 이 파일의 함수·표도 지움.
-- 빠른 되돌리기: select cron.unschedule('runningbom-meet-notify'); drop trigger if exists meet_admin_member_joined on public.chat_members;
