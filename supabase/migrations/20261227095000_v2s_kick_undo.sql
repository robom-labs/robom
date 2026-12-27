-- 내보내기와 실행 취소, 내가 내보내진 방 읽기. 더하기만(있는 함수와 표는 안 고침).
--   kick_with_undo(room, user, reason, note): kick_room_member 와 같은 권한과 뜻(내보내고 다시 못 들어옴). 다른 점은 둘:
--     내보내기 전의 참가자 줄을 1분 동안 적어 두고, 그 사람의 알림과 방 상태 바꿈은 정리 일이 1분 뒤에 함.
--   undo_kick(action): 내보낸 그 사람만, 1분 안에만. 역할, 들어온 날, 읽던 곳, 가린 말까지 그대로.
--   my_room_exits(): 내가 내보내진 방(30일). 누가 내보냈는지와 메모는 안 줌.
--   hide_room_exit(action, on): 내 목록에서 지우기와 되돌리기.
-- 스위치 talk.kick_hide(처음은 꺼짐): 까닭이 ad 면 그 사람이 지난 하루에 이 방에 쓴 말을 최근 30개까지 가림.
-- 먼저 있어야 하는 것: 20261212100000. 되돌리기: supabase/rollback/20261227095000_v2s_kick_undo_down.sql
begin;

insert into public.feature_flags(key, enabled, payload) values ('talk.kick_hide', false, '{}') on conflict (key) do nothing;

