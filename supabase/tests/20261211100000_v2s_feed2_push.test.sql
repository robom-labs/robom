-- =====================================================================================
-- v2s_feed2 · v2s_web_push(웹 + 앱 알림 바탕) 시험 — 한 덩어리로(psql -v ON_ERROR_STOP=1 -f · PGlite exec).
-- 맨 끝이 rollback 이라 시험 자료는 하나도 남지 않아요. 실패하면 'FAIL: …' 로 멈춤, 끝까지 가면 'ALL PASS — v2s feed2 · web push'.
-- 앞에 적용돼 있어야 하는 것: 저장소 supabase/migrations 전부(20261211100100 까지).
-- 사람: A …a1 · B …b1 · C …c1(어른, 가입 30일, 규칙 동의) · D …d1(규칙 동의 안 함)
-- 번호: 0 스위치 기본값 · 1 옛 동작(꺼짐) · 2 피드 설정 · 3 저절로 올리기(켜짐) · 4 사진 1장 · 5 목록 2판
--       6 구독(손님 · 회원) · 7 알림 고르기 · 8 쌓기(꺼짐 → 켜짐) · 9 정리(꺼진 채로) · 12 앱 기기(FCM) · 10 권한 · 11 탈퇴
-- =====================================================================================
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
create function pg_temp.kst_at(p_days integer, p_time time) returns timestamptz language sql as $$
  select ((((now() at time zone 'Asia/Seoul')::date + p_days) + p_time) at time zone 'Asia/Seoul') $$;
-- 브라우저 구독 값(시험용 가짜): endpoint · p256dh(87자) · auth(22자)
create function pg_temp.ep(p_tag text) returns text language sql as $$ select 'https://fcm.googleapis.com/fcm/send/qa-' || p_tag || '-0123456789abcdef' $$;
create function pg_temp.pk(p_tag text) returns text language sql as $$ select 'B' || rpad(p_tag, 86, 'A') $$;
create function pg_temp.ak(p_tag text) returns text language sql as $$ select rpad(p_tag, 22, 'k') $$;
-- 앱 기기 FCM 토큰(시험용 가짜, 150자 안팎)
create function pg_temp.tok(p_tag text) returns text language sql as $$ select 'qa' || p_tag || ':APA91b' || repeat('x', 140) $$;
create function pg_temp.age_posts() returns void language sql as $$
  update public.posts set created_at = created_at - interval '2 minutes' where created_at > now() - interval '1 day' $$;
create function pg_temp.outbox(p_topic text) returns integer language sql as $$ select count(*)::integer from runningbom_private.push_outbox where topic = p_topic $$;

-- 준비 ------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select * from (values
      ('00000000-0000-4000-8000-0000000000a1'::uuid, '피드러너A', 1990, true),
      ('00000000-0000-4000-8000-0000000000b1'::uuid, '피드러너B', 1991, true),
      ('00000000-0000-4000-8000-0000000000c1'::uuid, '피드러너C', 1992, true),
      ('00000000-0000-4000-8000-0000000000d1'::uuid, '피드러너D', 1993, false)) t(id, nick, byear, rules) loop
    insert into auth.users(id, email, aud, role, email_confirmed_at, created_at, updated_at)
    values (r.id, 'v2sf-qa-' || right(r.id::text, 2) || '@example.invalid', 'authenticated', 'authenticated', now(), now() - interval '30 days', now());
    insert into public.member_handles(user_id, handle) values (r.id, 'qa_v2sf_' || right(r.id::text, 2));
    insert into public.profiles(user_id, nickname, region_code) values (r.id, r.nick, '서울 마포구');
    insert into public.profile_private(user_id, birth_year) values (r.id, r.byear)
      on conflict (user_id) do update set birth_year = excluded.birth_year;
    if r.rules then
      insert into public.user_consents(user_id, consent_type, consent_version, action) values (r.id, 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED');
    end if;
  end loop;

  -- 0. 스위치 기본값
  perform pg_temp.ok(not runningbom_private.flag_on('feed.auto_post_runs') and not runningbom_private.flag_on('notify.web_push_enqueue')
                     and not runningbom_private.flag_on('notify.web_push_cleanup') and not runningbom_private.flag_on('notify.app_push_enqueue'), '0 새 스위치 4개 기본 꺼짐');
  perform pg_temp.ok((select payload->>'outbox_days' is null and payload->>'stale_days' is null and payload->>'fail_limit' is null
                        from public.feature_flags where key = 'notify.web_push_cleanup'), '0 정리 기간 값 비어 있음');
  perform pg_temp.ok((select count(*) from public.posts where auto_posted) = 0, '0 옛 글은 auto_posted = false');
end $$;

-- ===== 1. 스위치 꺼짐 = 옛 동작 =====
-- 회원 설정을 켜도 스위치가 꺼져 있으면 기록이 글이 되지 않음 · 옛 list_feed 그대로
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.set_feed_prefs(true, '서울');
  perform pg_temp.ok((j->>'auto_post_runs')::boolean and j->>'auto_region' = '서울' and not (j->>'switch_on')::boolean, '1 설정 켬 · 스위치는 꺼짐으로 보임');
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '1 hour', 'duration_sec', 2700, 'distance_km', 9));
  perform pg_temp.put('ACT_OFF', j->>'id');
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '1 스위치 꺼짐 → 기록만 저장 · 글 없음');
  j := public.create_feed_post('옛 길 글 한강 5km', '러닝일상', '서울', (pg_temp.get('ACT_OFF'))::uuid);
  perform pg_temp.put('P_OLD', j->>'id');
  perform pg_temp.ok((select not auto_posted and activity_id = (pg_temp.get('ACT_OFF'))::uuid and run_km = 9 from public.posts where id = (j->>'id')::uuid),
                     '1 옛 create_feed_post 그대로(기록 붙이기 · auto_posted false)');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(runningbom_private.push_enqueue('premium_open', 'x', '시험') = 0 and runningbom_private.push_enqueue_premium_open() = 0
                     and runningbom_private.push_enqueue_meetup_eve() = 0 and runningbom_private.push_enqueue_race_open('qa-race', '시험') = 0
                     and runningbom_private.push_enqueue_good_time('서울 마포구', current_date, '시험') = 0, '1 알림 쌓기 스위치 꺼짐 → 0');
end $$;

