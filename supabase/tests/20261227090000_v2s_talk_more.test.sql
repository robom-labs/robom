-- v2s_talk_more 시험 — 답장, 투표, 위치, 사진, 정모 고치기, 자리 알림, 친구. 끝은 rollback 이라 자료가 남지 않음.
-- 사람: A 방장(정모 연 사람) · B C 멤버 · D 방 밖 · F 관리자
begin;
alter table public.meetups disable trigger meetups_vz_rules;   -- 인원과 장소의 새 규칙은 20261228090000 시험에서. 여기서는 앞 단계의 함수만 봄
create temp table ctx(k text primary key, v text);
grant all on ctx to authenticated, anon;
create function pg_temp.put(p_k text, p_v text) returns void language sql as $$
  insert into ctx values (p_k, p_v) on conflict (k) do update set v = excluded.v $$;
create function pg_temp.get(p_k text) returns text language sql as $$ select v from ctx where k = p_k $$;
create function pg_temp.login(p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user, true);
  perform set_config('request.jwt.claims', case when p_user = '' then '' else json_build_object('sub', p_user, 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
create function pg_temp.expect_error(p_sql text, p_code text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_code in sqlerrm) = 0 and sqlstate <> p_code then
      raise exception 'FAIL: % → 기대 %, 실제 % (%)', p_sql, p_code, sqlerrm, sqlstate;
    end if;
    raise notice 'PASS: % → %', left(p_sql, 70), p_code;
    return;
  end;
  raise exception 'FAIL: % → 기대 % 인데 통과됨', p_sql, p_code;
end $$;
create function pg_temp.age_messages() returns void language sql security definer as $$
  update public.chat_messages set created_at = created_at - interval '10 minutes' where created_at > now() - interval '1 day' $$;
create function pg_temp.kst_at(p_days integer, p_time time) returns timestamptz language sql as $$
  select ((((now() at time zone 'Asia/Seoul')::date + p_days) + p_time) at time zone 'Asia/Seoul') $$;
create function pg_temp.u(p text) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000' || p)::uuid $$;

do $$
declare r record;
begin
  for r in select * from (values (pg_temp.u('a1'), '더하기A'), (pg_temp.u('b1'), '더하기B'), (pg_temp.u('c1'), '더하기C'), (pg_temp.u('d1'), '더하기D'), (pg_temp.u('f9'), '더하기관리')) t(id, nick) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'v2s-more-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_more_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname, region_code) values (r.id, r.nick, '서울 마포구');
    insert into public.profile_private(user_id, birth_year) values (r.id, 1990) on conflict (user_id) do update set birth_year = 1990;
    insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
  end loop;
  insert into runningbom_private.admin_users(user_id, role) values (pg_temp.u('f9'), 'owner');
  insert into public.meet_places(id, source, source_ref, name, category, lat, lon, region_code, verified_by) values
    ('00000000-0000-4000-8000-00000000ab02', 'admin', 'qa-more-park', '더하기 근린공원', 'park', 37.55, 126.91, '서울 마포구', 'admin');
  insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values
    ('c-moretest', '더하기 방', 'crew', false, 'open', pg_temp.u('a1'), 3, 'crew'), ('c-moreother', '옆 방', 'crew', false, 'open', pg_temp.u('d1'), 1, 'crew');
  insert into public.chat_members(room_id, user_id, role) values ('c-moretest', pg_temp.u('a1'), 'leader'), ('c-moretest', pg_temp.u('b1'), 'member'), ('c-moretest', pg_temp.u('c1'), 'member'), ('c-moreother', pg_temp.u('d1'), 'leader');
  insert into storage.objects(bucket_id, name, owner, metadata) values
    ('runningbom-talk', pg_temp.u('a1')::text || '/c-moretest/00000000-0000-4000-8000-000000000001.jpg', pg_temp.u('a1'), '{"size": 150000, "mimetype": "image/jpeg"}'),
    ('runningbom-talk', pg_temp.u('a1')::text || '/c-moretest/00000000-0000-4000-8000-000000000002.jpg', pg_temp.u('a1'), '{"size": 9000000, "mimetype": "image/jpeg"}');
  perform pg_temp.ok((select count(*) = 7 and not bool_or(enabled) from public.feature_flags where key in ('talk.reply', 'talk.photo', 'talk.poll', 'talk.place', 'meet.edit', 'meet.seat_alert', 'friend.on')), '0 스위치 일곱 모두 꺼짐');
  perform pg_temp.ok((select not public from storage.buckets where id = 'runningbom-talk'), '0 사진 통은 비공개');
end $$;

-- 1. 꺼진 채: 아무것도 못 보냄. 손님과 로그인한 사람은 옆 표를 직접 못 읽음 ==================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.send_reply('c-moretest', '네', gen_random_uuid())$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.send_poll('c-moretest', '언제', array['토', '일'])$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.send_place('c-moretest', 37.5, 126.9, '망원나들목')$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.send_photo('c-moretest', 'x', 1, 1)$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.edit_meetup(gen_random_uuid(), '{"title":"새 이름"}')$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.set_seat_alert(gen_random_uuid(), true)$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select public.set_friend(gen_random_uuid(), true)$q$, 'FEATURE_OFF');
  perform pg_temp.expect_error($q$select * from runningbom_private.friends$q$, '42501');
  perform pg_temp.expect_error($q$select * from runningbom_private.talk_poll_votes$q$, '42501');
  perform pg_temp.expect_error($q$select public.photo_trash_take(1)$q$, '42501');
  perform pg_temp.expect_error($q$select runningbom_private.talk_put('c-moretest', gen_random_uuid(), '남의 이름')$q$, '42501');
  perform pg_temp.ok(not runningbom_private.chat_photo_upload_ok(auth.uid()::text || '/c-moretest/00000000-0000-4000-8000-000000000009.jpg'), '1 꺼진 채 사진 올리기 막힘');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select * from public.message_extras(array[gen_random_uuid()])$q$, '42501');
  perform pg_temp.expect_error($q$select * from public.my_friends()$q$, '42501');
