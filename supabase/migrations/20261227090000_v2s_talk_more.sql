-- v2s 톡과 정모 더하기 일곱 가지 — 표와 함수를 더하기만, 스위치는 모두 꺼진 채
--
-- 무엇: 톡의 답장 · 사진 · 투표 · 위치, 정모 고치기, 친구, 정모 자리 알림.
-- 방식: 답장 · 사진 · 투표 · 위치도 chat_messages 한 줄로 보냄(가림 · 제재 · 말 막힘 · 느린 방 · 횟수 · 안 읽은 수 · 새 말 알림을 그대로 탐).
--   덧붙는 자료는 옆 표에 두고, 옛 화면에는 본문 글(「사진」 「투표: …」 「위치: …」)이 보임.
--   옆 표는 API 로 직접 못 읽고 못 씀. 읽기는 message_extras(볼 수 있는 말의 것만), 쓰기는 아래 함수로만.
-- 스위치(기본 꺼짐): talk.reply · talk.photo · talk.poll · talk.place · meet.edit · meet.seat_alert · friend.on
-- 사진: 비공개 통 runningbom-talk, webp(못 만드는 기기는 jpg) 200KB · 긴 변 1280 까지, 하루 5장, 90일 뒤 파일을 지움. 방 멤버만 봄.
--   신고: 한 명이면 신고함 맨 위로, 다른 두 명이면 사진을 먼저 가리고 신고함으로(글 신고 3명 규칙은 그대로).
--   지우기: 말이 지워지거나(보관 기간 · 탈퇴) 방 사람이 가리면 파일 이름을 지울 목록에 넣음. 파일은 서버 일꾼이 Storage API 로 지움(표에서 바로 지우지 않음).
-- 위치: 지도에서 고른 장소 한 점만(소수 넷째 자리). 「지금 내 위치」를 남에게 보내는 일은 없음 — 위치기반서비스 신고 뒤에 따로.
-- 안 바꾸는 것: 있던 표의 줄 · 함수 · 정책. 넓히는 것 하나: meet_notifications.kind 에 두 가지(meetup_changed · seat_open).
-- 되돌리기: supabase/rollback/20261227090000_v2s_talk_more_down.sql
begin;

-- 0. 스위치 -------------------------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('talk.reply', false, '{}'), ('talk.photo', false, '{"note":"켜기 전: 통 runningbom-talk 와 지우기 일꾼"}'), ('talk.poll', false, '{}'),
  ('talk.place', false, '{"note":"지도에서 고른 장소만"}'), ('meet.edit', false, '{}'), ('meet.seat_alert', false, '{}'), ('friend.on', false, '{}')
on conflict (key) do nothing;

alter table public.meet_notifications drop constraint if exists meet_notifications_kind_check;
alter table public.meet_notifications add constraint meet_notifications_kind_check check (kind in (
  'meetup_confirmed', 'meetup_cancelled', 'room_opened', 'room_paused', 'room_closed',
  'room_close_notice', 'room_kicked', 'room_muted', 'room_leader_changed', 'sanction', 'meetup_join_ban',
  'appeal_result', 'place_request_result',
  'meetup_reminder', 'room_member_joined', 'room_recruit_expiring', 'meetup_at_risk',
  'board_comment', 'board_reply',
  'meetup_changed', 'seat_open'))
  not valid;
alter table public.meet_notifications validate constraint meet_notifications_kind_check;

-- 1. 옆 표 --------------------------------------------------------------------------------------------------
create table if not exists runningbom_private.talk_replies (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  reply_to uuid references public.chat_messages(id) on delete set null
);
create index if not exists talk_replies_to_idx on runningbom_private.talk_replies(reply_to);

create table if not exists runningbom_private.talk_photos (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null references public.chat_rooms(id) on delete cascade,
  object_path text not null unique check (object_path ~ '^[0-9a-f-]{36}/[a-z-]{2,30}/[0-9a-f-]{36}\.(webp|jpg)$'),
  width integer not null check (width between 1 and 1280),
  height integer not null check (height between 1 and 1280),
  byte_size integer not null check (byte_size between 1 and 204800),
  held_at timestamptz,                                   -- 신고로 먼저 가림. 운영자가 풀거나 말을 지움
  gone_at timestamptz,                                   -- 두는 기간(90일)이 지나 파일을 지움. 말 자리만 남음
  created_at timestamptz not null default now(),
  check (split_part(object_path, '/', 1) = author_id::text and split_part(object_path, '/', 2) = room_id)
);
create index if not exists talk_photos_author_idx on runningbom_private.talk_photos(author_id, created_at desc);

-- 지울 파일 목록(사람 정보 없이 파일 이름만). 서버 일꾼이 지우고 나면 줄도 지움.
create table if not exists runningbom_private.talk_photo_trash (
  object_path text primary key,
  created_at timestamptz not null default now(),
  tries smallint not null default 0
);