-- ===== 2. 피드 설정 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.get_feed_prefs();
  perform pg_temp.ok(not (j->>'auto_post_runs')::boolean and j->>'auto_region' is null, '2 기본 꺼짐(줄 없음)');
  perform pg_temp.expect_error($q$select public.set_feed_prefs(null, '평양')$q$, 'INVALID_INPUT');
  j := public.set_feed_prefs(null, '부산');
  perform pg_temp.ok(not (j->>'auto_post_runs')::boolean and j->>'auto_region' = '부산', '2 지역만 바꿈(켜기는 그대로 꺼짐)');
  j := public.set_feed_prefs(null, '');
  perform pg_temp.ok(j->>'auto_region' is null, '2 지역 비우기');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(not has_table_privilege('authenticated', 'public.feed_prefs', 'select') and not has_table_privilege('anon', 'public.feed_prefs', 'select'),
                     '2 feed_prefs 직접 읽기 · 쓰기 없음');
end $$;

-- ===== 3. 저절로 올리기(스위치 켬) =====
update public.feature_flags set enabled = true where key = 'feed.auto_post_runs';
select pg_temp.age_posts();
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; p public.posts%rowtype; begin
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '2 hours', 'duration_sec', 2730, 'distance_km', 9.1, 'title', '한강 아침'));
  select * into p from public.posts where activity_id = (j->>'id')::uuid;
  perform pg_temp.ok(found and p.auto_posted and p.author_id = '00000000-0000-4000-8000-0000000000a1' and p.visibility = 'PUBLIC' and p.region = '서울',
                     '3 켜짐 → 글 하나(공개 · 지역 서울 · auto_posted)');
  perform pg_temp.ok(p.body = '한강 아침 9.1km · 45:30 · 5:00/km' and p.run_km = 9.1 and p.run_sec = 2730 and p.run_pace_sec = 300,
                     '3 글 = 제목 · 거리 · 시간 · 페이스(메모 · 장소는 안 씀): ' || p.body);
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '3 hours', 'duration_sec', 3700, 'distance_km', 1));
  perform pg_temp.ok((select body from public.posts where activity_id = (j->>'id')::uuid) = '달리기 1.0km · 1:01:40 · 61:40/km', '3 경계: 1km 는 올림 · 1시간 넘는 시간 꼴');
end $$;
reset role;
select pg_temp.age_posts();
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '3 hours', 'duration_sec', 600, 'distance_km', 0.99));
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 경계: 0.99km 는 안 올림(min_km 1)');
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '3 hours', 'duration_sec', 1800, 'distance_km', 3, 'kind', 'walk'));
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 걷기는 안 올림');
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '49 hours', 'duration_sec', 1800, 'distance_km', 5));
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 경계: 49시간 전 기록(가져오기)은 안 올림');
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '47 hours', 'duration_sec', 1800, 'distance_km', 5));
  perform pg_temp.ok(exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 경계: 47시간 전은 올림');
end $$;
reset role;
-- 설정을 안 켠 B · 규칙 동의 안 한 D: 기록은 저장 · 글은 없음
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '1 hour', 'duration_sec', 1800, 'distance_km', 5));
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 설정 꺼진 회원(B)은 안 올림');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000d1'); set local role authenticated;
do $$ declare j jsonb; begin
  perform public.set_feed_prefs(true, null);
  j := public.log_run(jsonb_build_object('completed_at', now() - interval '1 hour', 'duration_sec', 1800, 'distance_km', 5));
  perform pg_temp.ok(exists (select 1 from public.activities where id = (j->>'id')::uuid)
                     and not exists (select 1 from public.posts where activity_id = (j->>'id')::uuid), '3 규칙 동의 전(D): 기록은 저장 · 글은 조용히 건너뜀');
end $$;
reset role;
-- 다른 사람 기록을 관리자가 넣으면(본인 요청 아님) 안 올림
do $$ declare v uuid := gen_random_uuid(); begin
  perform pg_temp.login('');
  insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, distance_km, source, completed_at, client_created_at, duration_sec)
  values (v, '00000000-0000-4000-8000-0000000000a1', v, 'run', 30, 5, 'SELF_LOGGED', now() - interval '1 hour', now(), 1800);
  perform pg_temp.ok(not exists (select 1 from public.posts where activity_id = v), '3 운영이 넣은 기록(본인 요청 아님)은 안 올림');
end $$;
update public.feature_flags set enabled = false where key = 'feed.auto_post_runs';
select pg_temp.age_posts();

-- ===== 4. 사진 1장 =====
-- 글 A 하나 + Storage 에 올린 파일(흉내) 하나
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_feed_post('사진 붙일 글 망원 10km', null, '서울');
  perform pg_temp.put('P_PHOTO', j->>'id');
  perform pg_temp.put('PATH1', '00000000-0000-4000-8000-0000000000a1/' || (j->>'id') || '/' || gen_random_uuid() || '.jpg');
  perform pg_temp.put('PATH2', '00000000-0000-4000-8000-0000000000a1/' || (j->>'id') || '/' || gen_random_uuid() || '.jpg');
end $$;
reset role;
insert into storage.objects(bucket_id, name, metadata) values
  ('runningbom-posts', pg_temp.get('PATH1'), '{"size":204800,"mimetype":"image/jpeg"}'),
  ('runningbom-posts', pg_temp.get('PATH2'), '{"size":3145728,"mimetype":"image/jpeg"}');
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; v_post text := pg_temp.get('P_PHOTO'); v_path text := pg_temp.get('PATH1'); begin
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 2049, 1000, 204800)', v_post, v_path), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 0, 204800)', v_post, v_path), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 3145729)', v_post, v_path), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 204800)', v_post, replace(v_path, '.jpg', '.png')), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 204800)', v_post,
                               replace(v_path, '00000000-0000-4000-8000-0000000000a1/', '00000000-0000-4000-8000-0000000000b1/')), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 204800, %L)', v_post, v_path, repeat('가', 201)), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 999)', v_post, v_path), 'FEED_PHOTO_NOT_UPLOADED');   -- 크기가 올린 파일과 다름
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 204800)', v_post,
                               '00000000-0000-4000-8000-0000000000a1/' || v_post || '/' || gen_random_uuid() || '.jpg'), 'FEED_PHOTO_NOT_UPLOADED');
  j := public.attach_feed_photo(v_post::uuid, v_path, 2048, 1536, 204800, '망원 한강 노을');
  perform pg_temp.ok(j->>'object_path' = v_path and (select count(*) from public.post_media where post_id = v_post::uuid and position = 0) = 1,
                     '4 사진 붙임(2048px 경계 · 0번 자리)');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 3145728)', v_post, pg_temp.get('PATH2')), 'FEED_PHOTO_ONE');
  -- 1시간 지난 글에는 못 붙임
  j := public.create_feed_post('늦게 사진 붙일 글', null, null);
  perform pg_temp.put('P_LATE', j->>'id');
