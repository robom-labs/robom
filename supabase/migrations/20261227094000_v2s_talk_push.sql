-- 새 톡과 정모 소식을 폰으로 알리기(안드로이드 앱). 더하기만. 넣어도 꺼져 있음(스위치 notify.app_push_enqueue, 일꾼 주소 빈 값, 예약 없음).
-- 알림 글에는 톡의 내용을 넣지 않음: 방 이름과 「새 톡이 있어요」, 정모 이름과 무엇이 바뀌었는지만.
--   * 방마다 끄기(chat_members.notify_mode)를 따름. 막은 사이, 보낸 본인, 지금 그 방을 보고 있는 사람에게는 안 보냄.
--   * 읽기 전까지 방마다 한 시간에 한 번. 보내기 전에 읽었거나 말이 지워졌으면 안 보냄. 밤 10시부터 아침 7시 사이의 것은 7시에.
-- 켜는 차례: 1) Edge Function push-send 를 verify_jwt=false 로 올리고 비밀 칸 FCM_SERVICE_ACCOUNT 를 넣음
--   2) update runningbom_private.push_worker set url = '<함수 주소>';
--   3) select cron.schedule('runningbom-push', '* * * * *', 'select runningbom_private.push_tick()');
--   4) 운영 화면에서 notify.app_push_enqueue 를 켬
-- 되돌리기: supabase/rollback/20261227094000_v2s_talk_push_down.sql
begin;

alter table runningbom_private.notify_prefs add column if not exists talk boolean not null default true, add column if not exists meetup_news boolean not null default true;
alter table runningbom_private.push_outbox drop constraint if exists push_outbox_topic_check;
alter table runningbom_private.push_outbox add constraint push_outbox_topic_check check (topic in ('good_time', 'race_open', 'meetup_eve', 'dong_meetup', 'premium_open', 'talk', 'meetup_news'));
alter table runningbom_private.push_outbox add column if not exists ref_id text check (ref_id is null or char_length(ref_id) <= 80);
create index if not exists push_outbox_device_ref_idx on runningbom_private.push_outbox(app_device_id, ref_id, created_at desc) where topic = 'talk';

create table if not exists runningbom_private.push_worker (
  one boolean primary key default true check (one),
  url text check (url is null or url ~ '^https://'),
  token_hash text check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz
);
insert into runningbom_private.push_worker(one) values (true) on conflict do nothing;
alter table runningbom_private.push_worker enable row level security;
revoke all on runningbom_private.push_worker from public, anon, authenticated;

-- 조용한 밤(22시~7시, 한국)이면 다음 7시.
create or replace function runningbom_private.push_when(p_now timestamptz) returns timestamptz
language sql immutable set search_path = '' as $$
  select case when t::time >= '22:00' then ((t::date + 1) + time '07:00') at time zone 'Asia/Seoul'
              when t::time < '07:00' then (t::date + time '07:00') at time zone 'Asia/Seoul' else p_now end
  from (select p_now at time zone 'Asia/Seoul' as t) x;
$$;

create or replace function runningbom_private.push_on_talk() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_title text;
begin
  if not runningbom_private.flag_on('notify.app_push_enqueue') or new.status <> 'ACTIVE' or new.sender_id is null then return new; end if;
  select title into v_title from public.chat_rooms where id = new.room_id;
  insert into runningbom_private.push_outbox(channel, app_device_id, user_id, topic, dedupe_key, ref_id, title, body, url, send_after)
  select 'app', d.id, d.user_id, 'talk', new.id::text, new.room_id, left(coalesce(nullif(v_title, ''), '톡방'), 60), '새 톡이 있어요', '/m/#room=' || new.room_id, runningbom_private.push_when(now())
    from public.chat_members m
    join runningbom_private.app_push_devices d on d.user_id = m.user_id and d.disabled_at is null
    left join runningbom_private.notify_prefs n on n.user_id = m.user_id
   where m.room_id = new.room_id and m.user_id <> new.sender_id and m.notify_mode = 'all' and coalesce(n.talk, true)
     and (m.last_read_at is null or m.last_read_at < now() - interval '30 seconds')
     and not exists (select 1 from public.blocks b where (b.blocker_id = m.user_id and b.blocked_id = new.sender_id) or (b.blocker_id = new.sender_id and b.blocked_id = m.user_id))
     and not exists (select 1 from runningbom_private.push_outbox o where o.topic = 'talk' and o.app_device_id = d.id and o.ref_id = new.room_id
                       and o.created_at > coalesce(m.last_read_at, '-infinity') and (o.sent_at is null or o.created_at > now() - interval '1 hour'))
  on conflict (app_device_id, topic, dedupe_key) do nothing;
  return new;
exception when others then return new;  -- 알림 때문에 톡이 막히지 않게
end $$;
drop trigger if exists zz_push_on_talk on public.chat_messages;
create trigger zz_push_on_talk after insert on public.chat_messages for each row execute function runningbom_private.push_on_talk();

create or replace function runningbom_private.push_on_meet() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_body text := case new.kind when 'meetup_confirmed' then '정모가 확정됐어요' when 'meetup_cancelled' then '정모가 취소됐어요' when 'meetup_changed' then '정모가 바뀌었어요'
  when 'seat_open' then '자리가 났어요' when 'meetup_at_risk' then '사람이 모자라 취소될 수 있어요' end;
