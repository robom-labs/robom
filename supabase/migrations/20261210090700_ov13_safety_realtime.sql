-- ov13 ⑧ 도배 막기 빈틈(code-map S15) · 톡방 실시간을 "보고 있는 방만"(5장) · 안 읽은 톡 수 한 번에
--
-- 1. 차단(blocks)·톡 신고(chat_reports)는 앱 0.23.8 이 직접 넣음 → 권한은 그대로 두고 트리거로 횟수만 막음.
--      차단: 하루 30명 · 모두 1,000명.  톡 신고: 1시간 20개 · 하루 100개.
-- 2. 실시간(Realtime): 지금은 postgres_changes(새 줄마다 구독자마다 RLS 다시 계산 → 방에 사람이 많으면 무거움).
--    더하는 것: 새 톡·바뀐 톡을 방 채널 'room:<방 id>' 로 보내는 트리거(broadcast, 비공개 채널) + 그 채널은
--    그 방을 읽을 수 있는 사람(can_read_room = 방 멤버·옛 방 규칙·운영자)만 들어오게 하는 정책.
--    스위치 'meet.room_broadcast'(기본 꺼짐)를 켜야 보내기 시작 → 화면(8번 묶음)이 새 방식으로 바꾼 뒤 켬. 기존 postgres_changes 는 그대로.
--    운영 Supabase 에 realtime 스키마가 있을 때만 만듦(시험용 PGlite 는 흉내 스키마로 확인).
-- 3. 안 읽은 톡 수: 방마다 쿼리 10번 → 서버 함수 한 번(count_my_unread_by_room, 방마다 99까지).
-- 되돌리기: supabase/rollback/20261210090700_ov13_safety_realtime_down.sql
begin;

-- 1-1. 차단 횟수
create or replace function runningbom_private.blocks_rate_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('blocks:' || new.blocker_id::text, 13));
  select count(*) into n from public.blocks where blocker_id = new.blocker_id and created_at > now() - interval '1 day';
  if n >= 30 then perform runningbom_private.fail('BLOCK_RATE_LIMIT', '오늘은 더 차단할 수 없어요'); end if;
  select count(*) into n from public.blocks where blocker_id = new.blocker_id;
  if n >= 1000 then perform runningbom_private.fail('BLOCK_RATE_LIMIT', '차단 목록이 가득 찼어요'); end if;
  return new;
end $$;
revoke all on function runningbom_private.blocks_rate_guard() from public, anon, authenticated;
drop trigger if exists blocks_rate_guard on public.blocks;
create trigger blocks_rate_guard before insert on public.blocks for each row execute function runningbom_private.blocks_rate_guard();

-- 1-2. 톡 신고 횟수
create or replace function runningbom_private.chat_reports_rate_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('chat_reports:' || new.reporter_id::text, 13));
  select count(*) into n from public.chat_reports where reporter_id = new.reporter_id and created_at > now() - interval '1 hour';
  if n >= 20 then perform runningbom_private.fail('REPORT_RATE_LIMIT', '신고는 잠시 뒤에'); end if;
  select count(*) into n from public.chat_reports where reporter_id = new.reporter_id and created_at > now() - interval '1 day';
  if n >= 100 then perform runningbom_private.fail('REPORT_RATE_LIMIT', '오늘은 신고를 더 할 수 없어요'); end if;
  return new;
end $$;
revoke all on function runningbom_private.chat_reports_rate_guard() from public, anon, authenticated;
drop trigger if exists chat_reports_rate_guard on public.chat_reports;
create trigger chat_reports_rate_guard before insert on public.chat_reports for each row execute function runningbom_private.chat_reports_rate_guard();

-- 2. 방 채널 실시간(스위치 기본 꺼짐)
insert into public.feature_flags(key, enabled, payload) values ('meet.room_broadcast', false, '{}'::jsonb)
on conflict (key) do nothing;

do $outer$
begin
  if to_regprocedure('realtime.broadcast_changes(text,text,text,text,text,record,record,text)') is null
     or to_regclass('realtime.messages') is null or to_regprocedure('realtime.topic()') is null then
    raise notice 'realtime 스키마 없음 — 방 채널 실시간은 건너뜀';
    return;
  end if;
  execute $f$
    create or replace function runningbom_private.broadcast_chat_message() returns trigger
    language plpgsql security definer set search_path = '' as $b$
    begin
      if not runningbom_private.flag_on('meet.room_broadcast') then return null; end if;
      perform realtime.broadcast_changes('room:' || coalesce(new.room_id, old.room_id), tg_op, tg_op, tg_table_name, tg_table_schema, new, old, 'ROW');
      return null;
    end $b$;
  $f$;
  execute 'revoke all on function runningbom_private.broadcast_chat_message() from public, anon, authenticated';
  execute 'drop trigger if exists zz_room_broadcast on public.chat_messages';
  execute 'create trigger zz_room_broadcast after insert or update on public.chat_messages for each row execute function runningbom_private.broadcast_chat_message()';
  -- 받기: 비공개 채널 room:<id> 는 그 방을 읽을 수 있는 회원만. 보내기(insert) 정책은 만들지 않음 → 화면이 채널에 직접 보낼 수 없음.
  execute 'drop policy if exists robom_room_channel_read on realtime.messages';
  execute $p$
    create policy robom_room_channel_read on realtime.messages for select to authenticated
    using (realtime.messages.extension = 'broadcast' and realtime.topic() like 'room:%'
           and runningbom_private.can_read_room(substr(realtime.topic(), 6)))
  $p$;
end $outer$;

-- 3. 내 방마다 안 읽은 톡 수(내가 보낸 것·가린 것·차단한 사람 것 빼고, 방마다 99까지)
create or replace function public.count_my_unread_by_room() returns table (room_id text, unread integer)
language sql stable security definer set search_path = '' as $$
  select m.room_id,
         (select count(*)::integer from (
            select 1 from public.chat_messages c
             where c.room_id = m.room_id and c.status = 'ACTIVE' and c.sender_id <> m.user_id
               and (m.last_read_at is null or c.created_at > m.last_read_at)
               and public.can_view_user(c.sender_id)
             limit 99) x)
    from public.chat_members m
   where m.user_id = auth.uid()
   order by m.room_id
   limit 200;
$$;
revoke all on function public.count_my_unread_by_room() from public, anon, authenticated;
grant execute on function public.count_my_unread_by_room() to authenticated;

commit;