create table if not exists runningbom_private.talk_polls (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 60),
  options text[] not null check (cardinality(options) between 2 and 6),
  multi boolean not null default false,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists runningbom_private.talk_poll_votes (
  message_id uuid not null references runningbom_private.talk_polls(message_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  choice smallint not null check (choice between 1 and 6),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, choice)
);
create index if not exists talk_poll_votes_user_idx on runningbom_private.talk_poll_votes(user_id);

create table if not exists runningbom_private.talk_places (
  message_id uuid primary key references public.chat_messages(id) on delete cascade,
  lat double precision not null check (lat between 33 and 39),
  lon double precision not null check (lon between 124 and 132),
  label text not null check (char_length(label) between 2 and 40)
);

create table if not exists runningbom_private.meetup_edits (
  id bigint generated always as identity primary key,
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  editor_id uuid references auth.users(id) on delete set null,
  before jsonb not null check (octet_length(before::text) <= 4000),
  created_at timestamptz not null default now()
);
create index if not exists meetup_edits_meetup_idx on runningbom_private.meetup_edits(meetup_id, created_at desc);

create table if not exists runningbom_private.meetup_seat_alerts (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index if not exists meetup_seat_alerts_user_idx on runningbom_private.meetup_seat_alerts(user_id);

-- 친구: 내가 고른 사람의 목록(한쪽 방향). 나만 보고, 상대에게 알리지 않음. 쓰임은 피드의 「친구」 갈래 하나.
create table if not exists runningbom_private.friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friends_friend_idx on runningbom_private.friends(friend_id);

do $$ declare t text; begin
  foreach t in array array['talk_replies', 'talk_photos', 'talk_photo_trash', 'talk_polls', 'talk_poll_votes', 'talk_places', 'meetup_edits', 'meetup_seat_alerts', 'friends'] loop
    execute format('alter table runningbom_private.%I enable row level security', t);
    execute format('revoke all on runningbom_private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- 2. 도우미 --------------------------------------------------------------------------------------------------
create or replace function runningbom_private.need_flag(p_key text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not runningbom_private.flag_on(p_key) then perform runningbom_private.fail('FEATURE_OFF', '아직 쓸 수 없음'); end if;
end $$;

-- 한 줄 글 다듬기: 빈칸 줄이고, 길이와 연락처 검사.
create or replace function runningbom_private.clean_line(p_text text, p_min integer, p_max integer, p_code text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := regexp_replace(trim(coalesce(p_text, '')), '\s+', ' ', 'g'); mk record;
begin
  if char_length(v) not between p_min and p_max then perform runningbom_private.fail(p_code, p_min::text || '~' || p_max::text || '자'); end if;
  select * into mk from runningbom_private.mask_contacts(v);
  if cardinality(mk.o_kinds) > 0 or mk.o_money then perform runningbom_private.fail(p_code || '_PRIVATE', '연락처와 돈 이야기는 빼고'); end if;
  return v;
end $$;

-- 지금 이 사람이 볼 수 있는 말인지(chat_messages 의 두 정책과 같은 조건 + 가린 말 빼기).
create or replace function runningbom_private.talk_sees(p_message uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_messages m where m.id = p_message and m.status = 'ACTIVE' and m.hidden_at is null
                   and public.can_view_user(m.sender_id) and runningbom_private.can_read_room(m.room_id));
$$;

create or replace function runningbom_private.talk_put(p_room text, p_uid uuid, p_body text) returns public.chat_messages
language plpgsql security definer set search_path = '' as $$
declare v public.chat_messages%rowtype;
begin
  insert into public.chat_messages(room_id, sender_id, body) values (p_room, p_uid, p_body) returning * into v;
  return v;
end $$;

-- 3. 톡: 답장 · 투표 · 위치 · 사진 ---------------------------------------------------------------------------
create or replace function public.send_reply(p_room_id text, p_body text, p_reply_to uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.chat_messages%rowtype;
begin
  perform runningbom_private.need_flag('talk.reply');
  v_uid := runningbom_private.require_meet_ready();
  if p_reply_to is null or not runningbom_private.talk_sees(p_reply_to)
     or not exists (select 1 from public.chat_messages x where x.id = p_reply_to and x.room_id = p_room_id) then
    perform runningbom_private.fail('REPLY_GONE', '답할 말이 없음');
  end if;
  m := runningbom_private.talk_put(p_room_id, v_uid, p_body);
  insert into runningbom_private.talk_replies(message_id, reply_to) values (m.id, p_reply_to);
  return jsonb_build_object('id', m.id, 'body', m.body, 'masked', m.masked);
end $$;

create or replace function public.send_poll(p_room_id text, p_question text, p_options text[], p_multi boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.chat_messages%rowtype; v_q text; v_o text[] := '{}'; o text;
begin
  perform runningbom_private.need_flag('talk.poll');
  v_uid := runningbom_private.require_meet_ready();
  v_q := runningbom_private.clean_line(p_question, 1, 60, 'POLL_TEXT');
  if p_options is null or cardinality(p_options) not between 2 and 6 then perform runningbom_private.fail('POLL_OPTIONS', '고를 것 2~6개'); end if;
  foreach o in array p_options loop v_o := v_o || runningbom_private.clean_line(o, 1, 30, 'POLL_TEXT'); end loop;
  if (select count(distinct x) from unnest(v_o) x) <> cardinality(v_o) then perform runningbom_private.fail('POLL_OPTIONS', '같은 것이 두 번'); end if;
  perform pg_advisory_xact_lock(hashtextextended('talk-poll:' || v_uid::text, 27));
  if (select count(*) from runningbom_private.talk_polls p join public.chat_messages c on c.id = p.message_id
      where c.sender_id = v_uid and p.created_at > now() - interval '1 day') >= runningbom_private.talk_limit('poll_day', 10) then
    perform runningbom_private.fail('POLL_LIMIT', '하루 ' || runningbom_private.talk_limit('poll_day', 10)::text || '개까지');
  end if;
  m := runningbom_private.talk_put(p_room_id, v_uid, '투표: ' || v_q);
  insert into runningbom_private.talk_polls(message_id, question, options, multi) values (m.id, v_q, v_o, coalesce(p_multi, false));
  return jsonb_build_object('id', m.id, 'body', m.body);
end $$;

-- 고르기: 내가 고른 것을 통째로 바꿈(빈 목록 = 취소). 누가 무엇을 골랐는지는 아무에게도 안 보이고 수만 보임.
create or replace function public.vote_poll(p_message_id uuid, p_choices integer[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; p runningbom_private.talk_polls%rowtype; v_room text; v integer[];
begin
  perform runningbom_private.need_flag('talk.poll');
  v_uid := runningbom_private.require_meet_ready();
  select * into p from runningbom_private.talk_polls where message_id = p_message_id for update;
  if not found or not runningbom_private.talk_sees(p_message_id) then perform runningbom_private.fail('POLL_GONE', '투표가 없음'); end if;
  select room_id into v_room from public.chat_messages where id = p_message_id;
  if not runningbom_private.is_room_member(v_room) then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  if p.closed_at is not null then perform runningbom_private.fail('POLL_CLOSED', '끝난 투표'); end if;
  v := array(select distinct x from unnest(coalesce(p_choices, '{}')) x order by x);
  if exists (select 1 from unnest(v) x where x is null or x not between 1 and cardinality(p.options)) or (not p.multi and cardinality(v) > 1) then
    perform runningbom_private.fail('POLL_CHOICE', '다시 고르기');
  end if;
  delete from runningbom_private.talk_poll_votes where message_id = p_message_id and user_id = v_uid;
  insert into runningbom_private.talk_poll_votes(message_id, user_id, choice) select p_message_id, v_uid, x::smallint from unnest(v) x;
  return (select e.extra -> 'poll' from public.message_extras(array[p_message_id]) e);
end $$;

create or replace function public.close_poll(p_message_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.chat_messages%rowtype;
begin
  perform runningbom_private.need_flag('talk.poll');
  v_uid := runningbom_private.require_meet_ready();
  select * into m from public.chat_messages where id = p_message_id;
  if not found or not (m.sender_id = v_uid or runningbom_private.is_room_manager(m.room_id)) then perform runningbom_private.fail('NOT_ALLOWED', '올린 사람과 방장만'); end if;
  update runningbom_private.talk_polls set closed_at = now() where message_id = p_message_id and closed_at is null;
end $$;

create or replace function public.send_place(p_room_id text, p_place_lat double precision, p_place_lon double precision, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.chat_messages%rowtype; v_label text;
begin
  perform runningbom_private.need_flag('talk.place');
  v_uid := runningbom_private.require_meet_ready();
  if p_place_lat is null or p_place_lon is null or p_place_lat not between 33 and 39 or p_place_lon not between 124 and 132 then
    perform runningbom_private.fail('PIN_OUT_OF_AREA', '국내 지도 안에서만');
  end if;
  v_label := runningbom_private.clean_line(p_label, 2, 40, 'PIN_LABEL');
  m := runningbom_private.talk_put(p_room_id, v_uid, '위치: ' || v_label);
  insert into runningbom_private.talk_places(message_id, lat, lon, label)
  values (m.id, round(p_place_lat::numeric, 4)::double precision, round(p_place_lon::numeric, 4)::double precision, v_label);
  return jsonb_build_object('id', m.id, 'body', m.body);
end $$;

-- 사진: 먼저 통에 올리고(정책이 제 자리만 받음) → 이 함수가 파일의 크기와 꼴을 확인하고 말을 만듦.
create or replace function public.send_photo(p_room_id text, p_object_path text, p_width integer, p_height integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.chat_messages%rowtype; v_size bigint;
begin
  perform runningbom_private.need_flag('talk.photo');
  v_uid := runningbom_private.require_meet_ready();
  if p_object_path is null or split_part(p_object_path, '/', 1) <> v_uid::text or split_part(p_object_path, '/', 2) <> p_room_id then
    perform runningbom_private.fail('PHOTO_NOT_FOUND', '사진을 다시 고르기');
  end if;
  select (o.metadata ->> 'size')::bigint into v_size from storage.objects o
  where o.bucket_id = 'runningbom-talk' and o.name = p_object_path and o.metadata ->> 'mimetype' in ('image/webp', 'image/jpeg');
  if v_size is null then perform runningbom_private.fail('PHOTO_NOT_FOUND', '사진을 다시 고르기'); end if;
  if v_size > 204800 or coalesce(p_width, 0) not between 1 and 1280 or coalesce(p_height, 0) not between 1 and 1280 then
    perform runningbom_private.fail('PHOTO_TOO_BIG', '사진이 너무 큼');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('talk-photo:' || v_uid::text, 27));
  if (select count(*) from runningbom_private.talk_photos where author_id = v_uid and created_at > now() - interval '1 day') >= runningbom_private.talk_limit('photo_day', 5) then
    perform runningbom_private.fail('PHOTO_LIMIT', '하루 ' || runningbom_private.talk_limit('photo_day', 5)::text || '장까지');
  end if;
  m := runningbom_private.talk_put(p_room_id, v_uid, '사진');
  insert into runningbom_private.talk_photos(message_id, author_id, room_id, object_path, width, height, byte_size)
  values (m.id, v_uid, p_room_id, p_object_path, p_width, p_height, v_size::integer);
  return jsonb_build_object('id', m.id, 'body', m.body);
end $$;

-- 읽기: 볼 수 있는 말의 덧붙은 자료만. 스위치를 꺼도 이미 보낸 것은 보임(새로 못 보낼 뿐).
create or replace function public.message_extras(p_message_ids uuid[]) returns table (message_id uuid, extra jsonb)
language sql stable security definer set search_path = '' as $$
  select m.id, jsonb_strip_nulls(jsonb_build_object(
    'reply', case when r.message_id is not null then jsonb_build_object('id', q.id, 'user_id', q.sender_id,
       'body', case when q.id is not null then left(q.body, 80) else '지워진 말' end) end,
    'photo', case when f.message_id is not null then case when f.held_at is not null then jsonb_build_object('held', true)
       when f.gone_at is not null then jsonb_build_object('gone', true)
       else jsonb_build_object('path', f.object_path, 'w', f.width, 'h', f.height) end end,
    'poll', case when p.message_id is not null then jsonb_build_object('q', p.question, 'o', to_jsonb(p.options), 'multi', p.multi, 'closed', p.closed_at is not null,
       'n', (select jsonb_agg((select count(*) from runningbom_private.talk_poll_votes v where v.message_id = p.message_id and v.choice = i) order by i) from generate_series(1, cardinality(p.options)) i),
       'people', (select count(distinct v.user_id) from runningbom_private.talk_poll_votes v where v.message_id = p.message_id),
       'me', coalesce((select jsonb_agg(v.choice order by v.choice) from runningbom_private.talk_poll_votes v where v.message_id = p.message_id and v.user_id = auth.uid()), '[]'::jsonb)) end,
    'place', case when l.message_id is not null then jsonb_build_object('lat', l.lat, 'lon', l.lon, 'label', l.label) end))
  from (select distinct x from unnest(p_message_ids[1:100]) x) ids
  join public.chat_messages m on m.id = ids.x
  left join runningbom_private.talk_replies r on r.message_id = m.id
  left join public.chat_messages q on q.id = r.reply_to and runningbom_private.talk_sees(q.id)
  left join runningbom_private.talk_photos f on f.message_id = m.id
  left join runningbom_private.talk_polls p on p.message_id = m.id
  left join runningbom_private.talk_places l on l.message_id = m.id
  where auth.uid() is not null and runningbom_private.talk_sees(m.id)
    and (r.message_id is not null or f.message_id is not null or p.message_id is not null or l.message_id is not null);
$$;

-- 4. 사진 통과 신고 · 지우기 ---------------------------------------------------------------------------------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('runningbom-talk', 'runningbom-talk', false, 204800, array['image/webp', 'image/jpeg']) on conflict (id) do nothing;

create or replace function runningbom_private.chat_photo_upload_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select runningbom_private.flag_on('talk.photo') and p_name ~ '^[0-9a-f-]{36}/[a-z-]{2,30}/[0-9a-f-]{36}\.(webp|jpg)$'
     and split_part(p_name, '/', 1) = auth.uid()::text and runningbom_private.member_can_write()
     and not runningbom_private.is_sanctioned(auth.uid()) and runningbom_private.is_room_member(split_part(p_name, '/', 2));
$$;
create or replace function runningbom_private.chat_photo_read_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from runningbom_private.talk_photos f where f.object_path = p_name and f.held_at is null and f.gone_at is null and runningbom_private.talk_sees(f.message_id));
$$;
drop policy if exists runningbom_talk_upload on storage.objects;
create policy runningbom_talk_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'runningbom-talk' and runningbom_private.chat_photo_upload_ok(name));
drop policy if exists runningbom_talk_read on storage.objects;
create policy runningbom_talk_read on storage.objects for select to authenticated
  using (bucket_id = 'runningbom-talk' and runningbom_private.chat_photo_read_ok(name));

create or replace function runningbom_private.talk_photo_gone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into runningbom_private.talk_photo_trash(object_path) values (old.object_path) on conflict do nothing;
  return old;
end $$;
drop trigger if exists talk_photo_gone on runningbom_private.talk_photos;
create trigger talk_photo_gone after delete on runningbom_private.talk_photos for each row execute function runningbom_private.talk_photo_gone();

-- 신고: 앱의 신고 창구(chat_reports)를 그대로 씀.
create or replace function runningbom_private.talk_photo_reported() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not exists (select 1 from runningbom_private.talk_photos f where f.message_id = new.message_id) then return new; end if;
  select count(distinct reporter_id) into n from public.chat_reports where message_id = new.message_id;
  if n >= 2 then update runningbom_private.talk_photos set held_at = coalesce(held_at, now()) where message_id = new.message_id; end if;
  perform runningbom_private.queue_review('CHAT', new.message_id, case when n >= 2 then '사진 신고 2명 · 먼저 가림' else '사진 신고' end, case when n >= 2 then 90 else 50 end);
  return new;
end $$;
drop trigger if exists talk_photo_reported on public.chat_reports;
create trigger talk_photo_reported after insert on public.chat_reports for each row execute function runningbom_private.talk_photo_reported();

-- 운영자: 가린 사진을 다시 보이게(괜찮음) 하거나 지움(말도 REMOVED).
create or replace function public.admin_decide_talk_photo(p_message_id uuid, p_keep boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  v_uid := runningbom_private.require_admin();
  if p_keep is null or not exists (select 1 from runningbom_private.talk_photos where message_id = p_message_id) then perform runningbom_private.fail('PHOTO_NOT_FOUND'); end if;
  if p_keep then update runningbom_private.talk_photos set held_at = null where message_id = p_message_id;
  else
    update public.chat_messages set status = 'REMOVED' where id = p_message_id;
    delete from runningbom_private.talk_photos where message_id = p_message_id;
  end if;
  insert into public.audit_logs(actor_id, action, target_type, target_id) values (v_uid, case when p_keep then 'TALK_PHOTO_KEPT' else 'TALK_PHOTO_REMOVED' end, 'CHAT', p_message_id::text);
end $$;

-- 90일 지난 사진: 파일을 지울 목록에 넣고 말 자리만 남김. 신고로 가린 것은 운영자가 정할 때까지 둠.
create or replace function runningbom_private.talk_photo_expire() returns void
language sql security definer set search_path = '' as $$
  with old as (update runningbom_private.talk_photos set gone_at = now()
    where gone_at is null and held_at is null and created_at < now() - make_interval(days => runningbom_private.talk_limit('photo_keep_days', 90)) returning object_path)
  insert into runningbom_private.talk_photo_trash(object_path) select object_path from old on conflict do nothing;
$$;

-- 서버 일꾼(service_role)만: 지울 파일을 받아 Storage API 로 지운 뒤 끝났다고 알림. 보내지 않고 남은 파일(하루 지난 것)도 넣음.
create or replace function public.photo_trash_take(p_limit integer default 100) returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.talk_photo_expire();
  insert into runningbom_private.talk_photo_trash(object_path)
  select o.name from storage.objects o where o.bucket_id = 'runningbom-talk' and coalesce((to_jsonb(o) ->> 'created_at')::timestamptz, now()) < now() - interval '1 day'
    and not exists (select 1 from runningbom_private.talk_photos f where f.object_path = o.name) on conflict do nothing;
  return query update runningbom_private.talk_photo_trash t set tries = least(t.tries + 1, 30000)
    where t.object_path in (select x.object_path from runningbom_private.talk_photo_trash x order by x.tries, x.created_at limit least(greatest(coalesce(p_limit, 100), 1), 500) for update skip locked)
    returning t.object_path;
end $$;
create or replace function public.photo_trash_done(p_paths text[]) returns integer
language sql security definer set search_path = '' as $$
  with d as (delete from runningbom_private.talk_photo_trash where object_path = any(p_paths) returning 1) select count(*)::integer from d;
$$;

-- 5. 정모 고치기 ---------------------------------------------------------------------------------------------
-- p = { title?, description?, starts_at?, distance_m?, pace_groups?, capacity?, pin?: {lat, lon, label, hint?} }  — 보낸 칸만 바뀜.
-- 연 사람만, 출발 2시간 전까지, 정모 하나에 하루 10번. 시각이나 모이는 곳이 바뀌면 참석하는 사람에게 알림.
create or replace function public.edit_meetup(p_meetup_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype; o public.meetups%rowtype; k text; v_paces text[]; v_going integer; v_what text[] := '{}';
begin
  perform runningbom_private.need_flag('meet.edit');
  v_uid := runningbom_private.require_meet_ready();
  if p is null or jsonb_typeof(p) <> 'object' or p = '{}'::jsonb then perform runningbom_private.fail('INVALID_INPUT', '바꿀 것이 없음'); end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('title', 'description', 'starts_at', 'distance_m', 'pace_groups', 'capacity', 'pin') then perform runningbom_private.fail('INVALID_INPUT', '모르는 칸 ' || left(k, 30)); end if;
  end loop;
  select * into o from public.meetups where id = p_meetup_id for update;
  if not found or o.host_id <> v_uid then perform runningbom_private.fail('NOT_MEETUP_HOST', '연 사람만'); end if;
  if o.status not in ('recruiting', 'confirmed') or o.starts_at < now() + interval '2 hours' then perform runningbom_private.fail('MEETUP_EDIT_CLOSED', '출발 2시간 전까지'); end if;
  if (select count(*) from runningbom_private.meetup_edits e where e.meetup_id = o.id and e.created_at > now() - interval '1 day') >= 10 then
    perform runningbom_private.fail('MEETUP_EDIT_LIMIT', '하루 10번까지');
  end if;
  m := o;
  if p ? 'title' then m.title := runningbom_private.clean_line(p ->> 'title', 2, 40, 'MEETUP_TITLE'); end if;
  if p ? 'description' then
    m.description := trim(coalesce(p ->> 'description', ''));
    if char_length(m.description) > 500 then perform runningbom_private.fail('INVALID_INPUT', '설명 500자까지'); end if;
  end if;
  if p ? 'starts_at' then
    begin m.starts_at := (p ->> 'starts_at')::timestamptz; exception when others then m.starts_at := null; end;
    if m.starts_at is null then perform runningbom_private.fail('INVALID_INPUT', '날짜와 시각을 다시 확인'); end if;
    if m.starts_at <> o.starts_at then
      if m.starts_at < now() + interval '3 hours' then perform runningbom_private.fail('MEETUP_TOO_SOON', '3시간 뒤부터'); end if;
      if m.starts_at > now() + interval '14 days' then perform runningbom_private.fail('MEETUP_TOO_FAR', '2주 안 날짜만'); end if;
      v_what := v_what || 'time'::text;
    end if;
  end if;
  if p ? 'distance_m' then
    if jsonb_typeof(p -> 'distance_m') = 'null' then m.distance_m2 := null; m.distance_m := null;
    elsif jsonb_typeof(p -> 'distance_m') = 'number' and (p ->> 'distance_m') ~ '^[0-9]{1,6}$' and (p ->> 'distance_m')::integer between 500 and 100000 then
      m.distance_m2 := (p ->> 'distance_m')::integer; m.distance_m := case when m.distance_m2 between 1000 and 50000 then m.distance_m2 end;
    else perform runningbom_private.fail('MEETUP_DISTANCE', '거리 0.5~100km'); end if;
  end if;
  if p ? 'pace_groups' then
    if jsonb_typeof(p -> 'pace_groups') = 'null' then m.pace_groups := null; m.pace_label := null;
    else
      if jsonb_typeof(p -> 'pace_groups') <> 'array' then perform runningbom_private.fail('MEETUP_PACE', '페이스 2:30~12:59, 6조까지'); end if;
      v_paces := array(select e from jsonb_array_elements_text(p -> 'pace_groups') with ordinality t(e, i) order by i);
      if not runningbom_private.pace_groups_ok(v_paces) then perform runningbom_private.fail('MEETUP_PACE', '페이스 2:30~12:59, 6조까지'); end if;
      m.pace_groups := v_paces; m.pace_label := (select x from unnest(v_paces) x where x ~ '^[3-9]:[0-5][0-9]$' limit 1);
    end if;
  end if;
  if p ? 'capacity' then
    v_going := coalesce(o.going_count2, o.going_count);
    if jsonb_typeof(p -> 'capacity') <> 'number' or (p ->> 'capacity') !~ '^[0-9]{1,3}$' or (p ->> 'capacity')::integer not between 2 and 100 then
      perform runningbom_private.fail('MEETUP_CAPACITY', '최대 인원 2~100명');
    end if;
    if (p ->> 'capacity')::integer < greatest(v_going, coalesce(o.min_members2, o.min_members)) then perform runningbom_private.fail('MEETUP_CAPACITY', '참석하는 ' || v_going::text || '명보다 적게는 못 함'); end if;
    m.capacity2 := (p ->> 'capacity')::smallint; m.going_count2 := v_going; m.capacity := least(greatest(m.capacity2, 4), 30);
  end if;
  if p ? 'pin' then
    if jsonb_typeof(p -> 'pin') <> 'object' or jsonb_typeof(p -> 'pin' -> 'lat') is distinct from 'number' or jsonb_typeof(p -> 'pin' -> 'lon') is distinct from 'number' then
      perform runningbom_private.fail('INVALID_INPUT', '지도에서 장소를 다시 찍기');
    end if;
    m.pin_lat := round((p -> 'pin' ->> 'lat')::numeric, 4); m.pin_lon := round((p -> 'pin' ->> 'lon')::numeric, 4);
    if m.pin_lat not between 33 and 39 or m.pin_lon not between 124 and 132 then perform runningbom_private.fail('PIN_OUT_OF_AREA', '국내 지도 안에서만'); end if;
    m.pin_label := runningbom_private.clean_line(p -> 'pin' ->> 'label', 2, 40, 'PIN_LABEL');
    m.pin_hint := case when coalesce(trim(p -> 'pin' ->> 'hint'), '') = '' then null else runningbom_private.clean_line(p -> 'pin' ->> 'hint', 1, 40, 'PIN_HINT') end;
    select g.code into m.region_code from public.regions g order by (g.lat - m.pin_lat) ^ 2 + ((g.lon - m.pin_lon) * cos(radians(m.pin_lat))) ^ 2 limit 1;
    if (m.pin_lat, m.pin_lon, m.pin_label) is distinct from (o.pin_lat, o.pin_lon, o.pin_label) then v_what := v_what || 'place'::text; end if;
  end if;
  insert into runningbom_private.meetup_edits(meetup_id, editor_id, before) values (o.id, v_uid,
    jsonb_strip_nulls(jsonb_build_object('title', o.title, 'starts_at', o.starts_at, 'distance_m', coalesce(o.distance_m2, o.distance_m), 'pace_groups', o.pace_groups,
      'capacity', coalesce(o.capacity2, o.capacity), 'pin_label', o.pin_label)));
  update public.meetups set title = m.title, description = m.description, starts_at = m.starts_at, distance_m = m.distance_m, distance_m2 = m.distance_m2,
    pace_label = m.pace_label, pace_groups = m.pace_groups, capacity = m.capacity, capacity2 = m.capacity2, going_count2 = m.going_count2,
    pin_lat = m.pin_lat, pin_lon = m.pin_lon, pin_label = m.pin_label, pin_hint = m.pin_hint, region_code = m.region_code
  where id = o.id returning * into m;
  if m.title <> o.title then update public.chat_rooms set title = m.title where meetup_id = o.id and room_type = 'meetup'; end if;
  if cardinality(v_what) > 0 then
    perform runningbom_private.notify(x.user_id, 'meetup_changed', o.id::text, jsonb_build_object('title', m.title, 'what', to_jsonb(v_what), 'starts_at', m.starts_at))
    from public.meetup_members x where x.meetup_id = o.id and x.status = 'going' and x.user_id <> v_uid;
  end if;
  return jsonb_build_object('meetup_id', o.id, 'told', to_jsonb(v_what), 'masked', m.masked);
end $$;

-- 6. 자리 알림 ------------------------------------------------------------------------------------------------
create or replace function public.set_seat_alert(p_meetup_id uuid, p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype;
begin
  if p_on is not true then
    delete from runningbom_private.meetup_seat_alerts where meetup_id = p_meetup_id and user_id = auth.uid();
    return false;
  end if;
  perform runningbom_private.need_flag('meet.seat_alert');
  v_uid := runningbom_private.require_meet_ready();
  select * into m from public.meetups where id = p_meetup_id for share;
  if not found or m.status not in ('recruiting', 'confirmed') or m.starts_at <= now()
     or exists (select 1 from public.blocks b where (b.blocker_id = v_uid and b.blocked_id = m.host_id) or (b.blocker_id = m.host_id and b.blocked_id = v_uid)) then
    perform runningbom_private.fail('MEETUP_NOT_OPEN', '참석 마감');
  end if;
  if exists (select 1 from public.meetup_members where meetup_id = m.id and user_id = v_uid and status = 'going') then perform runningbom_private.fail('ALREADY_GOING', '이미 참석 중'); end if;
  if coalesce(m.going_count2, m.going_count) < coalesce(m.capacity2, m.capacity) then perform runningbom_private.fail('SEAT_LEFT', '자리가 있음'); end if;
  if (select count(*) from runningbom_private.meetup_seat_alerts where user_id = v_uid) >= 20 then perform runningbom_private.fail('SEAT_ALERT_LIMIT', '20개까지'); end if;
  insert into runningbom_private.meetup_seat_alerts(meetup_id, user_id) values (m.id, v_uid) on conflict do nothing;
  return true;
end $$;
create or replace function public.my_seat_alerts() returns setof uuid
language sql stable security definer set search_path = '' as $$ select meetup_id from runningbom_private.meetup_seat_alerts where user_id = auth.uid(); $$;

-- 자리가 나면 기다리던 모두에게 한 번 알리고 목록을 비움(먼저 누르는 사람이 참석). 취소되거나 끝난 정모도 비움.
create or replace function runningbom_private.seat_alert_fire() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status not in ('recruiting', 'confirmed') then
    delete from runningbom_private.meetup_seat_alerts where meetup_id = new.id;
  elsif coalesce(new.going_count2, new.going_count) < coalesce(new.capacity2, new.capacity) and coalesce(old.going_count2, old.going_count) >= coalesce(old.capacity2, old.capacity) then
    with d as (delete from runningbom_private.meetup_seat_alerts where meetup_id = new.id returning user_id)
    insert into public.meet_notifications(user_id, kind, ref_id, payload)
    select d.user_id, 'seat_open', new.id::text, jsonb_build_object('title', new.title, 'starts_at', new.starts_at) from d where new.starts_at > now();
  end if;
  return new;
end $$;
drop trigger if exists zz_seat_alert_fire on public.meetups;
create trigger zz_seat_alert_fire after update of going_count, going_count2, capacity, capacity2, status on public.meetups
  for each row execute function runningbom_private.seat_alert_fire();

-- 7. 친구 -----------------------------------------------------------------------------------------------------
create or replace function public.set_friend(p_user uuid, p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if p_on is not true then   -- 빼기는 스위치와 상관없이 늘 됨
    delete from runningbom_private.friends where user_id = auth.uid() and friend_id = p_user;
    return false;
  end if;
  perform runningbom_private.need_flag('friend.on');
  v_uid := runningbom_private.require_meet_ready();
  if p_user is null or p_user = v_uid or not exists (select 1 from public.profiles where user_id = p_user) or not public.can_view_user(p_user) then
    perform runningbom_private.fail('FRIEND_NOT_FOUND', '친구로 넣을 수 없음');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('friend:' || v_uid::text, 27));
  if (select count(*) from runningbom_private.friends where user_id = v_uid) >= 300 then perform runningbom_private.fail('FRIEND_LIMIT', '300명까지'); end if;
  insert into runningbom_private.friends(user_id, friend_id) values (v_uid, p_user) on conflict do nothing;
  return true;
end $$;

create or replace function public.my_friends() returns table (user_id uuid, nickname text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.nickname from runningbom_private.friends f join public.profiles p on p.user_id = f.friend_id
  where f.user_id = auth.uid() and public.can_view_user(f.friend_id) order by p.nickname limit 300;
$$;

create or replace function runningbom_private.friend_cut_on_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from runningbom_private.friends where (user_id = new.blocker_id and friend_id = new.blocked_id) or (user_id = new.blocked_id and friend_id = new.blocker_id);
  return new;
end $$;
drop trigger if exists friend_cut_on_block on public.blocks;
create trigger friend_cut_on_block after insert on public.blocks for each row execute function runningbom_private.friend_cut_on_block();

-- 8. 권한 -----------------------------------------------------------------------------------------------------
do $$ declare f text; begin
  foreach f in array array['need_flag(text)', 'clean_line(text, integer, integer, text)', 'talk_sees(uuid)', 'talk_put(text, uuid, text)', 'talk_photo_gone()', 'talk_photo_expire()', 'talk_photo_reported()',
    'seat_alert_fire()', 'friend_cut_on_block()', 'chat_photo_upload_ok(text)', 'chat_photo_read_ok(text)'] loop
    execute 'revoke all on function runningbom_private.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['send_reply(text, text, uuid)', 'send_poll(text, text, text[], boolean)', 'vote_poll(uuid, integer[])', 'close_poll(uuid)',
    'send_place(text, double precision, double precision, text)', 'send_photo(text, text, integer, integer)', 'message_extras(uuid[])', 'admin_decide_talk_photo(uuid, boolean)',
    'edit_meetup(uuid, jsonb)', 'set_seat_alert(uuid, boolean)', 'my_seat_alerts()', 'set_friend(uuid, boolean)', 'my_friends()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['photo_trash_take(integer)', 'photo_trash_done(text[])'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
end $$;
-- 통의 정책이 부르는 두 함수만(내 것인지, 볼 수 있는지 답만 돌려줌)
grant execute on function runningbom_private.chat_photo_upload_ok(text), runningbom_private.chat_photo_read_ok(text) to authenticated;

commit;