end $$;
reset role;
update public.posts set created_at = now() - interval '61 minutes' where id = (pg_temp.get('P_LATE'))::uuid;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 204800)', pg_temp.get('P_LATE'),
                               '00000000-0000-4000-8000-0000000000a1/' || pg_temp.get('P_LATE') || '/' || gen_random_uuid() || '.jpg'), 'FEED_PHOTO_LATE');
end $$;
reset role;
-- 다른 회원(B): 남의 글에 붙이기 · 떼기 안 됨
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare v_post text := pg_temp.get('P_PHOTO'); begin
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1000, 1000, 3145728)', v_post, pg_temp.get('PATH2')), 'FEED_PHOTO_INVALID');
  perform pg_temp.expect_error(format('select public.remove_feed_photo(%L)', v_post), 'NOT_FOUND');
end $$;
reset role;
-- 손님: 공개 글 보기(public_posts)에 사진 붙어 보임 · 함수는 못 부름
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.ok((select jsonb_array_length(media) = 1 and media->0->>'alt' = '망원 한강 노을' from public.public_posts where id = (pg_temp.get('P_PHOTO'))::uuid),
                     '4 손님 공개 글 보기에 사진 1장');
  perform pg_temp.expect_error(format('select public.attach_feed_photo(%L, %L, 1, 1, 1)', pg_temp.get('P_PHOTO'), pg_temp.get('PATH2')), '42501');
end $$;
reset role;

-- ===== 5. 목록 2판 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare a text; b text; r record; begin
  select string_agg(id::text, ',' order by created_at desc, id desc) into a from public.list_feed('all', null, null, null, 50);
  select string_agg(id::text, ',' order by created_at desc, id desc) into b from public.list_feed2('all', null, null, null, 50);
  perform pg_temp.ok(a = b and a is not null, '5 list_feed2 = list_feed 와 같은 글 · 같은 순서');
  select * into r from public.list_feed2('all', null, null, null, 50) f where f.id = (pg_temp.get('P_PHOTO'))::uuid;
  perform pg_temp.ok(r.photo->>'object_path' = pg_temp.get('PATH1') and (r.photo->>'width')::integer = 2048 and not r.mine and not r.auto_posted,
                     '5 사진 첫 장 · 남의 글 표시');
  perform pg_temp.ok((select activity_id is null from public.list_feed2('all', null, null, null, 50) f where f.id = (pg_temp.get('P_OLD'))::uuid),
                     '5 남의 글의 기록 id 는 안 보임');
  perform pg_temp.ok((select count(*) from public.list_feed2('all', null, null, null, 50) f where f.auto_posted) >= 3, '5 저절로 올라온 글 표시');
  perform pg_temp.ok((select count(*) from public.list_feed2('all', null, null, null, 2)) = 2 and (select count(*) from public.list_feed2('all', null, null, null, 0)) = 1
                     and (select count(*) from public.list_feed2('all', null, null, null, 500)) <= 50, '5 경계: 쪽 크기 1~50');
  perform pg_temp.expect_error($q$select * from public.list_feed2('region')$q$, 'INVALID_INPUT');
  -- B 가 신고하면 B 목록에서만 빠짐
  perform public.submit_report('POST', (pg_temp.get('P_OLD'))::uuid, '광고 같아요', '');
  perform pg_temp.ok(not exists (select 1 from public.list_feed2('all', null, null, null, 50) f where f.id = (pg_temp.get('P_OLD'))::uuid)
                     and exists (select 1 from public.list_feed('all', null, null, null, 50) f where f.id = (pg_temp.get('P_OLD'))::uuid),
                     '5 내가 신고한 글은 2판 목록에서 빠짐(옛 목록은 그대로)');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok((select activity_id = (pg_temp.get('ACT_OFF'))::uuid and mine from public.list_feed2('mine', null, null, null, 50) f where f.id = (pg_temp.get('P_OLD'))::uuid),
                     '5 내 글은 기록 id 보임 · 남(B)의 신고와 무관하게 보임');
  perform pg_temp.put('REMOVED', public.remove_feed_photo((pg_temp.get('P_PHOTO'))::uuid)->'removed'->>0);
  perform pg_temp.ok(pg_temp.get('REMOVED') = pg_temp.get('PATH1') and not exists (select 1 from public.post_media where post_id = (pg_temp.get('P_PHOTO'))::uuid),
                     '4 사진 떼기 → 경로를 돌려줌(파일은 화면이 지움)');
  perform pg_temp.expect_error(format('select public.remove_feed_photo(%L)', pg_temp.get('P_PHOTO')), 'NOT_FOUND');
end $$;
reset role;
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error($q$select * from public.list_feed2()$q$, '42501');
  perform pg_temp.expect_error($q$select public.get_feed_prefs()$q$, '42501');
end $$;
reset role;

