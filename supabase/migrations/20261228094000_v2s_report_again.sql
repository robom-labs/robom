-- 신고 넷. 더하기만.
--   1. 운영자가 괜찮다고 한 톡은 그 뒤에 들어온 신고만 새로 셈(서로 다른 세 사람).
--   2. 정모 신고: report_meetup(정모, 까닭, 덧붙임). 자기 정모는 안 됨, 한 사람은 한 정모에 한 번(운영자가 정한 뒤에는 다시 됨), 한 시간 10번(글과 사람 신고와 함께 셈).
--      운영자 신고함으로 감. 서로 다른 세 사람째면 맨 위로 올리고, 목록에서 내리고 새 참석만 멈춤(정모는 그대로. 연 사람과 참석한 사람에게는 보임).
--      운영자가 괜찮다고 정하거나 신고가 셋보다 적어지면 저절로 풀림(운영자가 신고를 확정한 정모는 안 풀림). 연 사람의 화면은 my_held_meetups() 로 알림. 취소는 cancel_meetup_report(정모): 다른 신고가 없으면 신고함에서도 거둠.
--   3. 정모 장소가 바뀐 알림에 새 장소 이름을 넣음.
--   4. 신고로 가려진 글과 댓글도 운영자가 괜찮다고 정하면 다시 보임(톡은 전부터 그럼).
-- 먼저 있어야 하는 것: 20261212190000. 20261227* 와는 어느 쪽이 먼저여도 됨. 되돌리기: supabase/rollback/20261228094000_v2s_report_again_down.sql
begin;

create or replace function runningbom_private.quarantine_reported_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_since timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.message_id::text, 3));
  select d.decided_at into v_since from runningbom_private.report_decisions d
    where d.target_type = 'CHAT' and d.target_id = new.message_id and d.decision = 'DISMISSED';
  if (select count(distinct r.reporter_id) from public.chat_reports r
       where r.message_id = new.message_id and r.created_at > coalesce(v_since, '-infinity'::timestamptz)) >= 3 then
    update public.chat_messages set status = 'QUARANTINED' where id = new.message_id;
    insert into runningbom_private.review_queue(target_type, target_id, reason) values ('CHAT', new.message_id, '서로 다른 확인된 회원 3명의 신고') on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function runningbom_private.quarantine_reported_message() from public, anon, authenticated;

-- 받는 종류에 정모를 더함(있던 넷은 그대로).
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('POST', 'COMMENT', 'PROFILE', 'CREW', 'MEETUP'));

create table if not exists runningbom_private.meetup_holds (
  meetup_id uuid primary key references public.meetups(id) on delete cascade,
  held_at timestamptz not null default now()
);
alter table runningbom_private.meetup_holds enable row level security;
revoke all on runningbom_private.meetup_holds from public, anon, authenticated;

create or replace function runningbom_private.meetup_shown(p_id uuid, p_host uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from runningbom_private.meetup_holds h where h.meetup_id = p_id)
      or p_host = auth.uid() or public.is_admin() or runningbom_private.is_meetup_participant(p_id);
$$;
revoke all on function runningbom_private.meetup_shown(uuid, uuid) from public, anon;
grant execute on function runningbom_private.meetup_shown(uuid, uuid) to authenticated;
drop policy if exists meetups_hold_gate on public.meetups;
create policy meetups_hold_gate on public.meetups as restrictive for select to authenticated
  using (runningbom_private.meetup_shown(id, host_id));

create or replace function runningbom_private.meetup_hold_join() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from runningbom_private.meetup_holds h where h.meetup_id = new.meetup_id) then perform runningbom_private.fail('MEETUP_NOT_OPEN', '참석 마감'); end if;
  return new;
end $$;
revoke all on function runningbom_private.meetup_hold_join() from public, anon, authenticated;
drop trigger if exists meetup_hold_join on public.meetup_members;
create trigger meetup_hold_join before insert or update of status on public.meetup_members for each row
  when (new.status = 'going' and not new.is_host) execute function runningbom_private.meetup_hold_join();

-- 내가 연 정모 가운데 새 참석이 멈춘 것.
--   state: CHECKING 신고를 확인하는 중, CONFIRMED 운영자가 신고를 확정함.
create or replace function public.my_held_meetups() returns table (meetup_id uuid, state text)
language sql stable security definer set search_path = '' as $$
  select h.meetup_id, case when exists (select 1 from runningbom_private.report_decisions d where d.target_type = 'MEETUP' and d.target_id = h.meetup_id and d.decision = 'ACTIONED') then 'CONFIRMED' else 'CHECKING' end
    from runningbom_private.meetup_holds h join public.meetups m on m.id = h.meetup_id where m.host_id = auth.uid();