-- 되돌리려고 잠깐 적어 두는 줄. 1분이 지나면 정리 일이 지움.
create table if not exists runningbom_private.room_kick_undo (
  action_id uuid primary key references public.chat_room_actions(id) on delete cascade,
  room_id text not null references public.chat_rooms(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  member jsonb not null,
  ban jsonb,                               -- 전에 있던 막기 줄(풀린 것도). 없었으면 null
  hidden uuid[] not null default '{}',
  kicked_at timestamptz not null default now()
);
create index if not exists room_kick_undo_time_idx on runningbom_private.room_kick_undo(kicked_at);

-- 내보내진 기록에 붙는 표시. hidden = 내가 목록에서 지움, returned = 그 뒤 다시 들어감.
create table if not exists runningbom_private.room_exit_marks (
  action_id uuid primary key references public.chat_room_actions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mark text not null check (mark in ('hidden', 'returned')),
  created_at timestamptz not null default now()
);
create index if not exists room_exit_marks_user_idx on runningbom_private.room_exit_marks(user_id);
create index if not exists chat_room_actions_kicked_idx on public.chat_room_actions(target_id, created_at desc) where action = 'kick';

do $$
declare t text;
begin
  foreach t in array array['room_kick_undo', 'room_exit_marks'] loop
    execute format('alter table runningbom_private.%I enable row level security', t);
    execute format('revoke all on runningbom_private.%I from public, anon, authenticated', t);
    execute format('grant all on runningbom_private.%I to service_role', t);
  end loop;
end $$;

-- 다시 들어가면 앞의 내보내진 기록은 목록에 안 나옴(나중에 스스로 나가도).
create or replace function runningbom_private.room_exit_returned() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into runningbom_private.room_exit_marks(action_id, user_id, mark)
    select a.id, new.user_id, 'returned' from public.chat_room_actions a
    where a.room_id = new.room_id and a.target_id = new.user_id and a.action = 'kick' and a.created_at > now() - interval '31 days'
  on conflict (action_id) do update set mark = 'returned', created_at = now();
  return new;
end $$;
drop trigger if exists room_exit_returned on public.chat_members;
create trigger room_exit_returned after insert on public.chat_members for each row execute function runningbom_private.room_exit_returned();

create or replace function public.kick_with_undo(p_room_id text, p_user uuid, p_reason text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me text; c public.chat_members%rowtype; v_ban jsonb; v_action uuid; v_hidden uuid[] := '{}'; x record; v_n integer;
begin
  v_me := runningbom_private.require_room_manager(p_room_id, false);
  if p_reason is null or p_reason not in ('rule_violation', 'ad', 'contact_request', 'other') then
    perform runningbom_private.fail('KICK_REASON_REQUIRED', '내보내는 사유 선택');
  end if;
  perform 1 from public.chat_rooms where id = p_room_id for update;
  select * into c from public.chat_members where room_id = p_room_id and user_id = p_user for update;
  if not found or p_user = auth.uid() then perform runningbom_private.fail('NOT_ROOM_MEMBER', '방 멤버만'); end if;
  if c.role = 'leader' then perform runningbom_private.fail('ROOM_LEADER_REQUIRED', '방장만'); end if;
  perform runningbom_private.talk_check_target(v_me, c.role);

  if p_reason = 'ad' and runningbom_private.flag_on('talk.kick_hide') then
    for x in select m.id from public.chat_messages m
             where m.room_id = p_room_id and m.sender_id = p_user and m.hidden_at is null and m.status = 'ACTIVE' and m.created_at > now() - interval '1 day'
             order by m.created_at desc limit 30 loop
      perform public.talk_hide_message(x.id, true, 'ad');
      v_hidden := v_hidden || x.id;
    end loop;
  end if;

  select to_jsonb(b) into v_ban from public.chat_room_bans b where b.room_id = p_room_id and b.user_id = p_user;
  delete from public.chat_members where room_id = p_room_id and user_id = p_user;
  insert into public.chat_room_bans(room_id, user_id, reason, banned_by) values (p_room_id, p_user, p_reason, auth.uid())
  on conflict (room_id, user_id) do update set reason = excluded.reason, banned_by = excluded.banned_by,
    created_at = now(), lifted_at = null, lifted_by = null;
  v_action := runningbom_private.log_room_action(p_room_id, auth.uid(), p_user, 'kick', p_reason, p_note);
  insert into runningbom_private.room_kick_undo(action_id, room_id, target_id, actor_id, member, ban, hidden)
  values (v_action, p_room_id, p_user, auth.uid(), to_jsonb(c), v_ban, v_hidden);
  -- 사람 수만 바로. 3명 아래로 내려가 방이 쉬는 것과 그 알림은 정리 일이 함(되돌리면 없던 일).
  update public.chat_rooms set member_count = (select count(*) from public.chat_members where room_id = p_room_id)
  where id = p_room_id returning member_count into v_n;
  return jsonb_build_object('action_id', v_action, 'members', v_n, 'hidden', cardinality(v_hidden), 'undo_seconds', 60);
end $$;

create or replace function public.undo_kick(p_action_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k runningbom_private.room_kick_undo%rowtype; c public.chat_members%rowtype; b public.chat_room_bans%rowtype; v_status text; v_id uuid; v_n integer;
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select r.status into v_status from public.chat_rooms r join public.chat_room_actions a on a.room_id = r.id where a.id = p_action_id for update of r;
  select * into k from runningbom_private.room_kick_undo where action_id = p_action_id and actor_id = auth.uid() for update;
  if not found or k.kicked_at < now() - interval '1 minute' then perform runningbom_private.fail('UNDO_EXPIRED', '되돌릴 시간이 지남'); end if;
  perform runningbom_private.require_room_manager(k.room_id, false);
  if v_status = 'closed' then perform runningbom_private.fail('ROOM_CLOSED', '닫힌 방'); end if;

  if k.ban is null then delete from public.chat_room_bans where room_id = k.room_id and user_id = k.target_id;
  else
    b := jsonb_populate_record(null::public.chat_room_bans, k.ban);
    update public.chat_room_bans set reason = b.reason, banned_by = b.banned_by, created_at = b.created_at,
      lifted_at = coalesce(b.lifted_at, now()), lifted_by = b.lifted_by where room_id = k.room_id and user_id = k.target_id;
  end if;
  -- 새로 들어온 것이 아니므로 입장 막음과 「들어옴」 알림에 안 걸리게 역할을 나중에 맞춤.
  c := jsonb_populate_record(null::public.chat_members, k.member);
  c.role := 'co_leader';
  insert into public.chat_members select (c).* on conflict do nothing;
  update public.chat_members set role = k.member ->> 'role' where room_id = k.room_id and user_id = k.target_id;
  foreach v_id in array k.hidden loop
    if exists (select 1 from public.chat_messages where id = v_id and hidden_at is not null) then perform public.talk_hide_message(v_id, false, 'undo'); end if;
  end loop;
  perform runningbom_private.log_room_action(k.room_id, auth.uid(), k.target_id, 'unban', 'undo');
  delete from runningbom_private.room_kick_undo where action_id = k.action_id;
  update public.chat_rooms set member_count = (select count(*) from public.chat_members where room_id = k.room_id)
  where id = k.room_id returning member_count into v_n;
  return jsonb_build_object('user_id', k.target_id, 'members', v_n);
end $$;

-- 1분 지난 것: 내보내진 사람에게 알리고, 방 상태를 맞추고, 적어 둔 것을 지움.
create or replace function runningbom_private.kick_notify_sweep(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare k record; n integer := 0;
begin
  -- 잠그는 차례는 undo_kick 과 같게(방 먼저). 지금 되돌리는 중인 방은 다음 번에.
  for k in select u.action_id, u.room_id, u.target_id, r.title from runningbom_private.room_kick_undo u join public.chat_rooms r on r.id = u.room_id
           where u.kicked_at < p_now - interval '1 minute' order by u.kicked_at limit 200 for update of r skip locked loop
    delete from runningbom_private.room_kick_undo where action_id = k.action_id;
    if not found then continue; end if;
    perform runningbom_private.notify(k.target_id, 'room_kicked', k.room_id, jsonb_build_object('title', k.title));
    perform runningbom_private.recount_room(k.room_id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- reason: rule_violation, ad, contact_request, inactive(활동 없음), other. can_return: 막힌 것이 풀림. review: OPEN, ACCEPTED, DISMISSED 또는 null.
create or replace function public.my_room_exits()
returns table (action_id uuid, room_id text, title text, reason text, created_at timestamptz, can_return boolean, review text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return query
    select e.id, e.room_id, r.title, case when e.reason = 'other' and e.note = '활동 없음' then 'inactive' else e.reason end, e.created_at,
           not exists (select 1 from public.chat_room_bans b where b.room_id = e.room_id and b.user_id = auth.uid() and b.lifted_at is null),
           (select q.status from runningbom_private.talk_review_requests q where q.action_id = e.id and q.requester_id = auth.uid() limit 1)
    from (select distinct on (a.room_id) a.* from public.chat_room_actions a
          where a.target_id = auth.uid() and a.action = 'kick' and a.created_at > now() - interval '30 days'
          order by a.room_id, a.created_at desc, a.id) e
    join public.chat_rooms r on r.id = e.room_id and r.status <> 'closed'
    where e.created_at <= now() - interval '10 seconds'
      and not exists (select 1 from runningbom_private.room_exit_marks k where k.action_id = e.id)
      and not exists (select 1 from public.chat_members m where m.room_id = e.room_id and m.user_id = auth.uid())
    order by e.created_at desc;
end $$;

create or replace function public.hide_room_exit(p_action_id uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.chat_room_actions a where a.id = p_action_id and a.target_id = auth.uid() and a.action = 'kick') then
    perform runningbom_private.fail('EXIT_NOT_FOUND', '없는 기록');
  end if;
  if coalesce(p_on, true) then
    insert into runningbom_private.room_exit_marks(action_id, user_id, mark) values (p_action_id, auth.uid(), 'hidden') on conflict (action_id) do nothing;
  else
    delete from runningbom_private.room_exit_marks where action_id = p_action_id and user_id = auth.uid() and mark = 'hidden';
  end if;
end $$;

revoke all on function public.kick_with_undo(text, uuid, text, text), public.undo_kick(uuid), public.my_room_exits(), public.hide_room_exit(uuid, boolean),
  runningbom_private.kick_notify_sweep(timestamptz), runningbom_private.room_exit_returned() from public, anon, authenticated;
grant execute on function public.kick_with_undo(text, uuid, text, text), public.undo_kick(uuid), public.my_room_exits(), public.hide_room_exit(uuid, boolean) to authenticated, service_role;
grant execute on function runningbom_private.kick_notify_sweep(timestamptz) to service_role;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('runningbom-kick-notify', '* * * * *', 'select runningbom_private.kick_notify_sweep()');
  end if;
end $$;

commit;