-- ===== 6. 구독(손님 · 회원) =====
select pg_temp.login(''); set local role anon;
do $$ declare j jsonb; begin
  j := public.push_subscribe(pg_temp.ep('g1'), pg_temp.pk('g1'), pg_temp.ak('g1'));
  perform pg_temp.ok((j->>'guest')::boolean and j->'topics' = '["premium_open"]'::jsonb, '6 손님 구독 = 프리미엄 오픈만(빈 값 기본)');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L, array[%L])', pg_temp.ep('g2'), pg_temp.pk('g2'), pg_temp.ak('g2'), 'meetup_eve'), 'GUEST_TOPIC');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L, %L::text[])', pg_temp.ep('g2'), pg_temp.pk('g2'), pg_temp.ak('g2'), '{}'), 'GUEST_TOPIC');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', 'https://evil.example.com/push/0123456789abcdef0123', pg_temp.pk('g2'), pg_temp.ak('g2')), 'PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', 'http://fcm.googleapis.com/fcm/send/0123456789abcdef', pg_temp.pk('g2'), pg_temp.ak('g2')), 'PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', 'https://fcm.googleapis.com.evil.io/x/0123456789abcdef', pg_temp.pk('g2'), pg_temp.ak('g2')), 'PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('g2'), 'short', pg_temp.ak('g2')), 'PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('g2'), pg_temp.pk('g2'), 'k'), 'PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L, array[%L])', pg_temp.ep('g2'), pg_temp.pk('g2'), pg_temp.ak('g2'), 'lottery'), 'PUSH_TOPIC');
  -- 애플 · 모질라 · 윈도우 주소도 됨
  perform public.push_subscribe('https://web.push.apple.com/QA-apple-0123456789abcdef', pg_temp.pk('ap'), pg_temp.ak('ap'));
  perform public.push_subscribe('https://updates.push.services.mozilla.com/wpush/v2/qa-0123456789', pg_temp.pk('mz'), pg_temp.ak('mz'));
  perform public.push_subscribe('https://wns2-pn1p.notify.windows.com/w/?token=qa-0123456789', pg_temp.pk('wn'), pg_temp.ak('wn'));
  -- 같은 브라우저(키 같음)는 다시 불러도 한 줄
  perform public.push_subscribe(pg_temp.ep('g1'), pg_temp.pk('g1'), pg_temp.ak('g1'));
  -- 다른 키로 남의 구독 덮기 안 됨
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('g1'), pg_temp.pk('zz'), pg_temp.ak('zz')), 'PUSH_INVALID');
  perform pg_temp.ok(not public.push_unsubscribe(pg_temp.ep('g1'), pg_temp.ak('zz')), '6 키가 다르면 손님 구독 못 끊음');
  perform pg_temp.expect_error($q$select public.get_notify_prefs()$q$, '42501');
  perform pg_temp.expect_error($q$select public.set_notify_prefs(true)$q$, '42501');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select count(*) from runningbom_private.push_subscriptions where user_id is null) = 4, '6 손님 구독 4줄(같은 브라우저 한 줄)');
  perform pg_temp.ok((select guest_topics = array['premium_open'] and p256dh = pg_temp.pk('g1') from runningbom_private.push_subscriptions where endpoint = pg_temp.ep('g1')),
                     '6 덮으려던 키는 안 들어감');
end $$;
-- 손님 새 구독 1분 30개까지(전체)
select pg_temp.login(''); set local role anon;
do $$ declare i integer; begin
  for i in 1..26 loop perform public.push_subscribe(pg_temp.ep('r' || i), pg_temp.pk('r' || i), pg_temp.ak('r' || i)); end loop;
  perform pg_temp.ok(true, '6 경계: 손님 새 구독 30개째까지 됨');
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('r99'), pg_temp.pk('r99'), pg_temp.ak('r99')), 'PUSH_RATE_LIMIT');
end $$;
reset role;
update runningbom_private.push_subscriptions set created_at = created_at - interval '2 minutes' where user_id is null;
-- 회원 A: 알림 고르며 구독 · 손님으로 만든 같은 브라우저 줄을 가져옴
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.push_subscribe(pg_temp.ep('a1'), pg_temp.pk('a1'), pg_temp.ak('a1'), array['meetup_eve', 'dong_meetup', 'race_open', 'premium_open', 'good_time'], 'Mozilla/5.0 시험');
  perform pg_temp.ok(not (j->>'guest')::boolean and j->'topics' = '["dong_meetup", "good_time", "meetup_eve", "premium_open", "race_open"]'::jsonb, '6 회원 구독 + 알림 5가지 켬');
  j := public.push_subscribe(pg_temp.ep('g1'), pg_temp.pk('g1'), pg_temp.ak('g1'));
  perform pg_temp.ok(not (j->>'guest')::boolean, '6 손님 줄(같은 브라우저 · 키 같음)을 회원이 가져옴');
  perform pg_temp.ok((public.get_notify_prefs(pg_temp.ep('a1'))->>'this_device')::boolean and (public.get_notify_prefs()->>'devices')::integer = 2
                     and not (public.get_notify_prefs(pg_temp.ep('r1'))->>'this_device')::boolean, '6 내 기기 2개 · 이 기기 맞음 · 남의 기기 아님');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select user_id = '00000000-0000-4000-8000-0000000000a1' and guest_topics = array['premium_open'] from runningbom_private.push_subscriptions where endpoint = pg_temp.ep('g1')),
                     '6 가져온 줄 = A 줄(손님 때 고른 프리미엄 오픈은 남음)');
end $$;
-- 다른 회원 B: A 구독을 덮거나 끊지 못함 · 자기 것은 10개까지
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare i integer; begin
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('a1'), pg_temp.pk('bb'), pg_temp.ak('bb')), 'PUSH_INVALID');
  perform pg_temp.ok(not public.push_unsubscribe(pg_temp.ep('a1'), null) and not public.push_unsubscribe(pg_temp.ep('a1'), pg_temp.ak('bb')), '6 남(A)의 구독 못 끊음');
  perform public.push_subscribe(pg_temp.ep('b1'), pg_temp.pk('b1'), pg_temp.ak('b1'), array['meetup_eve']);
  for i in 2..10 loop perform public.push_subscribe(pg_temp.ep('b' || i), pg_temp.pk('b' || i), pg_temp.ak('b' || i)); end loop;
  perform pg_temp.expect_error(format('select public.push_subscribe(%L, %L, %L)', pg_temp.ep('b11'), pg_temp.pk('b11'), pg_temp.ak('b11')), 'PUSH_LIMIT');
  perform pg_temp.ok(public.push_unsubscribe(pg_temp.ep('b10'), null), '6 내 구독은 키 없이도 끊음(로그인)');
  perform pg_temp.ok(not public.push_unsubscribe(pg_temp.ep('b10'), null), '6 두 번째 끊기 = false');
end $$;
reset role;
-- 손님이 회원 구독 브라우저에서 "오픈 알림 받기" → 회원 줄은 그대로 · 프리미엄 오픈만 더함
select pg_temp.login(''); set local role anon;
do $$ declare j jsonb; begin
  j := public.push_subscribe(pg_temp.ep('b1'), pg_temp.pk('b1'), pg_temp.ak('b1'));
  perform pg_temp.ok((j->>'guest')::boolean and j->'topics' = '["premium_open"]'::jsonb, '6 손님으로 불러도 됨');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok((select user_id = '00000000-0000-4000-8000-0000000000b1' and guest_topics = array['premium_open'] from runningbom_private.push_subscriptions where endpoint = pg_temp.ep('b1')),
                     '6 회원 줄은 회원 것 그대로');