$$;
revoke all on function public.my_held_meetups() from public, anon, authenticated;
grant execute on function public.my_held_meetups() to authenticated, service_role;

-- 운영자가 괜찮다고 정하면 되돌림.
create or replace function runningbom_private.report_restore() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.target_type = 'MEETUP' then delete from runningbom_private.meetup_holds where meetup_id = new.target_id;
  elsif new.target_type = 'COMMENT' then update public.comments set status = 'ACTIVE' where id = new.target_id and status = 'QUARANTINED';
  elsif new.target_type = 'POST' then
    update public.posts set status = 'ACTIVE' where id = new.target_id and status = 'QUARANTINED';
    if found then perform runningbom_private.board_recount(new.target_id); end if;
  end if;
  return null;
end $$;
revoke all on function runningbom_private.report_restore() from public, anon, authenticated;
drop trigger if exists report_restore on runningbom_private.report_decisions;
create trigger report_restore after insert or update on runningbom_private.report_decisions for each row
  when (new.decision = 'DISMISSED' and new.target_type in ('POST', 'COMMENT', 'MEETUP')) execute function runningbom_private.report_restore();

-- 취소한 신고는 줄을 지우고 취소한 때만 하루 둠(한 시간 10번에 셈).
create table if not exists runningbom_private.meetup_report_cancels (
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists meetup_report_cancels_user on runningbom_private.meetup_report_cancels(user_id, created_at);
alter table runningbom_private.meetup_report_cancels enable row level security;
revoke all on runningbom_private.meetup_report_cancels from public, anon, authenticated;

-- 내가 한 정모 신고. 취소한 것은 없음. 이름은 지금 볼 수 있는 정모만.
--   state: reviewing 검토 중, done 조치 완료, kept 조치 없음(my_report_states 와 같은 말).
create or replace function public.my_meetup_reports(p_limit integer default 50) returns table (meetup_id uuid, title text, reason text, created_at timestamptz, state text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  return query select r.target_id, case when m.status <> 'hidden' and public.can_view_user(m.host_id) and runningbom_private.meetup_shown(m.id, m.host_id) then m.title end, r.reason, r.created_at,
      case r.status when 'ACTIONED' then 'done' when 'DISMISSED' then 'kept' else 'reviewing' end
    from public.reports r left join public.meetups m on m.id = r.target_id where r.reporter_id = auth.uid() and r.target_type = 'MEETUP'
    order by r.created_at desc, r.target_id limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;
revoke all on function public.my_meetup_reports(integer) from public, anon, authenticated;
grant execute on function public.my_meetup_reports(integer) to authenticated, service_role;

-- 열린 신고에 맞춰 운영자 신고함의 줄을 맞춤. 하나도 없으면 거둠(회비 의심으로 올라 있던 것이면 그 줄로 되돌림).
create or replace function runningbom_private.meetup_report_queue(p_meetup uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n integer; v_reason text; v_place boolean; m public.meetups%rowtype; a record; b record;
begin
  select count(distinct r.reporter_id), (array_agg(r.reason order by (r.reason like '%장소%') desc, r.created_at))[1], bool_or(r.reason like '%장소%')
    into n, v_reason, v_place from public.reports r where r.target_type = 'MEETUP' and r.target_id = p_meetup and r.status in ('OPEN', 'REVIEWING');
  delete from runningbom_private.review_queue q where q.target_type = 'MEETUP' and q.target_id = p_meetup and q.reason like '정모 신고%';
  if n >= 3 then insert into runningbom_private.meetup_holds(meetup_id) values (p_meetup) on conflict do nothing;
  else delete from runningbom_private.meetup_holds h where h.meetup_id = p_meetup
    and not exists (select 1 from runningbom_private.report_decisions d where d.target_type = 'MEETUP' and d.target_id = p_meetup and d.decision = 'ACTIONED'); end if;
  if n > 0 then
    perform runningbom_private.queue_review('MEETUP', p_meetup, left(case when n >= 3 then '정모 신고 ' || n || '명 · ' else '정모 신고 · ' end || v_reason, 100),
      case when n >= 3 then 95 when v_place then 70 else 50 end);
  else
    select * into m from public.meetups where id = p_meetup;
    if found then
      select * into a from runningbom_private.mask_contacts(m.title); select * into b from runningbom_private.mask_contacts(m.description);
      if a.o_money or b.o_money then perform runningbom_private.queue_review('MEETUP', p_meetup, '정모 글 회비·입금 요구 의심', 10); end if;
    end if;
  end if;
end $$;
revoke all on function runningbom_private.meetup_report_queue(uuid) from public, anon, authenticated;

create or replace function public.report_meetup(p_meetup_id uuid, p_reason text, p_details text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; m public.meetups%rowtype; v_id uuid; v_reason text := trim(coalesce(p_reason, '')); v_details text := trim(coalesce(p_details, ''));
begin
  v_uid := runningbom_private.require_meet_ready();
  if char_length(v_reason) not between 2 and 100 or char_length(v_details) > 1000 then perform runningbom_private.fail('INVALID_INPUT', '신고 까닭 선택'); end if;
  select * into m from public.meetups where id = p_meetup_id;
  if not found then perform runningbom_private.fail('REPORT_TARGET_GONE', '대상 없음'); end if;
  if m.host_id = v_uid then perform runningbom_private.fail('REPORT_NOT_ALLOWED', '내 정모'); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 13));
  perform pg_advisory_xact_lock(hashtextextended(p_meetup_id::text, 2));
  if exists (select 1 from public.reports r where r.reporter_id = v_uid and r.target_type = 'MEETUP' and r.target_id = p_meetup_id and r.status in ('OPEN', 'REVIEWING')) then
    perform runningbom_private.fail('REPORT_ALREADY_OPEN', '이미 신고함');
  end if;
  if (select count(*) from public.reports r where r.reporter_id = v_uid and r.created_at > now() - interval '1 hour')
     + (select count(*) from runningbom_private.meetup_report_cancels c where c.user_id = v_uid and c.created_at > now() - interval '1 hour') >= 10 then
    perform runningbom_private.fail('REPORT_RATE_LIMIT', '신고는 잠시 뒤에');
  end if;
  insert into public.reports(reporter_id, target_type, target_id, reason, details) values (v_uid, 'MEETUP', p_meetup_id, v_reason, v_details) returning id into v_id;
  perform runningbom_private.meetup_report_queue(p_meetup_id);
  return v_id;
end $$;
revoke all on function public.report_meetup(uuid, text, text) from public, anon, authenticated;
grant execute on function public.report_meetup(uuid, text, text) to authenticated, service_role;

-- 내 정모 신고 취소. 운영자가 정하기 앞에만. 다시 신고할 수 있음.
create or replace function public.cancel_meetup_report(p_meetup_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_meetup_id::text, 2));
  select r.id into v_id from public.reports r where r.reporter_id = v_uid and r.target_type = 'MEETUP' and r.target_id = p_meetup_id and r.status in ('OPEN', 'REVIEWING') for update;
  if v_id is null then
    if exists (select 1 from public.reports r join runningbom_private.report_decisions d on d.target_type = 'MEETUP' and d.target_id = r.target_id and d.decided_at >= r.created_at
                where r.reporter_id = v_uid and r.target_type = 'MEETUP' and r.target_id = p_meetup_id) then perform runningbom_private.fail('REPORT_DECIDED', '이미 정해짐'); end if;
    perform runningbom_private.fail('REPORT_NOT_FOUND', '신고한 적 없음');
  end if;
  delete from public.reports where id = v_id;
  delete from runningbom_private.meetup_report_cancels where created_at < now() - interval '1 day';
  insert into runningbom_private.meetup_report_cancels(user_id) values (v_uid);
  perform runningbom_private.meetup_report_queue(p_meetup_id);
end $$;
revoke all on function public.cancel_meetup_report(uuid) from public, anon, authenticated;
grant execute on function public.cancel_meetup_report(uuid) to authenticated, service_role;

create or replace function runningbom_private.meet_notice_place() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.payload -> 'what', '[]'::jsonb) ? 'place' and not new.payload ? 'place' then
    new.payload := new.payload || coalesce((select jsonb_build_object('place', coalesce(t.pin_label, pl.name)) from public.meetups t
      left join public.meet_places pl on pl.id = t.meet_place_id where t.id::text = new.ref_id), '{}'::jsonb);
  end if;
  return new;
end $$;
revoke all on function runningbom_private.meet_notice_place() from public, anon, authenticated;
drop trigger if exists meet_notice_place on public.meet_notifications;
create trigger meet_notice_place before insert on public.meet_notifications for each row when (new.kind = 'meetup_changed') execute function runningbom_private.meet_notice_place();

commit;