end $$;
reset role;
update public.feature_flags set enabled = true where key in ('talk.reply', 'talk.photo', 'talk.poll', 'talk.place', 'meet.edit', 'meet.seat_alert', 'friend.on');

-- 2. 답장 =====================================================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin perform pg_temp.put('M', public.send_chat('c-moretest', '토요일 7시 어때요') ->> 'id'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.send_reply('c-moretest', '좋아요', pg_temp.get('M')::uuid); perform pg_temp.put('R', j ->> 'id');
  perform pg_temp.ok((select extra #>> '{reply,body}' from public.message_extras(array[(j ->> 'id')::uuid])) = '토요일 7시 어때요', '2 답장에 원래 말이 붙음');
  perform pg_temp.expect_error($q$select public.send_reply('c-moretest', '네', gen_random_uuid())$q$, 'REPLY_GONE');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.message_extras(array[pg_temp.get('R')::uuid])), '2 방 밖 사람은 못 봄');
  perform pg_temp.expect_error(format('select public.send_reply(%L, %L, %L)', 'c-moreother', '네', pg_temp.get('M')), 'REPLY_GONE');
end $$;
reset role;
select pg_temp.age_messages();

-- 3. 투표 =====================================================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  perform pg_temp.expect_error($q$select public.send_poll('c-moretest', '언제', array['토'])$q$, 'POLL_OPTIONS');
  perform pg_temp.expect_error($q$select public.send_poll('c-moretest', '언제', array['토', '토'])$q$, 'POLL_OPTIONS');
  perform pg_temp.expect_error($q$select public.send_poll('c-moretest', '010-1234-5678', array['토', '일'])$q$, 'POLL_TEXT_PRIVATE');
  j := public.send_poll('c-moretest', '언제 뛸까요', array['토요일', '일요일', '둘 다']); perform pg_temp.put('P', j ->> 'id');
  perform pg_temp.ok(j ->> 'body' = '투표: 언제 뛸까요', '3 옛 화면에는 글로 보임');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.vote_poll(pg_temp.get('P')::uuid, array[2]);
  perform pg_temp.ok(j -> 'n' = '[0, 1, 0]'::jsonb and j -> 'me' = '[2]'::jsonb and (j ->> 'people')::int = 1, '3 고르면 수와 내 것');
  j := public.vote_poll(pg_temp.get('P')::uuid, array[1]);
  perform pg_temp.ok(j -> 'n' = '[1, 0, 0]'::jsonb, '3 다시 고르면 옮겨짐');
  j := public.vote_poll(pg_temp.get('P')::uuid, '{}');
  perform pg_temp.ok(j -> 'n' = '[0, 0, 0]'::jsonb and j -> 'me' = '[]'::jsonb, '3 고른 것 취소');
  perform public.vote_poll(pg_temp.get('P')::uuid, array[1]);
  perform pg_temp.expect_error(format('select public.vote_poll(%L, array[1, 2])', pg_temp.get('P')), 'POLL_CHOICE');
  perform pg_temp.expect_error(format('select public.vote_poll(%L, array[4])', pg_temp.get('P')), 'POLL_CHOICE');
  perform pg_temp.expect_error(format('select public.close_poll(%L)', pg_temp.get('P')), 'NOT_ALLOWED');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.vote_poll(%L, array[1])', pg_temp.get('P')), 'POLL_GONE'); end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare e jsonb; begin
  select extra into e from public.message_extras(array[pg_temp.get('P')::uuid]);
  perform pg_temp.ok(e::text not like '%b1%' and e #> '{poll,me}' = '[]'::jsonb and e #> '{poll,n}' = '[1, 0, 0]'::jsonb, '3 누가 골랐는지는 안 나감');
  perform public.close_poll(pg_temp.get('P')::uuid);
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.expect_error(format('select public.vote_poll(%L, array[2])', pg_temp.get('P')), 'POLL_CLOSED'); end $$;
reset role;
select pg_temp.age_messages();

-- 4. 위치(고른 장소만) =========================================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; e jsonb; begin
  j := public.send_place('c-moretest', 37.555123, 126.901987, '망원나들목 앞');
  select extra into e from public.message_extras(array[(j ->> 'id')::uuid]);
  perform pg_temp.ok((e #>> '{place,lat}')::numeric = 37.5551 and (e #>> '{place,lon}')::numeric = 126.902 and e #>> '{place,label}' = '망원나들목 앞', '4 넷째 자리로 저장');
  perform pg_temp.expect_error($q$select public.send_place('c-moretest', 40.2, 126.9, '북쪽')$q$, 'PIN_OUT_OF_AREA');
  perform pg_temp.expect_error($q$select public.send_place('c-moretest', 37.5, 126.9, '망원아파트 101동 202호')$q$, 'PIN_LABEL_PRIVATE');
end $$;
reset role;
select pg_temp.age_messages();

-- 5. 사진 · 신고 · 지우기 ======================================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; v_path text := auth.uid()::text || '/c-moretest/00000000-0000-4000-8000-000000000001.jpg'; begin
  perform pg_temp.ok(runningbom_private.chat_photo_upload_ok(auth.uid()::text || '/c-moretest/00000000-0000-4000-8000-000000000009.jpg'), '5 내 방 내 자리에는 올림');
  perform pg_temp.ok(not runningbom_private.chat_photo_upload_ok(auth.uid()::text || '/c-moreother/00000000-0000-4000-8000-000000000009.jpg'), '5 남의 방에는 못 올림');
  perform pg_temp.ok(not runningbom_private.chat_photo_upload_ok(pg_temp.u('b1')::text || '/c-moretest/00000000-0000-4000-8000-000000000009.jpg'), '5 남의 이름으로 못 올림');
  perform pg_temp.expect_error(format('select public.send_photo(%L, %L, 900, 1200)', 'c-moretest', pg_temp.u('b1')::text || '/c-moretest/00000000-0000-4000-8000-000000000001.jpg'), 'PHOTO_NOT_FOUND');
  perform pg_temp.expect_error(format('select public.send_photo(%L, %L, 900, 1200)', 'c-moretest', auth.uid()::text || '/c-moretest/00000000-0000-4000-8000-000000000002.jpg'), 'PHOTO_TOO_BIG');
  j := public.send_photo('c-moretest', v_path, 900, 1200); perform pg_temp.put('F', j ->> 'id'); perform pg_temp.put('path', v_path);
  perform pg_temp.ok((select extra #>> '{photo,path}' from public.message_extras(array[(j ->> 'id')::uuid])) = v_path, '5 사진 말');
end $$;
reset role;
select pg_temp.login(pg_temp.u('d1')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(not runningbom_private.chat_photo_read_ok(pg_temp.get('path')), '5 방 밖 사람은 파일도 못 봄'); end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok(runningbom_private.chat_photo_read_ok(pg_temp.get('path')), '5 방 멤버는 봄');
  insert into public.chat_reports(reporter_id, message_id, reason) values (auth.uid(), pg_temp.get('F')::uuid, '불쾌한 사진');
  perform pg_temp.ok(runningbom_private.chat_photo_read_ok(pg_temp.get('path')), '5 한 명 신고로는 안 가려짐');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  insert into public.chat_reports(reporter_id, message_id, reason) values (auth.uid(), pg_temp.get('F')::uuid, '불쾌한 사진');
  perform pg_temp.ok(not runningbom_private.chat_photo_read_ok(pg_temp.get('path')) and (select extra #>> '{photo,held}' = 'true' and extra #> '{photo,path}' is null from public.message_extras(array[pg_temp.get('F')::uuid])), '5 두 명이면 먼저 가림');
  perform pg_temp.expect_error(format('select public.admin_decide_talk_photo(%L, true)', pg_temp.get('F')), 'ADMIN');
end $$;
reset role;
do $$ begin perform pg_temp.ok(exists (select 1 from runningbom_private.review_queue where target_id = pg_temp.get('F')::uuid and priority = 90), '5 신고함 맨 위'); end $$;
select pg_temp.login(pg_temp.u('f9')::text); set local role authenticated;
do $$ begin perform public.admin_decide_talk_photo(pg_temp.get('F')::uuid, true); end $$;
reset role;
do $$ begin perform pg_temp.ok((select held_at is null from runningbom_private.talk_photos where message_id = pg_temp.get('F')::uuid), '5 운영자가 풀면 다시 보임'); end $$;
-- 90일: 신고로 가린 것은 그대로, 아니면 파일만 지울 목록에 넣고 말 자리는 남김
do $$ declare v uuid := pg_temp.get('F')::uuid; begin
  update runningbom_private.talk_photos set created_at = now() - interval '89 days' where message_id = v;
  perform runningbom_private.talk_photo_expire();
  perform pg_temp.ok((select gone_at is null from runningbom_private.talk_photos where message_id = v), '5 89일은 그대로');
  update runningbom_private.talk_photos set created_at = now() - interval '91 days', held_at = now() where message_id = v;
  perform runningbom_private.talk_photo_expire();
  perform pg_temp.ok((select gone_at is null from runningbom_private.talk_photos where message_id = v), '5 가린 것은 정할 때까지 둠');
  update runningbom_private.talk_photos set held_at = null where message_id = v;
  perform pg_temp.ok(exists (select 1 from public.photo_trash_take(10) x where x = pg_temp.get('path')), '5 90일이 지나면 지울 목록에');
  perform pg_temp.ok(public.photo_trash_done(array[pg_temp.get('path')]) = 1 and exists (select 1 from public.chat_messages where id = v and status <> 'REMOVED'), '5 말 자리는 남음');
end $$;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform pg_temp.ok(not runningbom_private.chat_photo_read_ok(pg_temp.get('path')) and (select extra -> 'photo' = '{"gone": true}' from public.message_extras(array[pg_temp.get('F')::uuid])), '5 지난 사진은 못 보고 지났다고만'); end $$;
reset role;
select pg_temp.login(pg_temp.u('f9')::text); set local role authenticated;
do $$ begin perform public.admin_decide_talk_photo(pg_temp.get('F')::uuid, false); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select status = 'REMOVED' from public.chat_messages where id = pg_temp.get('F')::uuid) and exists (select 1 from storage.objects where name = pg_temp.get('path')), '5 지우면 말은 사라지고 파일은 표에서 바로 안 지움');
  perform pg_temp.ok(exists (select 1 from public.photo_trash_take(10) x where x = pg_temp.get('path')), '5 지울 목록에 들어감');
  perform pg_temp.ok(public.photo_trash_done(array[pg_temp.get('path')]) = 1, '5 지운 뒤 목록에서 뺌');
end $$;

-- 6. 정모 고치기 · 자리 알림 ===================================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_meetup_at(jsonb_build_object('pin', jsonb_build_object('lat', 37.5501, 'lon', 126.9101, 'label', '망원 유수지 입구'), 'region_code', '서울 마포구',
    'starts_at', pg_temp.kst_at(3, '07:00'), 'title', '망원 새벽 10K', 'capacity', 2, 'distance_m', 10000, 'with_room', true));
  perform pg_temp.put('T', j ->> 'meetup_id');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.set_seat_alert(%L, true)', pg_temp.get('T')), 'SEAT_LEFT');
  perform public.join_meetup(pg_temp.get('T')::uuid);
  perform pg_temp.expect_error(format('select public.edit_meetup(%L, %L)', pg_temp.get('T'), '{"title":"내 것"}'), 'NOT_MEETUP_HOST');
  perform pg_temp.expect_error(format('select public.set_seat_alert(%L, true)', pg_temp.get('T')), 'ALREADY_GOING');
end $$;
reset role;
select pg_temp.login(pg_temp.u('c1')::text); set local role authenticated;
do $$ begin
  perform public.set_seat_alert(pg_temp.get('T')::uuid, true);
  perform pg_temp.ok((select count(*) = 1 from public.my_seat_alerts()), '6 꽉 찬 정모에 알림 켬');
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ declare j jsonb; m public.meetups%rowtype; begin
  perform pg_temp.expect_error(format('select public.edit_meetup(%L, %L)', pg_temp.get('T'), '{"host_id":"x"}'), 'INVALID_INPUT');
  perform pg_temp.expect_error(format('select public.edit_meetup(%L, %L)', pg_temp.get('T'), '{"capacity":1}'), 'MEETUP_CAPACITY');
  perform pg_temp.expect_error(format('select public.edit_meetup(%L, %L)', pg_temp.get('T'), jsonb_build_object('starts_at', now() + interval '1 hour')), 'MEETUP_TOO_SOON');
  perform pg_temp.expect_error(format('select public.edit_meetup(%L, %L)', pg_temp.get('T'), jsonb_build_object('starts_at', pg_temp.kst_at(4, '03:00'))), 'MEETUP_TIME_WINDOW');
  j := public.edit_meetup(pg_temp.get('T')::uuid, '{"title":"망원 새벽 8K","distance_m":8000,"pace_groups":["6:30","walkrun"]}');
  select * into m from public.meetups where id = pg_temp.get('T')::uuid;
  perform pg_temp.ok(j -> 'told' = '[]'::jsonb and m.title = '망원 새벽 8K' and m.distance_m2 = 8000 and m.pace_groups = array['6:30', 'walkrun'] and m.starts_at = pg_temp.kst_at(3, '07:00'), '6 이름과 거리만 바꾸면 알림 없음, 나머지 그대로');
  j := public.edit_meetup(pg_temp.get('T')::uuid, jsonb_build_object('starts_at', pg_temp.kst_at(4, '06:30'), 'pin', jsonb_build_object('lat', 37.5561, 'lon', 126.8951, 'label', '난지 자전거공원')));
  perform pg_temp.ok(j -> 'told' = '["time", "place"]'::jsonb, '6 시각과 장소가 바뀜');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where kind = 'meetup_changed' and user_id = pg_temp.u('b1')) and not exists (select 1 from public.meet_notifications where kind = 'meetup_changed' and user_id = pg_temp.u('a1')), '6 참석하는 사람에게만 한 번');
  perform pg_temp.ok((select title = '망원 새벽 8K' from public.chat_rooms where meetup_id = pg_temp.get('T')::uuid), '6 정모 방 이름도');
  perform pg_temp.ok(not exists (select 1 from public.meet_notifications where kind = 'seat_open'), '6 아직 자리 없음');
end $$;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin perform public.leave_meetup(pg_temp.get('T')::uuid); end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) = 1 from public.meet_notifications where kind = 'seat_open' and user_id = pg_temp.u('c1')) and not exists (select 1 from runningbom_private.meetup_seat_alerts), '6 자리가 나면 한 번 알리고 비움');
end $$;

-- 7. 친구(내가 고른 사람, 나만 봄) =============================================================================
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error($q$select public.set_friend(auth.uid(), true)$q$, 'FRIEND_NOT_FOUND');
  perform pg_temp.expect_error($q$select public.set_friend(gen_random_uuid(), true)$q$, 'FRIEND_NOT_FOUND');
  perform public.set_friend(pg_temp.u('b1'), true); perform public.set_friend(pg_temp.u('b1'), true); perform public.set_friend(pg_temp.u('c1'), true);
  perform pg_temp.ok((select array_agg(nickname) = array['더하기B', '더하기C'] from public.my_friends()), '7 고른 사람 목록');
  perform public.set_friend(pg_temp.u('c1'), false);
  perform pg_temp.ok((select count(*) = 1 from public.my_friends()), '7 빼기');
end $$;
reset role;
select pg_temp.login(pg_temp.u('b1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.my_friends()), '7 상대에게는 안 보임');
  insert into public.blocks(blocker_id, blocked_id) values (auth.uid(), pg_temp.u('a1'));
end $$;
reset role;
select pg_temp.login(pg_temp.u('a1')::text); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select count(*) = 0 from public.my_friends()), '7 상대가 차단하면 빠짐');
  perform pg_temp.expect_error($q$select public.set_friend(pg_temp.u('b1'), true)$q$, 'FRIEND_NOT_FOUND');
end $$;
reset role;
do $$ begin
  delete from public.chat_rooms where meetup_id = pg_temp.get('T')::uuid;   -- 같은 거래에서 만든 방은 이음 검사를 다시 해서(진짜로는 따로 만들어짐)
  delete from auth.users where id = pg_temp.u('a1');
  perform pg_temp.ok(not exists (select 1 from runningbom_private.talk_photos where author_id = pg_temp.u('a1')) and not exists (select 1 from runningbom_private.talk_polls), '8 탈퇴하면 투표와 사진 기록도 사라짐');
  raise notice 'ALL PASS — v2s talk_more';
end $$;
rollback;