end $$;

-- ===== 7. 알림 고르기 =====
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.get_notify_prefs();
  perform pg_temp.ok(j->'prefs' = '{"good_time":false,"race_open":false,"meetup_eve":false,"dong_meetup":false,"premium_open":false,"good_time_hour":null}'::jsonb
                     and (j->>'devices')::integer = 0 and not (j->>'this_device')::boolean and not (j->>'switch_on')::boolean
                     and (j->>'app_devices')::integer = 0 and not (j->>'app_switch_on')::boolean, '7 기본: 모두 꺼짐 · 웹 · 앱 기기 0');
  perform pg_temp.expect_error($q$select public.set_notify_prefs(p_good_time_hour => 4)$q$, 'INVALID_INPUT');
  perform pg_temp.expect_error($q$select public.set_notify_prefs(p_good_time_hour => 22)$q$, 'INVALID_INPUT');
  j := public.set_notify_prefs(p_good_time => true, p_dong_meetup => true, p_good_time_hour => 5);
  perform pg_temp.ok((j->>'good_time')::boolean and (j->>'dong_meetup')::boolean and not (j->>'meetup_eve')::boolean and (j->>'good_time_hour')::integer = 5, '7 고르기 · 경계 5시');
  j := public.set_notify_prefs(p_good_time_hour => 21);
  perform pg_temp.ok((j->>'good_time')::boolean and (j->>'good_time_hour')::integer = 21, '7 null 은 그대로 · 경계 21시');
  j := public.set_notify_prefs(p_good_time_hour => 0);
  perform pg_temp.ok(j->>'good_time_hour' is null, '7 0 = 빈 값(07시)');
  perform public.push_subscribe(pg_temp.ep('c1'), pg_temp.pk('c1'), pg_temp.ak('c1'));
  perform pg_temp.ok((public.get_notify_prefs()->'prefs'->>'dong_meetup')::boolean, '7 고르기 없이 구독하면 고르기 그대로');
end $$;
reset role;

-- ===== 8. 쌓기(스위치 꺼짐 → 켜짐) =====
do $$ begin
  perform pg_temp.ok((select count(*) from runningbom_private.push_outbox) = 0, '8 꺼짐 동안 쌓인 줄 0');
end $$;
update public.feature_flags set enabled = true where key = 'notify.web_push_enqueue';
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
select public.set_notify_prefs(p_dong_meetup => true);
reset role;
insert into public.blocks(blocker_id, blocked_id) values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000c1');
-- C 가 마포구 정모를 엶 → 내 동네 새 정모: A(고름) 만. B 는 C 를 막아서 빠짐 · C 는 연 사람 · D 는 안 고름
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ declare j jsonb; begin
  j := public.create_meetup_at(jsonb_build_object('pin', jsonb_build_object('lat', 37.5501, 'lon', 126.9101, 'label', '망원 유수지 입구'),
    'region_code', '서울 마포구', 'starts_at', pg_temp.kst_at(3, '07:00'), 'title', '알림 시험 정모', 'capacity', 10));
  perform pg_temp.put('M1', j->>'meetup_id');
end $$;
reset role;
do $$ begin
  perform pg_temp.ok(pg_temp.outbox('dong_meetup') = 2 and (select bool_and(user_id = '00000000-0000-4000-8000-0000000000a1') from runningbom_private.push_outbox where topic = 'dong_meetup'),
                     '8 내 동네 새 정모: A 의 기기 2개만(막은 B · 연 C · 안 고른 D 제외)');
  perform pg_temp.ok((select bool_and(url = '/meet/?m=' || pg_temp.get('M1') and title = '우리 동네 새 정모') from runningbom_private.push_outbox where topic = 'dong_meetup'), '8 주소 = 사이트 안');
  perform pg_temp.ok(runningbom_private.push_enqueue_dong_meetup((pg_temp.get('M1'))::uuid) = 0, '8 같은 정모 두 번 → 0(한 번만)');
