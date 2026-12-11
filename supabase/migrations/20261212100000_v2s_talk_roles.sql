-- v2s ⑱ 톡 — 방장 · 부방장 · 정모 리더 권한 · 왕관 · 관리 기록 · 가림 · 여러 창 숫자(MASTER_PLAN_V2 ⑱-19 · ⑱-20) — 더하기만
--
-- 규칙(WORK_PACKAGES_V2 2장 10): 있는 표 · 칸 · 제약 · 자료는 지우지도 바꾸지도 않음. 새 칸은 빈 값 = 옛 동작.
--   새 함수는 전부 talk_* 이름(옛 화면이 부르는 kick_room_member · mute_room_member · set_room_co_leader … 는 그대로).
--   다시 만드는 옛 함수는 pick_successor 하나 — 스위치 talk.leader_succession 꺼짐(기본)이면 옛 SQL 과 같은 답.
--
-- "지금 있는 것"과 견줘 이미 있어 건너뛴 것(⑱-20): 방 닫기 7일 기다림 · 알림 · 되돌림(schedule_room_close) ·
--   신고는 방장 안 거치고 운영으로(chat_reports 3명 가림 · submit_report · review_queue) · 방장도 신고됨 ·
--   방장 행동 신고(report_room_action) · 방장 넘기기 · 방 정보 고치기 · 다시 못 들어오게 풀기(lift_room_ban).
--
-- 더하는 것
--   1. 스위치(꺼짐) talk.create_rules(방 만들기 가입 3일 뒤 · 방장인 크루방 5개까지) · talk.leader_succession(방장 30일 →
--      가장 오래된 부방장 · 없으면 가장 오래된 멤버에게 물음) · 값 줄 talk.limits(부방장 3 · 100명 넘는 방 5 · 공지 3 · 정모 리더 2).
--   2. 새 칸: chat_rooms.join_mode('open') · slow_mode_sec(0) · tags('{}') · notice_ids('{}') · chat_members.notify_mode('all') ·
--      chat_messages.hidden_at · hidden_by(null).
--   3. 새 표(전부 runningbom_private — API 로 직접 못 읽음, talk_* 함수로만): 관리 기록 · 가린 글 원문 · 초대 코드 · 가입 요청 ·
--      방장 물음 · 정모 리더 · 정모 출석 표시 · 정모 공지 · "다시 봐 주세요".
--   4. 지킴 트리거: 들어오는 방식(승인 · 초대) · 천천히 모드 · 방 만들기 조건(스위치).
--   5. 함수: 읽기 7(talk_unread_counts — 접힌 창용 가벼운 숫자 · talk_badges — 왕관 · 깃발 한 곳 · talk_room_info · talk_mod_log ·
--      talk_find_rooms · talk_list_join_requests · talk_meetup_board) · 쓰기 17 · 운영 2 · 서버 1(talk_leader_sweep, cron 없음).
--   글은 지우지 않음: 가리기 = 본문을 "가려진 글"로 바꾸고 원문은 운영만 보는 표에 둠(되돌리기 · 운영 결정으로 되살림).
-- 되돌리기: supabase/rollback/20261212100000_v2s_talk_roles_down.sql · 시험: supabase/tests/20261212100000_v2s_talk_roles.test.sql
begin;

-- 0. 스위치 · 값 -------------------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('talk.create_rules', false, '{"min_account_days":3,"max_leader_rooms":5,"note":"켜면 크루방 만들기 = 가입 3일 뒤 · 방장인 크루방 5개까지"}'),
  ('talk.leader_succession', false, '{"inactive_days":30,"offer_days":7,"note":"켜면 방장 30일 → 가장 오래된 부방장, 없으면 가장 오래된 멤버에게 물음(talk_leader_sweep 를 cron 에 걸어야 물음)"}'),
  ('talk.limits', false, '{"co_leader":3,"co_leader_big":5,"big_room":100,"notices":3,"meetup_leaders":2,"note":"값 줄(켜고 끄는 스위치 아님) — 새 talk_* 함수만 읽음"}')
on conflict (key) do nothing;

create or replace function runningbom_private.talk_limit(p_key text, p_default integer) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select case when f.payload ->> p_key ~ '^[0-9]{1,4}$' then (f.payload ->> p_key)::integer end
                   from public.feature_flags f where f.key = 'talk.limits'), p_default);
$$;

-- 부방장 한도: 3명, 사람 수가 big_room(100)을 넘으면 5명.
create or replace function runningbom_private.talk_co_leader_limit(p_room text) returns integer
language sql stable security definer set search_path = '' as $$
  select case when coalesce((select r.member_count from public.chat_rooms r where r.id = p_room), 0) > runningbom_private.talk_limit('big_room', 100)
              then runningbom_private.talk_limit('co_leader_big', 5) else runningbom_private.talk_limit('co_leader', 3) end;
$$;

-- 1. 새 칸 -------------------------------------------------------------------------------------------------
alter table public.chat_rooms
  add column if not exists join_mode text not null default 'open',
  add column if not exists slow_mode_sec smallint not null default 0,
  add column if not exists tags text[] not null default '{}',
  add column if not exists notice_ids uuid[] not null default '{}';
alter table public.chat_members
  add column if not exists notify_mode text not null default 'all';