begin
  if v_body is null or not runningbom_private.flag_on('notify.app_push_enqueue') then return new; end if;
  insert into runningbom_private.push_outbox(channel, app_device_id, user_id, topic, dedupe_key, ref_id, title, body, url, send_after)
  select 'app', d.id, d.user_id, 'meetup_news', new.id::text, left(new.ref_id, 80), left(coalesce(nullif(new.payload ->> 'title', ''), '정모'), 60), v_body, '/m/#meetup=' || coalesce(new.ref_id, ''), runningbom_private.push_when(now())
    from runningbom_private.app_push_devices d left join runningbom_private.notify_prefs n on n.user_id = d.user_id
   where d.user_id = new.user_id and d.disabled_at is null and coalesce(n.meetup_news, true)
  on conflict (app_device_id, topic, dedupe_key) do nothing;
  return new;
exception when others then return new;
end $$;
drop trigger if exists zz_push_on_meet on public.meet_notifications;
create trigger zz_push_on_meet after insert on public.meet_notifications for each row execute function runningbom_private.push_on_meet();

-- 회원: 톡 알림과 정모 소식 알림을 켜고 끔(null = 그대로).
create or replace function public.set_talk_push(p_talk boolean default null, p_meetup boolean default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r jsonb;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  insert into runningbom_private.notify_prefs(user_id) values (v_uid) on conflict (user_id) do nothing;
  update runningbom_private.notify_prefs set talk = coalesce(p_talk, talk), meetup_news = coalesce(p_meetup, meetup_news), updated_at = now() where user_id = v_uid
    returning jsonb_build_object('talk', talk, 'meetup_news', meetup_news) into r;
  return r;
end $$;

-- 보낼 것이 있을 때만 일꾼을 부름. 표는 한 번만, 5분 안에만. DB 에는 해시만.
create or replace function runningbom_private.push_tick() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_token text;
begin
  select url into v_url from runningbom_private.push_worker for update;
  if v_url is null or not exists (select 1 from runningbom_private.push_outbox where channel = 'app' and sent_at is null and send_after <= now() and attempts < 3) then return false; end if;
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  update runningbom_private.push_worker set token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), expires_at = now() + interval '5 minutes';
  perform net.http_post(url := v_url, headers := '{"Content-Type":"application/json"}'::jsonb, body := jsonb_build_object('capability', v_token), timeout_milliseconds := 30000);
  return true;
end $$;
create or replace function public.push_claim(p_capability text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_capability is null or p_capability !~ '^[a-f0-9]{64}$' then return false; end if;
  update runningbom_private.push_worker set token_hash = null, expires_at = null where expires_at > now() and token_hash = encode(sha256(convert_to(p_capability, 'UTF8')), 'hex');
  return found;
end $$;

-- 서버 일꾼만: 보낼 것을 받음. 그사이 읽었거나, 말이 지워졌거나, 방을 나갔거나, 방 알림을 껐으면 여기서 버림. 하루 지난 것도 버림.
create or replace function public.push_take(p_limit integer default 100) returns table (id bigint, token text, title text, body text, url text, topic text)
language plpgsql security definer set search_path = '' as $$
begin
  delete from runningbom_private.push_outbox o where o.channel = 'app' and o.sent_at is null and o.send_after <= now() and (
    o.created_at < now() - interval '1 day' or o.attempts >= 3
    or (o.topic = 'talk' and (not exists (select 1 from public.chat_members m where m.room_id = o.ref_id and m.user_id = o.user_id and m.notify_mode = 'all' and (m.last_read_at is null or m.last_read_at < o.created_at))
      or not exists (select 1 from public.chat_messages c where c.id::text = o.dedupe_key and c.status = 'ACTIVE' and c.hidden_at is null))));
  return query with due as (
    select o.id from runningbom_private.push_outbox o where o.channel = 'app' and o.sent_at is null and o.send_after <= now() order by o.id limit least(greatest(coalesce(p_limit, 100), 1), 500) for update skip locked
  ), hit as (update runningbom_private.push_outbox o set attempts = o.attempts + 1, send_after = now() + interval '2 minutes' from due where o.id = due.id returning o.*)
  select h.id, d.token, h.title, h.body, h.url, h.topic from hit h join runningbom_private.app_push_devices d on d.id = h.app_device_id and d.disabled_at is null order by h.id;
end $$;
-- 보낸 것과, 이제 없는 기기(앱을 지움).
create or replace function public.push_done(p_sent bigint[], p_gone bigint[] default '{}') returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from runningbom_private.app_push_devices d using runningbom_private.push_outbox o where o.id = any(p_gone) and d.id = o.app_device_id;
  update runningbom_private.push_outbox set sent_at = now() where id = any(p_sent);
  delete from runningbom_private.push_outbox where sent_at < now() - interval '7 days';
end $$;

revoke all on function runningbom_private.push_when(timestamptz), runningbom_private.push_on_talk(), runningbom_private.push_on_meet(), runningbom_private.push_tick(),
  public.set_talk_push(boolean, boolean), public.push_claim(text), public.push_take(integer), public.push_done(bigint[], bigint[]) from public, anon, authenticated;
grant execute on function public.set_talk_push(boolean, boolean) to authenticated;
grant execute on function public.push_claim(text), public.push_take(integer), public.push_done(bigint[], bigint[]) to service_role;

commit;