end $$;
-- A 참석 → 정모 전날(이틀 뒤 시각으로 부름): A 의 기기 2개(B 는 참석 안 함)
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
select public.join_meetup((pg_temp.get('M1'))::uuid);
reset role;
do $$ declare n integer; begin
  n := runningbom_private.push_enqueue_meetup_eve(now() + interval '2 days');
  perform pg_temp.ok(n = 2 and (select bool_and(user_id = '00000000-0000-4000-8000-0000000000a1' and title = '내일 정모'
                                       and send_after = greatest(now() + interval '2 days', ((((now() + interval '2 days') at time zone 'Asia/Seoul')::date) + time '19:00') at time zone 'Asia/Seoul'))
                                  from runningbom_private.push_outbox where topic = 'meetup_eve'), '8 정모 전날: 참석자 A 기기 2줄 · 전날 19시 · 연 C(안 고름) 없음');
  perform pg_temp.ok(runningbom_private.push_enqueue_meetup_eve(now() + interval '2 days') = 0 and runningbom_private.push_enqueue_meetup_eve(now()) = 0,
                     '8 두 번 → 0 · 다른 날 → 0');
  -- 대회 접수 시작: 내 대회에서 알림 켠 A 만
  insert into public.my_races(user_id, race_id, alert) values ('00000000-0000-4000-8000-0000000000a1', 'qa-seoul-run-2027', true),
                                                         ('00000000-0000-4000-8000-0000000000b1', 'qa-seoul-run-2027', false);
  n := runningbom_private.push_enqueue_race_open('qa-seoul-run-2027', '서울 시험 마라톤');
  perform pg_temp.ok(n = 2 and (select bool_and(url = '/races/qa-seoul-run-2027/' and user_id = '00000000-0000-4000-8000-0000000000a1') from runningbom_private.push_outbox where topic = 'race_open'),
                     '8 대회 접수: 알림 켠 A 기기 2개(알림 끈 B 없음)');
  perform pg_temp.ok(runningbom_private.push_enqueue_race_open('Bad Id', 'x') = 0 and runningbom_private.push_enqueue_race_open('qa-seoul-run-2027', ' ') = 0, '8 대회 id · 제목 틀리면 0');
  -- 좋은 시간: 마포구 · 고른 사람(A · C) · C 시각 빈 값 = 07시
  update runningbom_private.notify_prefs set good_time_hour = 6 where user_id = '00000000-0000-4000-8000-0000000000a1';
  n := runningbom_private.push_enqueue_good_time('서울 마포구', (now() at time zone 'Asia/Seoul')::date + 1, '내일 06시 맑음 3℃');
  perform pg_temp.ok(n = 3, '8 좋은 시간: A 2 + C 1 = ' || n);
  perform pg_temp.ok((select send_after from runningbom_private.push_outbox where topic = 'good_time' and user_id = '00000000-0000-4000-8000-0000000000c1')
                       = ((((now() at time zone 'Asia/Seoul')::date + 1) + time '07:00') at time zone 'Asia/Seoul')
                     and (select bool_and(send_after = ((((now() at time zone 'Asia/Seoul')::date + 1) + time '06:00') at time zone 'Asia/Seoul'))
                            from runningbom_private.push_outbox where topic = 'good_time' and user_id = '00000000-0000-4000-8000-0000000000a1'),
                     '8 좋은 시간: 고른 시각(A 06시) · 빈 값 07시(C)');
  perform pg_temp.ok(runningbom_private.push_enqueue_good_time('부산 해운대구', current_date, '맑음') = 0, '8 다른 동네 0');
  -- 프리미엄 오픈: 손님 구독(guest_topics) + 고른 회원(A)
  n := runningbom_private.push_enqueue_premium_open();
  perform pg_temp.ok(n = (select count(*) from runningbom_private.push_subscriptions s where 'premium_open' = any(s.guest_topics) or s.user_id = '00000000-0000-4000-8000-0000000000a1'),
                     '8 프리미엄 오픈: 손님 + 고른 회원 = ' || n);
  perform pg_temp.ok(runningbom_private.push_enqueue_premium_open() = 0, '8 프리미엄 오픈 한 번만');
  perform pg_temp.expect_error($q$select runningbom_private.push_enqueue('premium_open', 'evil', '시험', '', 'https://evil.example.com/')$q$, '23514');
  perform pg_temp.expect_error($q$select runningbom_private.push_enqueue('premium_open', 'evil2', '시험', '', '//evil.example.com/')$q$, '23514');
  perform pg_temp.ok(runningbom_private.push_enqueue('unknown_topic', 'x', '시험') = 0, '8 모르는 알림 종류 0');
  -- 끊긴 구독은 빼고 쌓음
  update runningbom_private.push_subscriptions set disabled_at = now() where endpoint = pg_temp.ep('a1');
  perform pg_temp.ok(runningbom_private.push_enqueue('race_open', 'race-open:qa2', '시험', '', '/races/', array['00000000-0000-4000-8000-0000000000a1'::uuid]) = 1, '8 끊긴 기기 빼고 1');
end $$;
-- 스위치 끄면 다시 0
update public.feature_flags set enabled = false where key = 'notify.web_push_enqueue';
do $$ begin
  perform pg_temp.ok(runningbom_private.push_enqueue_race_open('qa-seoul-run-2028', '다른 대회') = 0, '8 다시 끄면 0');
end $$;

-- ===== 9. 정리(꺼진 채로) =====
update runningbom_private.push_outbox set sent_at = now() - interval '10 days' where topic = 'race_open';
update runningbom_private.push_subscriptions set last_seen_at = now() - interval '40 days', fail_count = 5 where endpoint = pg_temp.ep('r1');
do $$ declare j jsonb; n_out integer; n_sub integer; begin
  select count(*) into n_out from runningbom_private.push_outbox;
  select count(*) into n_sub from runningbom_private.push_subscriptions;
  perform pg_temp.ok(runningbom_private.push_cleanup(now(), false) = '{"skipped":"flag_off"}'::jsonb, '9 꺼짐 → 아무것도 안 함');
  update public.feature_flags set enabled = true where key = 'notify.web_push_cleanup';
  perform pg_temp.ok(runningbom_private.push_cleanup(now(), false) = '{"skipped":"days_unset"}'::jsonb, '9 켜도 기간 빈 값 → 안 지움');
  update public.feature_flags set payload = payload || '{"outbox_days":6,"stale_days":29,"fail_limit":2}' where key = 'notify.web_push_cleanup';
  perform pg_temp.ok(runningbom_private.push_cleanup(now(), false) = '{"skipped":"days_unset"}'::jsonb, '9 경계: 6일 · 29일 · 2번은 무시');
  update public.feature_flags set payload = payload || '{"outbox_days":7,"stale_days":30,"fail_limit":3}' where key = 'notify.web_push_cleanup';
  j := runningbom_private.push_cleanup(now(), true);
  perform pg_temp.ok((j->>'outbox')::integer = 3 and (j->>'subscriptions')::integer = 1 and (j->>'dry_run')::boolean
                     and (select count(*) from runningbom_private.push_outbox) = n_out and (select count(*) from runningbom_private.push_subscriptions) = n_sub,
                     '9 셀 뿐(dry run): 보낸 줄 3 · 구독 1 · 안 지움');
  j := runningbom_private.push_cleanup(now(), false);
  perform pg_temp.ok(pg_temp.outbox('race_open') = 0 and (select count(*) from runningbom_private.push_subscriptions) = n_sub - 1
                     and not exists (select 1 from runningbom_private.push_subscriptions where endpoint = pg_temp.ep('r1'))
                     and pg_temp.outbox('meetup_eve') = 2, '9 지움: 7일 지난 보낸 줄 · 30일 안 쓴(5번 실패) 구독 · 안 보낸 줄은 남음');
  update public.feature_flags set enabled = false where key = 'notify.web_push_cleanup';
end $$;