alter table public.chat_messages
  add column if not exists hidden_at timestamptz,
  add column if not exists hidden_by uuid references auth.users(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chat_rooms_talk_join_mode_check') then
    alter table public.chat_rooms add constraint chat_rooms_talk_join_mode_check check (join_mode in ('open', 'approval', 'invite'));
    alter table public.chat_rooms add constraint chat_rooms_talk_slow_mode_check check (slow_mode_sec in (0, 5, 10, 30, 60, 300));
    alter table public.chat_rooms add constraint chat_rooms_talk_tags_check
      check (tags <@ array['beginner', 'women', 'walk', 'dawn', 'worker', 'slow']::text[]);
    alter table public.chat_rooms add constraint chat_rooms_talk_notices_check check (cardinality(notice_ids) <= 5);
    alter table public.chat_members add constraint chat_members_talk_notify_check check (notify_mode in ('all', 'mention', 'off'));
    alter table public.chat_messages add constraint chat_messages_talk_hidden_check check (hidden_by is null or hidden_at is not null);
  end if;
end $$;
create index if not exists chat_rooms_talk_tags_idx on public.chat_rooms using gin (tags) where kind = 'crew';

-- 2. 새 표(API 로 못 읽음 — 정책 없음 + 권한 거둠) ----------------------------------------------------------
-- 2-1. 관리 기록(옛 chat_room_actions 의 action 목록에 없는 행동). 지우거나 고치지 않음.
create table if not exists runningbom_private.talk_mod_actions (
  id uuid primary key default gen_random_uuid(),
  room_id text references public.chat_rooms(id) on delete cascade,
  meetup_id uuid references public.meetups(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,     -- null = 서버
  target_id uuid references auth.users(id) on delete set null,
  message_id uuid references public.chat_messages(id) on delete set null,
  action text not null check (action in ('hide', 'unhide', 'ban', 'join_mode', 'slow_mode', 'tags', 'join_approve', 'join_reject',
    'notice_add', 'notice_remove', 'leader_offer', 'leader_offer_accept', 'leader_offer_decline', 'leader_auto',
    'meetup_leader_add', 'meetup_leader_remove', 'meetup_notice', 'review_accept')),
  reason text check (reason is null or char_length(reason) <= 60),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  check (room_id is not null or meetup_id is not null)
);
create index if not exists talk_mod_actions_room_idx on runningbom_private.talk_mod_actions(room_id, created_at desc);
create index if not exists talk_mod_actions_target_idx on runningbom_private.talk_mod_actions(target_id);

-- 2-2. 가린 글의 원문(운영만). 되살리면 줄을 지움(원문은 글로 돌아감).
create table if not exists runningbom_private.talk_hidden_originals (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  body text not null,
  sticker_id text,
  hidden_by uuid references auth.users(id) on delete set null,
  hidden_at timestamptz not null default now()
);

-- 2-3. 초대 코드(방장만 봄). 방마다 하나, 다시 만들면 바뀜.
create table if not exists runningbom_private.talk_invites (
  room_id text primary key references public.chat_rooms(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{12}$'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2-4. 가입 요청(승인 방)
create table if not exists runningbom_private.talk_join_requests (
  room_id text not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  primary key (room_id, user_id)
);
create index if not exists talk_join_requests_pending_idx on runningbom_private.talk_join_requests(room_id, created_at) where status = 'pending';

-- 2-5. 방장 물음(방장 30일 · 부방장 없음 → 가장 오래된 멤버에게)
create table if not exists runningbom_private.talk_leader_offers (
  room_id text not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'accepted', 'declined', 'expired', 'void')),
  offered_at timestamptz not null default now(),
  expires_at timestamptz not null,
  answered_at timestamptz,
  primary key (room_id, user_id)
);

-- 2-6. 정모 리더(그 정모만 — 출석 표시 · 공지) · 출석 표시 · 정모 공지
create table if not exists runningbom_private.talk_meetup_leaders (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  set_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create table if not exists runningbom_private.talk_meetup_checkins (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  checked_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create table if not exists runningbom_private.talk_meetup_notices (
  meetup_id uuid primary key references public.meetups(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  set_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 2-7. "다시 봐 주세요"(내보내짐 · 막힘 · 가려짐 · 말 막힘 → 운영. 방장을 거치지 않음)
create table if not exists runningbom_private.talk_review_requests (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('room', 'talk')),       -- room = chat_room_actions · talk = talk_mod_actions
  action_id uuid not null,
  room_id text references public.chat_rooms(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 500),
  status text not null default 'OPEN' check (status in ('OPEN', 'ACCEPTED', 'DISMISSED')),
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  note text check (note is null or char_length(note) <= 200),
  unique (source, action_id, requester_id)
);

do $$
declare t text;
begin
  foreach t in array array['talk_mod_actions', 'talk_hidden_originals', 'talk_invites', 'talk_join_requests', 'talk_leader_offers',
                           'talk_meetup_leaders', 'talk_meetup_checkins', 'talk_meetup_notices', 'talk_review_requests'] loop
    execute format('alter table runningbom_private.%I enable row level security', t);
    execute format('revoke all on runningbom_private.%I from public, anon, authenticated', t);
    execute format('grant all on runningbom_private.%I to service_role', t);
  end loop;
end $$;

-- 3. 도우미 -------------------------------------------------------------------------------------------------
create or replace function runningbom_private.talk_log(p_room text, p_actor uuid, p_target uuid, p_action text,
  p_reason text default null, p_note text default null, p_message uuid default null, p_meetup uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  insert into runningbom_private.talk_mod_actions(room_id, meetup_id, actor_id, target_id, message_id, action, reason, note)
  values (p_room, p_meetup, p_actor, p_target, p_message, p_action, left(p_reason, 60), left(p_note, 200)) returning id into v;
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (p_actor, 'TALK_' || upper(p_action), case when p_room is null then 'MEETUP' else 'CHAT_ROOM' end, coalesce(p_room, p_meetup::text),
          jsonb_build_object('target', p_target, 'reason', p_reason, 'message', p_message, 'talk_action_id', v));
  return v;
end $$;

-- 크루방(회원이 만든 방, 정모 방 빼고)인지
create or replace function runningbom_private.talk_is_crew(p_room text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' from public.chat_rooms r where r.id = p_room), false);
$$;

-- 내(v_me)가 대상(v_target 역할)에게 손댈 수 있나: 방장은 못 건드림 · 부방장은 다른 부방장 못 건드림(운영은 다 됨)
create or replace function runningbom_private.talk_check_target(p_me text, p_target text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_me = 'admin' then return; end if;
  if p_target = 'leader' or (p_target = 'co_leader' and p_me = 'co_leader') then
    perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '방장만');
  end if;
end $$;

-- 정모를 다룰 수 있나: 연 사람 · 정모 리더 · 그 정모의 크루방 방장 · 부방장 · 운영
create or replace function runningbom_private.talk_can_manage_meetup(p_meetup uuid, p_leaders_too boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (public.is_admin()
    or exists (select 1 from public.meetups m where m.id = p_meetup and (m.host_id = auth.uid()
               or (m.room_id is not null and runningbom_private.is_room_manager(m.room_id))))
    or (p_leaders_too and exists (select 1 from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup and l.user_id = auth.uid())));
$$;

-- 4. 지킴 트리거(새 칸이 기본값이면 아무것도 안 함) -----------------------------------------------------------
-- 4-1. 들어오는 방식: 승인 · 초대 방은 talk_request_join(초대 코드) · talk_decide_join(승인)으로만 멤버가 됨.
--      옛 join_room 을 바로 불러도 못 건너뜀. 'open'(기본) = 옛 동작.
create or replace function runningbom_private.talk_join_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_mode text;
begin
  if new.role <> 'member' then return new; end if;
  select r.join_mode into v_mode from public.chat_rooms r where r.id = new.room_id;
  if coalesce(v_mode, 'open') = 'open' or current_setting('talk.join_ok', true) = new.room_id then return new; end if;
  perform runningbom_private.fail(case v_mode when 'approval' then 'ROOM_JOIN_APPROVAL' else 'ROOM_INVITE_ONLY' end,
    case v_mode when 'approval' then '승인 뒤 입장' else '초대 링크로만' end);
  return null;
end $$;
drop trigger if exists talk_join_guard on public.chat_members;
create trigger talk_join_guard before insert on public.chat_members for each row execute function runningbom_private.talk_join_guard();

-- 4-2. 천천히 모드: 멤버는 글 사이 slow_mode_sec 초(방장 · 부방장은 안 막힘). 0(기본) = 옛 동작.
create or replace function runningbom_private.talk_slow_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sec integer; v_last timestamptz;
begin
  select r.slow_mode_sec into v_sec from public.chat_rooms r where r.id = new.room_id;
  if coalesce(v_sec, 0) = 0 or coalesce(runningbom_private.room_role(new.room_id, new.sender_id), 'member') in ('leader', 'co_leader') then
    return new;
  end if;
  select max(m.created_at) into v_last from public.chat_messages m where m.room_id = new.room_id and m.sender_id = new.sender_id;
  if v_last is not null and v_last > now() - make_interval(secs => v_sec) then
    perform runningbom_private.fail('SLOW_MODE', '천천히 모드 · ' ||
      greatest(1, ceil(extract(epoch from (v_last + make_interval(secs => v_sec) - now()))))::integer::text || '초 뒤');
  end if;
  return new;
end $$;
drop trigger if exists talk_slow_guard on public.chat_messages;
create trigger talk_slow_guard before insert on public.chat_messages for each row execute function runningbom_private.talk_slow_guard();

-- 4-3. 방 만들기(스위치 talk.create_rules, 기본 꺼짐): 가입 3일 뒤 · 방장인 크루방 5개까지. 정모 방 · 운영 방은 안 봄.
create or replace function runningbom_private.talk_create_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f public.feature_flags%rowtype; v_days integer; v_max integer; v_created timestamptz;
begin
  if new.kind <> 'crew' or coalesce(new.room_type, 'crew') <> 'crew' or new.owner_id is null then return new; end if;
  select * into f from public.feature_flags where key = 'talk.create_rules';
  if not coalesce(f.enabled, false) then return new; end if;
  v_days := case when f.payload ->> 'min_account_days' ~ '^[0-9]{1,3}$' then (f.payload ->> 'min_account_days')::integer else 3 end;
  v_max := case when f.payload ->> 'max_leader_rooms' ~ '^[0-9]{1,3}$' then (f.payload ->> 'max_leader_rooms')::integer else 5 end;
  select u.created_at into v_created from auth.users u where u.id = new.owner_id;
  if v_created is null or v_created > now() - make_interval(days => v_days) then
    perform runningbom_private.fail('ROOM_CREATE_TOO_NEW', '가입 ' || v_days || '일 뒤부터');
  end if;
  if (select count(*) from public.chat_members m join public.chat_rooms r on r.id = m.room_id
      where m.user_id = new.owner_id and m.role = 'leader' and r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew'
        and r.status <> 'closed') >= v_max then
    perform runningbom_private.fail('ROOM_LEADER_LIMIT', '방장인 방 ' || v_max || '개까지');
  end if;
  return new;
end $$;
drop trigger if exists talk_create_guard on public.chat_rooms;
create trigger talk_create_guard before insert on public.chat_rooms for each row execute function runningbom_private.talk_create_guard();

-- 4-4. 방장 다음 사람(옛 함수 다시 만듦). 스위치 꺼짐 = 옛 SQL 그대로(부방장 최근 활동 → 온도 → 먼저 들어온 멤버).
--      켜짐 = 가장 오래된 부방장 → 없으면: 사람이 부를 때(방장 나가기 · 운영 회수) 가장 오래된 멤버 /
--      서버 정리 작업(로그인 없음 = 5분 meet_sweep)일 때 null → 자동으로 안 넘기고 talk_leader_sweep 가 그 멤버에게 물음.
create or replace function runningbom_private.pick_successor(p_room text, p_except uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  if not runningbom_private.flag_on('talk.leader_succession') then
    return (select m.user_id from public.chat_members m
            where m.room_id = p_room and m.user_id <> p_except
              and not runningbom_private.is_sanctioned(m.user_id)
            order by (m.role = 'co_leader') desc,
                     case when m.role = 'co_leader' then m.last_active_at end desc nulls last,
                     runningbom_private.temp_for(m.user_id) desc, m.joined_at
            limit 1);
  end if;
  select m.user_id into v from public.chat_members m
  where m.room_id = p_room and m.user_id <> p_except and m.role = 'co_leader' and not runningbom_private.is_sanctioned(m.user_id)
  order by m.joined_at, m.user_id limit 1;
  if v is not null or auth.uid() is null then return v; end if;
  return (select m.user_id from public.chat_members m
          where m.room_id = p_room and m.user_id <> p_except and not runningbom_private.is_sanctioned(m.user_id)
          order by m.joined_at, m.user_id limit 1);
end $$;

-- 5. 읽기 ---------------------------------------------------------------------------------------------------
-- 5-1. 접힌 창 · 칩용 가벼운 숫자(실시간 없음 — 60초마다 1번). 방 여러 개를 한 번에.
--      안 읽은 수 = count_my_unread_by_room 과 같은 규칙(내 말 · 가린 말 · 차단한 사람 말 빼고, 99까지) + 가려진 글 뺌.
--      mentioned = 안 읽은 말(최근 99개) 중 "@내 닉네임".
create or replace function public.talk_unread_counts(p_room_ids text[] default null)
returns table (room_id text, unread integer, mentioned boolean, last_at timestamptz, notify_mode text, status text)
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as uid, (select p.nickname from public.profiles p where p.user_id = auth.uid()) as nick)
  select m.room_id, coalesce(x.n, 0), coalesce(x.at_me, false), lm.created_at, m.notify_mode, r.status
  from me
  join public.chat_members m on m.user_id = me.uid
  join public.chat_rooms r on r.id = m.room_id
  left join lateral (
    select count(*)::integer as n, bool_or(me.nick is not null and position('@' || me.nick in z.body) > 0) as at_me
    from (select c.body from public.chat_messages c
          where c.room_id = m.room_id and c.status = 'ACTIVE' and c.hidden_at is null and c.sender_id <> m.user_id
            and (m.last_read_at is null or c.created_at > m.last_read_at) and public.can_view_user(c.sender_id)
          order by c.created_at desc limit 99) z) x on true
  left join lateral (select c.created_at from public.chat_messages c
                     where c.room_id = m.room_id and c.status = 'ACTIVE' order by c.created_at desc limit 1) lm on true
  where p_room_ids is null or m.room_id = any(p_room_ids)
  order by m.room_id
  limit 200;
$$;

-- 5-2. 왕관 · 깃발 한 곳(톡 글 이름 앞 · 멤버 목록 · 프로필 · 정모 참가자 줄). 방마다 다름.
--      방: 그 방 멤버의 역할(방장 = gold · 부방장 = silver) + 정모 방이면 그 정모의 연 사람 · 정모 리더 = 깃발.
--      정모: 참가자(+ 연 사람) + 그 정모의 크루방 역할 + 깃발. 보려면 방을 읽을 수 있거나 그 정모 참가자.
create or replace function public.talk_badges(p_room_id text default null, p_meetup_id uuid default null, p_user_ids uuid[] default null)
returns table (user_id uuid, role text, badge text, flag boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare mt public.meetups%rowtype; v_room text := p_room_id; v_meetup uuid := p_meetup_id;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_meetup_id is not null then
    select * into mt from public.meetups m where m.id = p_meetup_id;
    if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
    if not (public.is_admin() or mt.host_id = auth.uid() or runningbom_private.is_meetup_participant(p_meetup_id)
            or (mt.room_id is not null and runningbom_private.is_room_member(mt.room_id))) then
      perform runningbom_private.fail('NOT_MEETUP_MEMBER', '정모 참가자만');
    end if;
    v_room := coalesce(p_room_id, mt.room_id);
    return query
      select u.uid, cm.role, case cm.role when 'leader' then 'gold' when 'co_leader' then 'silver' end,
             (u.uid = mt.host_id or exists (select 1 from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup_id and l.user_id = u.uid))
      from (select x.user_id as uid from public.meetup_members x where x.meetup_id = p_meetup_id and x.status in ('going', 'attended', 'no_show')
            union select mt.host_id) u
      left join public.chat_members cm on cm.room_id = v_room and cm.user_id = u.uid
      where p_user_ids is null or u.uid = any(p_user_ids);
    return;
  end if;
  if v_room is null then raise exception 'room or meetup required' using errcode = '22023'; end if;
  if not runningbom_private.can_read_room(v_room) then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  select r.meetup_id into v_meetup from public.chat_rooms r where r.id = v_room and r.room_type = 'meetup';
  return query
    select cm.user_id, cm.role, case cm.role when 'leader' then 'gold' when 'co_leader' then 'silver' end,
           (v_meetup is not null and (exists (select 1 from public.meetups m where m.id = v_meetup and m.host_id = cm.user_id)
             or exists (select 1 from runningbom_private.talk_meetup_leaders l where l.meetup_id = v_meetup and l.user_id = cm.user_id)))
    from public.chat_members cm
    where cm.room_id = v_room and (p_user_ids is null or cm.user_id = any(p_user_ids))
    order by case cm.role when 'leader' then 0 when 'co_leader' then 1 else 2 end, cm.joined_at
    limit 1000;
end $$;

-- 5-3. 창 머리(방 하나): 들어오는 방식 · 초대 코드(방장만) · 천천히 · 딱지 · 공지 3 · 내 알림 · 내 말 막힘 · 부방장 수/한도 ·
--      가입 요청 수(방장 · 부방장) · 나에게 온 방장 물음. 멤버가 아니면 방 찾기용 칸만(공지 · 내 칸 없음).
create or replace function public.talk_room_info(p_room_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_uid uuid := auth.uid(); v_role text; v_mgr boolean; v_member boolean; v_ids uuid[]; v_me public.chat_members%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into r from public.chat_rooms x where x.id = p_room_id;
  if not found or not runningbom_private.can_see_room(r.kind, r.status, r.id) then perform runningbom_private.fail('ROOM_NOT_FOUND'); end if;
  select * into v_me from public.chat_members m where m.room_id = p_room_id and m.user_id = v_uid;
  v_member := v_me.user_id is not null;
  v_role := v_me.role;
  v_mgr := runningbom_private.is_room_manager(p_room_id);
  v_ids := case when cardinality(r.notice_ids) > 0 then r.notice_ids when r.pinned_message_id is not null then array[r.pinned_message_id] else '{}' end;
  return jsonb_build_object(
    'room_id', r.id, 'my_role', v_role, 'join_mode', r.join_mode,
    'invite_code', case when v_role = 'leader' or public.is_admin() then (select i.code from runningbom_private.talk_invites i where i.room_id = r.id) end,
    'slow_mode_sec', r.slow_mode_sec, 'tags', to_jsonb(r.tags),
    'notices', case when v_member or public.is_admin() then coalesce((
        select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'sender_id', c.sender_id, 'created_at', c.created_at) order by array_position(v_ids, c.id))
        from public.chat_messages c
        where c.id = any(v_ids) and c.room_id = r.id and c.status = 'ACTIVE' and c.hidden_at is null and public.can_view_user(c.sender_id)), '[]'::jsonb)
      else '[]'::jsonb end,
    'my_notify', v_me.notify_mode, 'my_muted_until', case when v_me.muted_until > now() then v_me.muted_until end,
    'co_leader_count', (select count(*) from public.chat_members m where m.room_id = r.id and m.role = 'co_leader'),
    'co_leader_limit', runningbom_private.talk_co_leader_limit(r.id),
    'pending_joins', case when v_mgr then (select count(*) from runningbom_private.talk_join_requests q where q.room_id = r.id and q.status = 'pending') end,
    'leader_offer', (select jsonb_build_object('expires_at', o.expires_at) from runningbom_private.talk_leader_offers o
                     where o.room_id = r.id and o.user_id = v_uid and o.status = 'open' and o.expires_at > now()));
end $$;

-- 5-4. 방 관리 기록(방장 · 부방장 · 운영): 옛 기록(내보내기 · 말 막기 · 공지 · 부방장 · 넘기기 · 닫기) + 새 기록(가리기 · 막기 · 승인 · 공지 3 …)
create or replace function public.talk_mod_log(p_room_id text, p_limit integer default 50, p_before timestamptz default null)
returns table (id uuid, source text, action text, actor_id uuid, actor_nickname text, target_id uuid, target_nickname text,
               reason text, note text, message_id uuid, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not runningbom_private.is_room_manager(p_room_id) then perform runningbom_private.fail('ROOM_MANAGER_REQUIRED', '방장 · 부방장만'); end if;
  return query
    select z.id, z.source, z.action, z.actor_id, pa.nickname, z.target_id, pt.nickname, z.reason, z.note, z.message_id, z.created_at
    from (select a.id, 'room'::text as source, a.action, a.actor_id, a.target_id, a.reason, a.note, null::uuid as message_id, a.created_at
          from public.chat_room_actions a where a.room_id = p_room_id and a.action <> 'create'
          union all
          select t.id, 'talk', t.action, t.actor_id, t.target_id, t.reason, t.note, t.message_id, t.created_at
          from runningbom_private.talk_mod_actions t where t.room_id = p_room_id) z
    left join public.profiles pa on pa.user_id = z.actor_id
    left join public.profiles pt on pt.user_id = z.target_id
    where p_before is null or z.created_at < p_before
    order by z.created_at desc, z.id
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

-- 5-5. 방 찾기 — 딱지 칩으로 거름(딱지를 전부 가진 크루방 · 닫힌 방 빼고 · 차단한 방장 빼고)
create or replace function public.talk_find_rooms(p_tags text[] default '{}', p_sido text default null, p_limit integer default 30)
returns table (room_id text, title text, sido text, region_code text, member_count integer, status text, tags text[], join_mode text, slow_mode_sec smallint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform runningbom_private.require_meet_ready();
  if not (coalesce(p_tags, '{}') <@ array['beginner', 'women', 'walk', 'dawn', 'worker', 'slow']::text[]) then
    perform runningbom_private.fail('TALK_TAG_UNKNOWN', '없는 딱지');
  end if;
  return query
    select r.id, r.title, r.sido, r.region_code, r.member_count, r.status, r.tags, r.join_mode, r.slow_mode_sec
    from public.chat_rooms r
    where r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' and r.status <> 'closed'
      and r.tags @> coalesce(p_tags, '{}') and (p_sido is null or r.sido = p_sido)
      and (r.owner_id is null or public.can_view_user(r.owner_id))
    order by r.member_count desc, r.id
    limit least(greatest(coalesce(p_limit, 30), 1), 100);
end $$;

create or replace function public.talk_list_join_requests(p_room_id text)
returns table (user_id uuid, nickname text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not runningbom_private.is_room_manager(p_room_id) then perform runningbom_private.fail('ROOM_MANAGER_REQUIRED', '방장 · 부방장만'); end if;
  return query
    select q.user_id, coalesce(p.nickname, '러너'), q.created_at
    from runningbom_private.talk_join_requests q left join public.profiles p on p.user_id = q.user_id
    where q.room_id = p_room_id and q.status = 'pending'
    order by q.created_at limit 200;
end $$;

-- 5-6. 정모 판: 정모 리더 · 공지 · 출석 표시 · 내가 다룰 수 있나
create or replace function public.talk_meetup_board(p_meetup_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare mt public.meetups%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into mt from public.meetups where id = p_meetup_id;
  if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
  if not (public.is_admin() or mt.host_id = auth.uid() or runningbom_private.is_meetup_participant(p_meetup_id)
          or (mt.room_id is not null and runningbom_private.is_room_member(mt.room_id))) then
    perform runningbom_private.fail('NOT_MEETUP_MEMBER', '정모 참가자만');
  end if;
  return jsonb_build_object(
    'leaders', coalesce((select jsonb_agg(l.user_id order by l.created_at) from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup_id), '[]'::jsonb),
    'notice', (select n.body from runningbom_private.talk_meetup_notices n where n.meetup_id = p_meetup_id),
    'checkins', coalesce((select jsonb_agg(c.user_id order by c.created_at) from runningbom_private.talk_meetup_checkins c where c.meetup_id = p_meetup_id), '[]'::jsonb),
    'can_manage', runningbom_private.talk_can_manage_meetup(p_meetup_id, true));
end $$;

-- 6. 쓰기 — 방장 · 부방장 ------------------------------------------------------------------------------------
-- 6-1. 글 가리기 / 되살리기. 글은 남음("가려진 글"), 원문은 운영만 보는 표로. 부방장은 방장 · 다른 부방장 글 못 가림.
create or replace function public.talk_hide_message(p_message_id uuid, p_hide boolean default true, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.chat_messages%rowtype; v_me text; o runningbom_private.talk_hidden_originals%rowtype;
begin
  select * into m from public.chat_messages where id = p_message_id for update;
  if not found then
    if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
    perform runningbom_private.fail('MESSAGE_NOT_FOUND', '없는 말');
  end if;
  v_me := runningbom_private.require_room_manager(m.room_id, false);
  if m.sender_id <> auth.uid() then
    perform runningbom_private.talk_check_target(v_me, runningbom_private.room_role(m.room_id, m.sender_id));
  end if;
  if coalesce(p_hide, true) then
    if m.hidden_at is not null then return jsonb_build_object('message_id', m.id, 'hidden', true); end if;
    insert into runningbom_private.talk_hidden_originals(message_id, body, sticker_id, hidden_by) values (m.id, m.body, m.sticker_id, auth.uid())
    on conflict (message_id) do nothing;
    update public.chat_messages set hidden_at = now(), hidden_by = auth.uid(), body = '가려진 글', sticker_id = null where id = m.id;
    perform runningbom_private.talk_log(m.room_id, auth.uid(), m.sender_id, 'hide', left(p_reason, 60), null, m.id);
    return jsonb_build_object('message_id', m.id, 'hidden', true);
  end if;
  if m.hidden_at is null then return jsonb_build_object('message_id', m.id, 'hidden', false); end if;
  select * into o from runningbom_private.talk_hidden_originals where message_id = m.id;
  update public.chat_messages set hidden_at = null, hidden_by = null, body = coalesce(o.body, m.body), sticker_id = o.sticker_id where id = m.id;
  delete from runningbom_private.talk_hidden_originals where message_id = m.id;
  perform runningbom_private.talk_log(m.room_id, auth.uid(), m.sender_id, 'unhide', left(p_reason, 60), null, m.id);
  return jsonb_build_object('message_id', m.id, 'hidden', false);
end $$;

-- 6-2. 잠깐 말 못 하게: 10분 · 1시간(60) · 1일(1440) · 풀기(0). 기록은 옛 기록 표(mute · unmute)에.
create or replace function public.talk_mute(p_room_id text, p_user uuid, p_minutes integer, p_reason text default null) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_me text; v_target text; v_until timestamptz;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, false);
  if p_minutes is null or p_minutes not in (0, 10, 60, 1440) then raise exception 'invalid minutes' using errcode = '22023'; end if;
  v_target := runningbom_private.room_role(p_room_id, p_user);
  if v_target is null or p_user = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  perform runningbom_private.talk_check_target(v_me, v_target);
  v_until := case when p_minutes = 0 then null else now() + make_interval(mins => p_minutes) end;
  update public.chat_members set muted_until = v_until where room_id = p_room_id and user_id = p_user;
  perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, case when v_until is null then 'unmute' else 'mute' end,
    left(p_reason, 60), p_minutes || 'm');
  if v_until is not null then
    perform runningbom_private.notify(p_user, 'room_muted', p_room_id, jsonb_build_object('until', v_until, 'minutes', p_minutes));
  end if;
  return v_until;
end $$;

-- 6-3. 내보내기(다시 들어올 수 있음) — 방장 · 부방장. 기록 = 옛 'kick'(알림의 action_id · 방장 행동 신고가 그대로 이어짐).
create or replace function public.talk_kick(p_room_id text, p_user uuid, p_reason text, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_me text; v_target text; v_action uuid;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, false);
  if p_reason is null or p_reason not in ('rule_violation', 'ad', 'contact_request', 'other') then
    perform runningbom_private.fail('KICK_REASON_REQUIRED', '내보내는 사유 선택');
  end if;
  v_target := runningbom_private.room_role(p_room_id, p_user);
  if v_target is null or p_user = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  perform runningbom_private.talk_check_target(v_me, v_target);
  delete from public.chat_members where room_id = p_room_id and user_id = p_user;
  v_action := runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'kick', p_reason, p_note);
  perform runningbom_private.notify(p_user, 'room_kicked', p_room_id,
    jsonb_build_object('title', (select title from public.chat_rooms where id = p_room_id), 'ban', false));
  perform runningbom_private.recount_room(p_room_id);
  return v_action;
end $$;

-- 6-4. 다시 못 들어오게(방장만 · 운영). 멤버면 내보내기까지. 돌려줌 = 새 기록 'ban' id("다시 봐 주세요"에 씀).
create or replace function public.talk_ban(p_room_id text, p_user uuid, p_reason text, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_me text; v_target text; v_action uuid;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, true);
  if p_reason is null or p_reason not in ('rule_violation', 'ad', 'contact_request', 'other') then
    perform runningbom_private.fail('KICK_REASON_REQUIRED', '내보내는 사유 선택');
  end if;
  if p_user is null or p_user = auth.uid() or not exists (select 1 from auth.users where id = p_user) then
    perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만');
  end if;
  v_target := runningbom_private.room_role(p_room_id, p_user);
  if v_target = 'leader' then perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '방장만'); end if;
  if v_target is not null then
    delete from public.chat_members where room_id = p_room_id and user_id = p_user;
    perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'kick', p_reason, p_note);
  end if;
  insert into public.chat_room_bans(room_id, user_id, reason, banned_by) values (p_room_id, p_user, p_reason, auth.uid())
  on conflict (room_id, user_id) do update set reason = excluded.reason, banned_by = excluded.banned_by,
    created_at = now(), lifted_at = null, lifted_by = null;
  update runningbom_private.talk_join_requests set status = 'rejected', decided_by = auth.uid(), decided_at = now()
  where room_id = p_room_id and user_id = p_user and status = 'pending';
  v_action := runningbom_private.talk_log(p_room_id, auth.uid(), p_user, 'ban', p_reason, p_note);
  if v_target is not null then
    perform runningbom_private.notify(p_user, 'room_kicked', p_room_id,
      jsonb_build_object('title', (select title from public.chat_rooms where id = p_room_id), 'ban', true, 'talk_action_id', v_action));
    perform runningbom_private.recount_room(p_room_id);
  end if;
  return v_action;
end $$;

-- 6-5. 부방장 세우기 · 내리기(방장만) — 3명, 100명 넘는 방 5명(서버 값 talk.limits). 옛 set_room_co_leader(2명)는 그대로.
create or replace function public.talk_set_co_leader(p_room_id text, p_user uuid, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_role text; v_limit integer;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  perform 1 from public.chat_rooms where id = p_room_id for update;
  v_role := runningbom_private.room_role(p_room_id, p_user);
  if v_role is null or v_role = 'leader' then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  v_limit := runningbom_private.talk_co_leader_limit(p_room_id);
  if p_on and v_role <> 'co_leader' then
    if (select count(*) from public.chat_members where room_id = p_room_id and role = 'co_leader') >= v_limit then
      perform runningbom_private.fail('CO_LEADER_LIMIT', '부방장 ' || v_limit || '명까지');
    end if;
    update public.chat_members set role = 'co_leader' where room_id = p_room_id and user_id = p_user;
    perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'co_leader_add');
  elsif not p_on and v_role = 'co_leader' then
    update public.chat_members set role = 'member' where room_id = p_room_id and user_id = p_user;
    perform runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'co_leader_remove');
  end if;
  return jsonb_build_object('co_leaders', coalesce((select jsonb_agg(m.user_id order by m.joined_at) from public.chat_members m
                                                    where m.room_id = p_room_id and m.role = 'co_leader'), '[]'::jsonb),
                            'limit', v_limit);
end $$;

-- 6-6. 공지 고정 3개까지(새 것이 앞). 옛 pinned_message_id 는 맨 앞 공지와 같게(옛 화면은 1개를 봄).
create or replace function public.talk_pin_notice(p_room_id text, p_message_id uuid, p_on boolean default true) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_ids uuid[]; v_limit integer := runningbom_private.talk_limit('notices', 3);
begin
  perform runningbom_private.require_room_manager(p_room_id, false);
  select * into r from public.chat_rooms where id = p_room_id for update;
  -- 지금 공지(옛 1개 포함) 중 아직 보이는 말만
  v_ids := array(select x.id from unnest(case when cardinality(r.notice_ids) > 0 then r.notice_ids
                                              when r.pinned_message_id is not null then array[r.pinned_message_id] else '{}'::uuid[] end)
                       with ordinality as x(id, n)
                 where exists (select 1 from public.chat_messages c where c.id = x.id and c.room_id = p_room_id and c.status = 'ACTIVE' and c.hidden_at is null)
                 order by x.n);
  if coalesce(p_on, true) then
    if not exists (select 1 from public.chat_messages c where c.id = p_message_id and c.room_id = p_room_id and c.status = 'ACTIVE' and c.hidden_at is null) then
      perform runningbom_private.fail('MESSAGE_NOT_FOUND', '없는 말');
    end if;
    if p_message_id = any(v_ids) then return v_ids; end if;
    if cardinality(v_ids) >= v_limit then perform runningbom_private.fail('NOTICE_LIMIT', '공지 ' || v_limit || '개까지'); end if;
    v_ids := array[p_message_id] || v_ids;
    perform runningbom_private.talk_log(p_room_id, auth.uid(), null, 'notice_add', null, null, p_message_id);
  else
    if not (p_message_id = any(v_ids)) and r.pinned_message_id is distinct from p_message_id then return v_ids; end if;
    v_ids := array_remove(v_ids, p_message_id);
    perform runningbom_private.talk_log(p_room_id, auth.uid(), null, 'notice_remove', null, null, p_message_id);
  end if;
  update public.chat_rooms set notice_ids = v_ids, pinned_message_id = v_ids[1] where id = p_room_id;
  return v_ids;
end $$;

-- 6-7. 들어오는 방식(방장만 · 크루방만): 누구나 · 승인 · 초대 링크(invite 를 다시 부르면 새 코드, 다른 방식으로 바꾸면 코드 지움)
create or replace function public.talk_set_join_mode(p_room_id text, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  if p_mode is null or p_mode not in ('open', 'approval', 'invite') then raise exception 'invalid mode' using errcode = '22023'; end if;
  if not runningbom_private.talk_is_crew(p_room_id) then perform runningbom_private.fail('CREW_ROOM_ONLY', '크루방만'); end if;
  update public.chat_rooms set join_mode = p_mode where id = p_room_id;
  if p_mode = 'invite' then
    loop
      v_code := substr(md5(random()::text || clock_timestamp()::text || p_room_id), 1, 12);
      exit when not exists (select 1 from runningbom_private.talk_invites where code = v_code);
    end loop;
    insert into runningbom_private.talk_invites(room_id, code, created_by) values (p_room_id, v_code, auth.uid())
    on conflict (room_id) do update set code = excluded.code, created_by = excluded.created_by, created_at = now();
  else
    delete from runningbom_private.talk_invites where room_id = p_room_id;
  end if;
  perform runningbom_private.talk_log(p_room_id, auth.uid(), null, 'join_mode', p_mode);
  return jsonb_build_object('join_mode', p_mode, 'invite_code', v_code);
end $$;

-- 6-8. 들어가기(새 화면): 누구나 = 옛 join_room 그대로 · 승인 = 요청(방장 · 부방장에게 알림) · 초대 = 코드가 맞으면 들어감.
create or replace function public.talk_request_join(p_room_id text, p_rules_agreed boolean default false, p_invite_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; r public.chat_rooms%rowtype; v jsonb; q runningbom_private.talk_join_requests%rowtype; u record; v_nick text;
begin
  v_uid := runningbom_private.require_meet_ready();
  if p_rules_agreed is not true then perform runningbom_private.fail('RULES_REQUIRED', '규칙 3줄 동의 필요'); end if;
  select * into r from public.chat_rooms where id = p_room_id;
  if not found then perform runningbom_private.fail('ROOM_NOT_FOUND'); end if;
  if exists (select 1 from public.chat_members where room_id = p_room_id and user_id = v_uid) then
    return jsonb_build_object('state', 'already', 'status', r.status, 'member_count', r.member_count);
  end if;
  if r.join_mode = 'invite' then
    if p_invite_code is null then perform runningbom_private.fail('ROOM_INVITE_ONLY', '초대 링크로만'); end if;
    if not exists (select 1 from runningbom_private.talk_invites i where i.room_id = p_room_id and i.code = p_invite_code) then
      perform runningbom_private.fail('INVITE_CODE_WRONG', '초대 링크 확인');
    end if;
    perform set_config('talk.join_ok', p_room_id, true);
    v := public.join_room(p_room_id, true);
    perform set_config('talk.join_ok', '', true);
    return jsonb_build_object('state', 'joined', 'status', v ->> 'status', 'member_count', (v ->> 'member_count')::integer);
  elsif r.join_mode = 'approval' then
    if r.status = 'closed' then perform runningbom_private.fail('ROOM_CLOSED', '닫힌 방'); end if;
    if exists (select 1 from public.chat_room_bans b where b.room_id = p_room_id and b.user_id = v_uid and b.lifted_at is null) then
      perform runningbom_private.fail('ROOM_BANNED', '이 방은 다시 못 들어감');
    end if;
    if r.owner_id is not null and exists (select 1 from public.blocks b
        where (b.blocker_id = v_uid and b.blocked_id = r.owner_id) or (b.blocker_id = r.owner_id and b.blocked_id = v_uid)) then
      perform runningbom_private.fail('ROOM_NOT_FOUND');
    end if;
    select * into q from runningbom_private.talk_join_requests where room_id = p_room_id and user_id = v_uid for update;
    if q.status = 'pending' then return jsonb_build_object('state', 'pending', 'status', r.status, 'member_count', r.member_count); end if;
    if q.status = 'rejected' and q.decided_at > now() - interval '7 days' then perform runningbom_private.fail('JOIN_REJECTED', '7일 뒤 다시'); end if;
    insert into runningbom_private.talk_join_requests(room_id, user_id) values (p_room_id, v_uid)
    on conflict (room_id, user_id) do update set status = 'pending', created_at = now(), decided_by = null, decided_at = null;
    perform runningbom_private.record_community_rules();
    select nickname into v_nick from public.profiles where user_id = v_uid;
    for u in select m.user_id from public.chat_members m where m.room_id = p_room_id and m.role in ('leader', 'co_leader') loop
      perform runningbom_private.notify(u.user_id, 'room_member_joined', p_room_id,
        jsonb_build_object('title', r.title, 'nickname', coalesce(v_nick, '러너'), 'request', true));
    end loop;
    return jsonb_build_object('state', 'pending', 'status', r.status, 'member_count', r.member_count);
  end if;
  v := public.join_room(p_room_id, true);
  return jsonb_build_object('state', case when (v ->> 'already')::boolean then 'already' else 'joined' end,
    'status', v ->> 'status', 'member_count', coalesce((v ->> 'member_count')::integer, r.member_count));
end $$;

-- 6-9. 가입 받기 · 거절(방장 · 부방장). 받을 때 들어오는 사람 쪽 조건(19세 · 제재 · 막힘 · 닫힘 · 톡방 한도)을 다시 봄.
create or replace function public.talk_decide_join(p_room_id text, p_user uuid, p_approve boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.chat_rooms%rowtype; v_limit integer; v_joined integer;
begin
  perform runningbom_private.require_room_manager(p_room_id, false);
  select * into r from public.chat_rooms where id = p_room_id for update;
  if not exists (select 1 from runningbom_private.talk_join_requests q where q.room_id = p_room_id and q.user_id = p_user and q.status = 'pending') then
    perform runningbom_private.fail('JOIN_REQUEST_NONE', '없는 요청');
  end if;
  if not coalesce(p_approve, false) then
    update runningbom_private.talk_join_requests set status = 'rejected', decided_by = auth.uid(), decided_at = now()
    where room_id = p_room_id and user_id = p_user;
    perform runningbom_private.talk_log(p_room_id, auth.uid(), p_user, 'join_reject');
    perform runningbom_private.notify(p_user, 'room_member_joined', p_room_id, jsonb_build_object('title', r.title, 'approved', false));
    return jsonb_build_object('state', 'rejected');
  end if;
  if r.status = 'closed' then perform runningbom_private.fail('ROOM_CLOSED', '닫힌 방'); end if;
  if not runningbom_private.meet_age_ok_for(p_user) then perform runningbom_private.fail('MEET_AGE_REQUIRED', '만 19세부터'); end if;
  if runningbom_private.is_sanctioned(p_user) then perform runningbom_private.fail('SANCTIONED', '이용 제한 중'); end if;
  if exists (select 1 from public.chat_room_bans b where b.room_id = p_room_id and b.user_id = p_user and b.lifted_at is null) then
    perform runningbom_private.fail('ROOM_BANNED', '이 방은 다시 못 들어감');
  end if;
  if not exists (select 1 from public.chat_members where room_id = p_room_id and user_id = p_user) then
    if runningbom_private.talk_is_crew(p_room_id) then
      select count(*) into v_joined from public.chat_members m join public.chat_rooms x on x.id = m.room_id
      where m.user_id = p_user and x.kind = 'crew' and coalesce(x.room_type, 'crew') = 'crew' and x.status <> 'closed';
      v_limit := runningbom_private.limit_for(p_user, 'chat_rooms');
      if v_limit is not null and v_joined >= v_limit then perform runningbom_private.fail('LIMIT_CHAT_ROOMS', '톡방 한도'); end if;
    end if;
    perform set_config('talk.join_ok', p_room_id, true);
    insert into public.chat_members(room_id, user_id, role) values (p_room_id, p_user, 'member');
    perform set_config('talk.join_ok', '', true);
    perform runningbom_private.recount_room(p_room_id);
  end if;
  update runningbom_private.talk_join_requests set status = 'approved', decided_by = auth.uid(), decided_at = now()
  where room_id = p_room_id and user_id = p_user;
  perform runningbom_private.talk_log(p_room_id, auth.uid(), p_user, 'join_approve');
  perform runningbom_private.notify(p_user, 'room_member_joined', p_room_id, jsonb_build_object('title', r.title, 'approved', true));
  return jsonb_build_object('state', 'joined');
end $$;

-- 6-10. 천천히 모드(방장만): 0 · 5 · 10 · 30 · 60 · 300초
create or replace function public.talk_set_slow_mode(p_room_id text, p_seconds integer) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  if p_seconds is null or p_seconds not in (0, 5, 10, 30, 60, 300) then raise exception 'invalid seconds' using errcode = '22023'; end if;
  update public.chat_rooms set slow_mode_sec = p_seconds where id = p_room_id;
  perform runningbom_private.talk_log(p_room_id, auth.uid(), null, 'slow_mode', null, p_seconds || 's');
  return p_seconds;
end $$;

-- 6-11. 방 딱지(방장만 · 크루방만): 초보 환영 · 여성만 · 걷기 · 새벽 · 직장인 · 느리게 — 방 찾기 칩
create or replace function public.talk_set_room_tags(p_room_id text, p_tags text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare v_all text[] := array['beginner', 'women', 'walk', 'dawn', 'worker', 'slow']; v text[];
begin
  perform runningbom_private.require_room_manager(p_room_id, true);
  if not runningbom_private.talk_is_crew(p_room_id) then perform runningbom_private.fail('CREW_ROOM_ONLY', '크루방만'); end if;
  if not (coalesce(p_tags, '{}') <@ v_all) then perform runningbom_private.fail('TALK_TAG_UNKNOWN', '없는 딱지'); end if;
  v := array(select t from unnest(v_all) with ordinality x(t, n) where t = any(coalesce(p_tags, '{}')) order by n);
  update public.chat_rooms set tags = v where id = p_room_id;
  perform runningbom_private.talk_log(p_room_id, auth.uid(), null, 'tags', null, array_to_string(v, ','));
  return v;
end $$;

-- 7. 쓰기 — 나 · 정모 리더 · 당한 사람 ------------------------------------------------------------------------
-- 7-1. 방마다 알림: 전부 · 내 이름만 · 끔(보내기는 알림 쪽이 이 칸을 읽음)
create or replace function public.talk_set_room_notify(p_room_id text, p_mode text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_mode is null or p_mode not in ('all', 'mention', 'off') then raise exception 'invalid mode' using errcode = '22023'; end if;
  update public.chat_members set notify_mode = p_mode where room_id = p_room_id and user_id = auth.uid();
  if not found then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  return p_mode;
end $$;

-- 7-2. 정모 리더(그 정모만, 2명까지): 연 사람 · 그 정모의 크루방 방장 · 부방장 · 운영이 세움. 대상 = 그 정모 참석자.
create or replace function public.talk_set_meetup_leader(p_meetup_id uuid, p_user uuid, p_on boolean) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare mt public.meetups%rowtype; v_limit integer := runningbom_private.talk_limit('meetup_leaders', 2);
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into mt from public.meetups where id = p_meetup_id for update;
  if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
  if not runningbom_private.talk_can_manage_meetup(p_meetup_id, false) then perform runningbom_private.fail('NOT_HOST', '연 사람만'); end if;
  if mt.status not in ('recruiting', 'confirmed') then perform runningbom_private.fail('MEETUP_NOT_ACTIVE', '끝난 정모'); end if;
  if coalesce(p_on, false) then
    if p_user = mt.host_id or exists (select 1 from runningbom_private.talk_meetup_leaders where meetup_id = p_meetup_id and user_id = p_user) then
      null;   -- 연 사람은 늘 깃발 · 이미 리더
    elsif not exists (select 1 from public.meetup_members x where x.meetup_id = p_meetup_id and x.user_id = p_user and x.status = 'going') then
      perform runningbom_private.fail('NOT_MEETUP_MEMBER', '정모 참가자만');
    elsif (select count(*) from runningbom_private.talk_meetup_leaders where meetup_id = p_meetup_id) >= v_limit then
      perform runningbom_private.fail('MEETUP_LEADER_LIMIT', '정모 리더 ' || v_limit || '명까지');
    else
      insert into runningbom_private.talk_meetup_leaders(meetup_id, user_id, set_by) values (p_meetup_id, p_user, auth.uid());
      perform runningbom_private.talk_log(mt.room_id, auth.uid(), p_user, 'meetup_leader_add', null, null, null, p_meetup_id);
    end if;
  else
    delete from runningbom_private.talk_meetup_leaders where meetup_id = p_meetup_id and user_id = p_user;
    if found then perform runningbom_private.talk_log(mt.room_id, auth.uid(), p_user, 'meetup_leader_remove', null, null, null, p_meetup_id); end if;
  end if;
  return array(select l.user_id from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup_id order by l.created_at);
end $$;

-- 7-3. 출석 표시(연 사람 · 정모 리더): 출발 1시간 전 ~ 30시간 뒤. 온도는 바뀌지 않음 — 연 사람의 옛 출석 확인 화면을 미리 채움.
create or replace function public.talk_meetup_checkin(p_meetup_id uuid, p_user uuid, p_here boolean) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare mt public.meetups%rowtype;
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into mt from public.meetups where id = p_meetup_id;
  if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
  if not (public.is_admin() or mt.host_id = auth.uid()
          or exists (select 1 from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup_id and l.user_id = auth.uid())) then
    perform runningbom_private.fail('NOT_HOST', '연 사람 · 정모 리더만');
  end if;
  if mt.status not in ('recruiting', 'confirmed') or mt.attendance_checked_at is not null then perform runningbom_private.fail('MEETUP_NOT_ACTIVE', '끝난 정모'); end if;
  if now() < mt.starts_at - interval '1 hour' then perform runningbom_private.fail('ATTENDANCE_TOO_EARLY', '출발 1시간 전부터'); end if;
  if now() > mt.starts_at + interval '30 hours' then perform runningbom_private.fail('ATTENDANCE_TOO_LATE', '출석 확인 기간 끝'); end if;
  if not exists (select 1 from public.meetup_members x where x.meetup_id = p_meetup_id and x.user_id = p_user and x.status = 'going') then
    perform runningbom_private.fail('NOT_MEETUP_MEMBER', '정모 참가자만');
  end if;
  if coalesce(p_here, false) then
    insert into runningbom_private.talk_meetup_checkins(meetup_id, user_id, checked_by) values (p_meetup_id, p_user, auth.uid())
    on conflict (meetup_id, user_id) do nothing;
  else
    delete from runningbom_private.talk_meetup_checkins where meetup_id = p_meetup_id and user_id = p_user;
  end if;
  return array(select c.user_id from runningbom_private.talk_meetup_checkins c where c.meetup_id = p_meetup_id order by c.created_at);
end $$;

-- 7-4. 정모 공지(연 사람 · 정모 리더 · 200자 · 빈 값 = 지움). 연락처는 가림(정모 · 톡과 같은 규칙).
create or replace function public.talk_set_meetup_notice(p_meetup_id uuid, p_body text) returns text
language plpgsql security definer set search_path = '' as $$
declare mt public.meetups%rowtype; v_text text := trim(coalesce(p_body, ''));
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into mt from public.meetups where id = p_meetup_id;
  if not found then perform runningbom_private.fail('MEETUP_NOT_FOUND'); end if;
  if not (public.is_admin() or mt.host_id = auth.uid()
          or exists (select 1 from runningbom_private.talk_meetup_leaders l where l.meetup_id = p_meetup_id and l.user_id = auth.uid())) then
    perform runningbom_private.fail('NOT_HOST', '연 사람 · 정모 리더만');
  end if;
  if char_length(v_text) > 200 then raise exception 'invalid text' using errcode = '22023'; end if;
  if v_text = '' then
    delete from runningbom_private.talk_meetup_notices where meetup_id = p_meetup_id;
    perform runningbom_private.talk_log(mt.room_id, auth.uid(), null, 'meetup_notice', 'clear', null, null, p_meetup_id);
    return null;
  end if;
  select o_text into v_text from runningbom_private.mask_contacts(v_text);
  insert into runningbom_private.talk_meetup_notices(meetup_id, body, set_by) values (p_meetup_id, v_text, auth.uid())
  on conflict (meetup_id) do update set body = excluded.body, set_by = excluded.set_by, updated_at = now();
  perform runningbom_private.talk_log(mt.room_id, auth.uid(), null, 'meetup_notice', null, left(v_text, 200), null, p_meetup_id);
  return v_text;
end $$;

-- 7-5. "다시 봐 주세요": 당한 사람(내보내짐 · 막힘 · 가려진 글의 쓴 사람 · 말 막힘)만, 행동 하나에 한 번. 운영 신고함(우선 4)으로 바로.
create or replace function public.talk_ask_review(p_action_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_source text; v_room text; v_id uuid; v_text text := trim(coalesce(p_body, ''));
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select 'room', a.room_id into v_source, v_room from public.chat_room_actions a
  where a.id = p_action_id and a.target_id = v_uid and a.actor_id is not null and a.actor_id <> v_uid and a.action in ('kick', 'mute');
  if v_source is null then
    select 'talk', t.room_id into v_source, v_room from runningbom_private.talk_mod_actions t
    where t.id = p_action_id and t.target_id = v_uid and t.actor_id is not null and t.actor_id <> v_uid and t.action in ('ban', 'hide');
  end if;
  if v_source is null then perform runningbom_private.fail('REVIEW_NOT_ALLOWED', '요청 불가'); end if;
  if char_length(v_text) not between 2 and 500 then raise exception 'invalid text' using errcode = '22023'; end if;
  begin
    insert into runningbom_private.talk_review_requests(source, action_id, room_id, requester_id, body)
    values (v_source, p_action_id, v_room, v_uid, v_text) returning id into v_id;
  exception when unique_violation then perform runningbom_private.fail('REVIEW_ALREADY_OPEN', '이미 요청함');
  end;
  perform runningbom_private.queue_review('TALK_REVIEW', v_id, '다시 봐 주세요', 4);
  return v_id;
end $$;

-- 7-6. 방장 물음에 답하기(물어본 멤버). 받으면 그때도 방장이 inactive_days 동안 안 들어왔을 때만 넘어감.
create or replace function public.talk_answer_leader_offer(p_room_id text, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); o runningbom_private.talk_leader_offers%rowtype; v_old uuid; v_old_at timestamptz; v_days integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  perform 1 from public.chat_rooms where id = p_room_id for update;
  select * into o from runningbom_private.talk_leader_offers where room_id = p_room_id and user_id = v_uid and status = 'open' and expires_at > now();
  if not found then perform runningbom_private.fail('LEADER_OFFER_NONE', '물어본 적 없음'); end if;
  if not coalesce(p_accept, false) then
    update runningbom_private.talk_leader_offers set status = 'declined', answered_at = now() where room_id = p_room_id and user_id = v_uid;
    perform runningbom_private.talk_log(p_room_id, v_uid, v_uid, 'leader_offer_decline');
    return jsonb_build_object('state', 'declined');
  end if;
  v_days := coalesce((select case when f.payload ->> 'inactive_days' ~ '^[0-9]{1,3}$' then greatest(7, (f.payload ->> 'inactive_days')::integer) end
                      from public.feature_flags f where f.key = 'talk.leader_succession'), 30);
  select m.user_id, m.last_active_at into v_old, v_old_at from public.chat_members m where m.room_id = p_room_id and m.role = 'leader';
  if runningbom_private.room_role(p_room_id, v_uid) is null or not runningbom_private.meet_age_ok_for(v_uid) or runningbom_private.is_sanctioned(v_uid)
     or (v_old is not null and v_old_at >= now() - make_interval(days => v_days)) then
    update runningbom_private.talk_leader_offers set status = 'void', answered_at = now() where room_id = p_room_id and user_id = v_uid;
    perform runningbom_private.fail('LEADER_OFFER_NONE', '방장이 돌아옴 · 받을 수 없음');
  end if;
  update public.chat_members set role = 'member' where room_id = p_room_id and role = 'leader';
  update public.chat_members set role = 'leader' where room_id = p_room_id and user_id = v_uid;
  update public.chat_rooms set owner_id = v_uid where id = p_room_id;
  update runningbom_private.talk_leader_offers set status = 'accepted', answered_at = now() where room_id = p_room_id and user_id = v_uid;
  update runningbom_private.talk_leader_offers set status = 'void', answered_at = now() where room_id = p_room_id and status = 'open';
  perform runningbom_private.log_room_action(p_room_id, null, v_uid, 'auto_transfer', 'leader_offer_accepted');
  perform runningbom_private.talk_log(p_room_id, v_uid, v_uid, 'leader_offer_accept', null, null);
  if v_old is not null then perform runningbom_private.notify(v_old, 'room_leader_changed', p_room_id, jsonb_build_object('auto', true, 'lost', true)); end if;
  return jsonb_build_object('state', 'leader');
end $$;

-- 8. 서버 정리(스위치 talk.leader_succession · cron 없음 — 켤 때 APPLY 의 한 줄로 등록) ------------------------------
-- 방장이 inactive_days(30) 동안 안 들어온 크루방: 가장 오래된 부방장에게 넘김 → 없으면 가장 오래된 멤버(19세 · 제재 없음 ·
-- 이번에 아직 안 물어본 사람)에게 offer_days(7) 동안 물음. 물음은 한 방에 하나씩.
create or replace function runningbom_private.talk_leader_sweep(p_now timestamptz default now()) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.feature_flags%rowtype; v_days integer; v_offer integer; x record; v_next uuid; v_moved integer := 0; v_asked integer := 0; v_expired integer;
begin
  select * into f from public.feature_flags where key = 'talk.leader_succession';
  if not coalesce(f.enabled, false) then return jsonb_build_object('skipped', 'flag_off'); end if;
  v_days := case when f.payload ->> 'inactive_days' ~ '^[0-9]{1,3}$' then greatest(7, (f.payload ->> 'inactive_days')::integer) else 30 end;
  v_offer := case when f.payload ->> 'offer_days' ~ '^[0-9]{1,2}$' then greatest(1, (f.payload ->> 'offer_days')::integer) else 7 end;
  update runningbom_private.talk_leader_offers set status = 'expired', answered_at = p_now where status = 'open' and expires_at <= p_now;
  get diagnostics v_expired = row_count;
  for x in select r.id, r.title, m.user_id as leader_id, m.last_active_at from public.chat_rooms r
           join public.chat_members m on m.room_id = r.id and m.role = 'leader'
           where r.kind = 'crew' and coalesce(r.room_type, 'crew') = 'crew' and r.status <> 'closed'
             and m.last_active_at < p_now - make_interval(days => v_days)
           order by r.id limit 500 for update of r skip locked loop
    select m.user_id into v_next from public.chat_members m
    where m.room_id = x.id and m.role = 'co_leader' and not runningbom_private.is_sanctioned(m.user_id)
    order by m.joined_at, m.user_id limit 1;
    if v_next is not null then
      update public.chat_members set role = 'member' where room_id = x.id and user_id = x.leader_id;
      update public.chat_members set role = 'leader' where room_id = x.id and user_id = v_next;
      update public.chat_rooms set owner_id = v_next where id = x.id;
      perform runningbom_private.log_room_action(x.id, null, v_next, 'auto_transfer', 'leader_inactive_oldest_co');
      perform runningbom_private.talk_log(x.id, null, v_next, 'leader_auto', 'oldest_co_leader');
      perform runningbom_private.notify(v_next, 'room_leader_changed', x.id, jsonb_build_object('auto', true, 'title', x.title));
      v_moved := v_moved + 1;
      continue;
    end if;
    if exists (select 1 from runningbom_private.talk_leader_offers o where o.room_id = x.id and o.status = 'open') then continue; end if;
    select m.user_id into v_next from public.chat_members m
    where m.room_id = x.id and m.role = 'member' and not runningbom_private.is_sanctioned(m.user_id) and runningbom_private.meet_age_ok_for(m.user_id)
      and not exists (select 1 from runningbom_private.talk_leader_offers o where o.room_id = x.id and o.user_id = m.user_id and o.offered_at > x.last_active_at)
    order by m.joined_at, m.user_id limit 1;
    if v_next is null then continue; end if;
    insert into runningbom_private.talk_leader_offers(room_id, user_id, status, offered_at, expires_at)
    values (x.id, v_next, 'open', p_now, p_now + make_interval(days => v_offer))
    on conflict (room_id, user_id) do update set status = 'open', offered_at = excluded.offered_at, expires_at = excluded.expires_at, answered_at = null;
    perform runningbom_private.talk_log(x.id, null, v_next, 'leader_offer', 'leader_inactive');
    perform runningbom_private.notify(v_next, 'room_leader_changed', x.id,
      jsonb_build_object('offer', true, 'title', x.title, 'expires_at', p_now + make_interval(days => v_offer)));
    v_asked := v_asked + 1;
  end loop;
  return jsonb_build_object('moved', v_moved, 'asked', v_asked, 'expired', v_expired);
end $$;

-- 9. 운영 — "다시 봐 주세요" 보기 · 결정(받으면: 내보내기 · 막기 → 다시 들어올 수 있게 · 가리기 → 되살림 · 말 막기 → 풂) ------------
create or replace function public.admin_talk_reviews(p_status text default 'OPEN', p_limit integer default 50)
returns table (id uuid, source text, action text, room_id text, room_title text, requester_id uuid, requester_nickname text,
               actor_nickname text, reason text, body text, original text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform runningbom_private.require_admin();
  return query
    select q.id, q.source, coalesce(a.action, t.action), q.room_id, r.title, q.requester_id, pr.nickname,
           coalesce(pa.nickname, pt.nickname), coalesce(a.reason, t.reason), q.body,
           (select o.body from runningbom_private.talk_hidden_originals o where o.message_id = t.message_id),
           q.status, q.created_at
    from runningbom_private.talk_review_requests q
    left join public.chat_room_actions a on q.source = 'room' and a.id = q.action_id
    left join runningbom_private.talk_mod_actions t on q.source = 'talk' and t.id = q.action_id
    left join public.chat_rooms r on r.id = q.room_id
    left join public.profiles pr on pr.user_id = q.requester_id
    left join public.profiles pa on pa.user_id = a.actor_id
    left join public.profiles pt on pt.user_id = t.actor_id
    where p_status is null or q.status = p_status
    order by q.created_at limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

create or replace function public.admin_decide_talk_review(p_id uuid, p_accept boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q runningbom_private.talk_review_requests%rowtype; v_action text; v_msg uuid; o runningbom_private.talk_hidden_originals%rowtype;
begin
  perform runningbom_private.require_admin();
  select * into q from runningbom_private.talk_review_requests where id = p_id for update;
  if not found or q.status <> 'OPEN' then perform runningbom_private.fail('REVIEW_NOT_ALLOWED', '없는 요청 · 이미 처리됨'); end if;
  if q.source = 'room' then select a.action into v_action from public.chat_room_actions a where a.id = q.action_id;
  else select t.action, t.message_id into v_action, v_msg from runningbom_private.talk_mod_actions t where t.id = q.action_id; end if;
  update runningbom_private.talk_review_requests set status = case when p_accept then 'ACCEPTED' else 'DISMISSED' end,
    decided_by = auth.uid(), decided_at = now(), note = left(p_note, 200) where id = p_id;
  if p_accept then
    if v_action in ('kick', 'ban') then
      update public.chat_room_bans set lifted_at = now(), lifted_by = auth.uid() where room_id = q.room_id and user_id = q.requester_id and lifted_at is null;
    elsif v_action = 'mute' then
      update public.chat_members set muted_until = null where room_id = q.room_id and user_id = q.requester_id;
    elsif v_action = 'hide' and v_msg is not null then
      select * into o from runningbom_private.talk_hidden_originals where message_id = v_msg;
      if found then
        update public.chat_messages set hidden_at = null, hidden_by = null, body = o.body, sticker_id = o.sticker_id where id = v_msg;
        delete from runningbom_private.talk_hidden_originals where message_id = v_msg;
      end if;
    end if;
    if q.room_id is not null then
      perform runningbom_private.talk_log(q.room_id, auth.uid(), q.requester_id, 'review_accept', v_action, left(p_note, 200), v_msg);
    end if;
  end if;
  insert into runningbom_private.report_decisions(target_type, target_id, decision, note, decided_by)
  values ('TALK_REVIEW', p_id, case when p_accept then 'ACTIONED' else 'DISMISSED' end, left(p_note, 200), auth.uid())
  on conflict (target_type, target_id) do update set decision = excluded.decision, note = excluded.note, decided_by = excluded.decided_by, decided_at = now();
  perform runningbom_private.notify(q.requester_id, 'appeal_result', p_id::text, jsonb_build_object('kind', 'talk_review', 'accepted', p_accept, 'action', v_action));
  insert into public.audit_logs(actor_id, action, target_type, target_id, payload)
  values (auth.uid(), 'TALK_REVIEW_DECIDE', 'TALK_REVIEW', p_id::text, jsonb_build_object('accepted', p_accept, 'action', v_action));
  return jsonb_build_object('id', p_id, 'accepted', p_accept, 'action', v_action);
end $$;

-- 10. 권한 ---------------------------------------------------------------------------------------------------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, n.nspname as ns, p.proname as name
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'talk\_%' or p.proname in ('admin_talk_reviews', 'admin_decide_talk_review')))
              or (n.nspname = 'runningbom_private' and p.proname in ('talk_limit', 'talk_co_leader_limit', 'talk_log', 'talk_is_crew',
                    'talk_check_target', 'talk_can_manage_meetup', 'talk_join_guard', 'talk_slow_guard', 'talk_create_guard',
                    'talk_leader_sweep', 'pick_successor'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.ns = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