-- ===== 12. 앱 기기(안드로이드 로봄 앱 · FCM 토큰) — 고르기는 웹과 같은 표 · 보낼 줄은 channel 로 =====
select pg_temp.login(''); set local role anon;
do $$ begin
  perform pg_temp.expect_error(format('select public.app_push_register(%L)', pg_temp.tok('g')), '42501');
  perform pg_temp.expect_error(format('select public.app_push_unregister(%L)', pg_temp.tok('g')), '42501');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ declare j jsonb; i integer; begin
  perform pg_temp.expect_error(format('select public.app_push_register(%L)', 'qa:' || repeat('x', 96)), 'APP_PUSH_INVALID');          -- 99자
  perform pg_temp.expect_error(format('select public.app_push_register(%L)', pg_temp.tok('b') || ' x'), 'APP_PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.app_push_register(%L)', 'qa/' || repeat('x', 120)), 'APP_PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.app_push_register(%L, %L)', pg_temp.tok('b'), 'ios'), 'APP_PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.app_push_register(%L, %L, %L)', pg_temp.tok('b'), 'android', '1.0 beta'), 'APP_PUSH_INVALID');
  perform pg_temp.expect_error(format('select public.app_push_register(%L, p_topics => array[%L])', pg_temp.tok('b'), 'lottery'), 'PUSH_TOPIC');
  j := public.app_push_register(pg_temp.tok('b'), 'android', '0.24.0', array['race_open', 'meetup_eve', 'meetup_eve']);
  perform pg_temp.ok(j = '{"registered":true,"topics":["meetup_eve","race_open"]}'::jsonb, '12 앱 등록 · 고르기 = 웹과 같은 표 ' || j::text);
  perform pg_temp.ok((public.get_notify_prefs()->'prefs'->>'dong_meetup')::boolean is false, '12 앱에서 고른 대로(웹 고르기도 같이 바뀜)');
  j := public.app_push_register('qa:' || repeat('y', 97));                                                                        -- 정확히 100자
  perform pg_temp.ok((j->>'registered')::boolean and (public.get_notify_prefs()->>'app_devices')::integer = 2, '12 경계 100자 · 고르기 그대로 · 앱 기기 2');
  perform public.app_push_register(pg_temp.tok('b'), 'android', '0.24.1');
  perform pg_temp.ok((public.get_notify_prefs()->>'app_devices')::integer = 2, '12 같은 토큰 다시 = 고쳐 씀(늘지 않음)');
  for i in 3..10 loop perform public.app_push_register(pg_temp.tok('b' || i)); end loop;
  perform pg_temp.expect_error(format('select public.app_push_register(%L)', pg_temp.tok('b11')), 'PUSH_LIMIT');
end $$;
reset role;
-- 다른 회원 C: 같은 기기(토큰)에서 로그인하면 C 로 옮겨짐 · B 는 C 기기를 못 지움
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ begin
  perform public.app_push_register(pg_temp.tok('b10'));
  perform pg_temp.ok((public.get_notify_prefs()->>'app_devices')::integer = 1, '12 C: 옮겨 온 기기 1');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000b1'); set local role authenticated;
do $$ begin
  perform pg_temp.ok(not public.app_push_unregister(pg_temp.tok('b10')), '12 B 는 C 기기를 못 지움');
  perform pg_temp.ok((public.get_notify_prefs()->>'app_devices')::integer = 9, '12 B: 9대');
end $$;
reset role;
select pg_temp.login('00000000-0000-4000-8000-0000000000a1'); set local role authenticated;
select public.app_push_register(pg_temp.tok('a'));
reset role;
-- 쌓기: 웹 꺼짐 · 앱 켜짐 → 앱 줄만 / 둘 다 켜짐 → 둘 다 / 고르기 끄면 둘 다 0
do $$ declare n integer; v_web integer; begin
  perform pg_temp.ok(runningbom_private.push_enqueue('race_open', 'app-qa0', '시험', '', '/races/', array['00000000-0000-4000-8000-0000000000b1'::uuid]) = 0, '12 둘 다 꺼짐 → 0');
  update public.feature_flags set enabled = true where key = 'notify.app_push_enqueue';
  n := runningbom_private.push_enqueue('race_open', 'app-qa1', '시험', '', '/races/', array['00000000-0000-4000-8000-0000000000b1'::uuid]);
  perform pg_temp.ok(n = 9 and (select bool_and(channel = 'app' and app_device_id is not null and subscription_id is null) from runningbom_private.push_outbox where dedupe_key = 'app-qa1'),
                     '12 앱만 켬: B 앱 9줄(웹 줄 없음) = ' || n);
  perform pg_temp.ok(runningbom_private.push_enqueue('race_open', 'app-qa1', '시험', '', '/races/', array['00000000-0000-4000-8000-0000000000b1'::uuid]) = 0, '12 같은 줄 두 번 → 0');
  update public.feature_flags set enabled = true where key = 'notify.web_push_enqueue';
  select count(*) into v_web from runningbom_private.push_subscriptions where user_id = '00000000-0000-4000-8000-0000000000b1' and disabled_at is null;
  n := runningbom_private.push_enqueue('meetup_eve', 'app-qa2', '시험', '', '/', array['00000000-0000-4000-8000-0000000000b1'::uuid]);
  perform pg_temp.ok(v_web > 0 and n = v_web + 9
                     and (select count(*) from runningbom_private.push_outbox where dedupe_key = 'app-qa2' and channel = 'web') = v_web, '12 둘 다 켬: 웹 ' || v_web || ' + 앱 9');
  perform pg_temp.ok(runningbom_private.push_enqueue('dong_meetup', 'app-qa3', '시험', '', '/', array['00000000-0000-4000-8000-0000000000b1'::uuid]) = 0, '12 안 고른 알림(동네)은 웹 · 앱 둘 다 0');
  n := runningbom_private.push_enqueue_premium_open('앱 시험 오픈');
  perform pg_temp.ok((select count(*) from runningbom_private.push_outbox where topic = 'premium_open' and channel = 'app') = 1
                     and (select bool_and(user_id = '00000000-0000-4000-8000-0000000000a1') from runningbom_private.push_outbox where topic = 'premium_open' and channel = 'app'),
                     '12 프리미엄 오픈: 고른 A 의 앱 기기 1 · 안 고른 B 앱 기기 0 · 웹은 이미 보낸 줄이라 0');
  update runningbom_private.app_push_devices set disabled_at = now() where token = pg_temp.tok('b3');
  n := runningbom_private.push_enqueue('race_open', 'app-qa4', '시험', '', '/', array['00000000-0000-4000-8000-0000000000b1'::uuid]);
  perform pg_temp.ok(n = v_web + 8 and (select count(*) from runningbom_private.push_outbox where dedupe_key = 'app-qa4' and channel = 'app') = 8, '12 끊긴 앱 기기 빼고 앱 8 + 웹 ' || v_web);
  update public.feature_flags set enabled = false where key in ('notify.app_push_enqueue', 'notify.web_push_enqueue');
  perform pg_temp.ok(runningbom_private.push_enqueue_race_open('qa-seoul-run-2029', '또 다른 대회') = 0, '12 다시 끄면 0');
  perform pg_temp.expect_error($q$insert into runningbom_private.push_outbox(channel, subscription_id, topic, dedupe_key, title)
                                  select 'app', id, 'premium_open', 'bad', '시험' from runningbom_private.push_subscriptions limit 1$q$, '23514');
  perform pg_temp.expect_error($q$insert into runningbom_private.push_outbox(channel, topic, dedupe_key, title) values ('web', 'premium_open', 'bad2', '시험')$q$, '23514');
end $$;
-- 정리(앱 기기도 같은 기준): 5번 실패한 기기 하나
update runningbom_private.app_push_devices set fail_count = 5 where token = pg_temp.tok('b4');
do $$ declare j jsonb; begin
  update public.feature_flags set enabled = true, payload = payload || '{"outbox_days":null,"stale_days":null,"fail_limit":3}' where key = 'notify.web_push_cleanup';
  j := runningbom_private.push_cleanup(now(), true);
  perform pg_temp.ok((j->>'app_devices')::integer = 1 and (j->>'dry_run')::boolean, '12 정리 셀 뿐: 앱 기기 1 ' || j::text);
  j := runningbom_private.push_cleanup(now(), false);
  perform pg_temp.ok(not exists (select 1 from runningbom_private.app_push_devices where token = pg_temp.tok('b4')), '12 정리: 실패 기기 지움');
  update public.feature_flags set enabled = false where key = 'notify.web_push_cleanup';
end $$;
select pg_temp.login('00000000-0000-4000-8000-0000000000c1'); set local role authenticated;
do $$ declare gone boolean; begin
  gone := public.app_push_unregister(pg_temp.tok('b10'));
  perform pg_temp.ok(gone and (public.get_notify_prefs()->>'app_devices')::integer = 0, '12 C 해지 → 0');
end $$;
reset role;

-- ===== 10. 권한 =====
do $$ declare f text; begin
  foreach f in array array['public.push_subscribe(text,text,text,text[],text)', 'public.push_unsubscribe(text,text)'] loop
    perform pg_temp.ok(has_function_privilege('anon', f, 'execute') and has_function_privilege('authenticated', f, 'execute'), '10 손님 · 회원 ' || f);
  end loop;
  foreach f in array array['public.get_notify_prefs(text)', 'public.set_notify_prefs(boolean,boolean,boolean,boolean,boolean,integer)',
                           'public.get_feed_prefs()', 'public.set_feed_prefs(boolean,text)', 'public.list_feed2(text,text,timestamptz,uuid,integer)',
                           'public.attach_feed_photo(uuid,text,integer,integer,integer,text)', 'public.remove_feed_photo(uuid)',
                           'public.app_push_register(text,text,text,text[])', 'public.app_push_unregister(text)'] loop
    perform pg_temp.ok(not has_function_privilege('anon', f, 'execute') and has_function_privilege('authenticated', f, 'execute'), '10 회원만 ' || f);
  end loop;
  foreach f in array array['runningbom_private.push_enqueue(text,text,text,text,text,uuid[],timestamptz)', 'runningbom_private.push_enqueue_meetup_eve(timestamptz)',
                           'runningbom_private.push_enqueue_dong_meetup(uuid)', 'runningbom_private.push_enqueue_race_open(text,text,text)',
                           'runningbom_private.push_enqueue_good_time(text,date,text,text)', 'runningbom_private.push_enqueue_premium_open(text,text)',
                           'runningbom_private.push_cleanup(timestamptz,boolean)', 'runningbom_private.push_on_meetup_insert()', 'runningbom_private.notify_prefs_json(uuid)',
                           'runningbom_private.push_endpoint_ok(text)', 'runningbom_private.push_any_on()', 'runningbom_private.feed_auto_post_activity()', 'runningbom_private.feed_auto_post_body(text,numeric,integer)'] loop
    perform pg_temp.ok(not has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute'), '10 밖에서 못 부름 ' || f);
  end loop;
  foreach f in array array['runningbom_private.push_subscriptions', 'runningbom_private.app_push_devices', 'runningbom_private.notify_prefs', 'runningbom_private.push_outbox', 'public.feed_prefs'] loop
    perform pg_temp.ok(not has_table_privilege('anon', f, 'select') and not has_table_privilege('authenticated', f, 'select')
                       and not has_table_privilege('authenticated', f, 'insert') and not has_table_privilege('authenticated', f, 'update')
                       and (select relrowsecurity from pg_class where oid = f::regclass), '10 표 직접 읽기·쓰기 없음 · RLS 켬 ' || f);
  end loop;
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.proname in ('push_subscribe', 'get_notify_prefs', 'push_unsubscribe', 'set_notify_prefs')
                                   and (pg_get_function_result(p.oid) ilike '%auth_key%' or pg_get_function_result(p.oid) ilike '%p256dh%')),
                     '10 구독 키를 돌려주는 함수 없음');
end $$;

-- ===== 11. 탈퇴(계정 지움) → 구독 · 앱 기기 · 고르기 · 보낼 줄 · 피드 설정 같이 지워짐 =====
delete from auth.users where id = '00000000-0000-4000-8000-0000000000a1';
do $$ begin
  perform pg_temp.ok(not exists (select 1 from runningbom_private.push_subscriptions where user_id = '00000000-0000-4000-8000-0000000000a1')
                     and not exists (select 1 from runningbom_private.notify_prefs where user_id = '00000000-0000-4000-8000-0000000000a1')
                     and not exists (select 1 from runningbom_private.app_push_devices where user_id = '00000000-0000-4000-8000-0000000000a1')
                     and not exists (select 1 from runningbom_private.push_outbox where user_id = '00000000-0000-4000-8000-0000000000a1')
                     and not exists (select 1 from public.feed_prefs where user_id = '00000000-0000-4000-8000-0000000000a1'), '11 탈퇴하면 같이 지워짐(앱 기기 포함)');
end $$;

do $$ begin raise notice 'ALL PASS — v2s feed2 · web push · app push'; end $$;
rollback;
