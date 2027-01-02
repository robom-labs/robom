-- 막는 말, 집 이름, 신고 다시 세기, 정모 신고, 바뀐 장소 이름. 다 되돌림.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$ begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if; raise notice 'PASS: %', p_name; end $$;
create function pg_temp.u(k int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000e5' || lpad(k::text, 2, '0'))::uuid $$;
create function pg_temp.as_user(k int) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', pg_temp.u(k)::text, true); perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(k), 'role', 'authenticated')::text, true); end $$;
create function pg_temp.try(p_sql text) returns text language plpgsql as $$ begin execute p_sql; return 'ok'; exception when others then return sqlerrm; end $$;

create function pg_temp.sees(k int, p_id uuid) returns boolean language plpgsql as $$ declare r boolean; begin
  perform pg_temp.as_user(k); set local role authenticated; r := exists (select 1 from public.meetups where id = p_id); reset role; return r; end $$;
create function pg_temp.lists(k int, p_id uuid) returns boolean language plpgsql as $$ declare r boolean; begin
  perform pg_temp.as_user(k); set local role authenticated; r := exists (select 1 from public.list_meetups_in(array(select code from public.regions where code like '서울 %' limit 30)) where id = p_id); reset role; return r; end $$;

-- 1. 목록: 사이트 시험과 같은 말
do $$ declare t text; begin
  foreach t in array array[E'씨발', E'아 씨발 힘들어', E'씨발놈아', E'씨.발', E'씨1발', E'씨\u200b발', E'시발', E'아시발 비 온다', E'개시발', E'진짜 시발', E'씨팔', E'시팔', E'ㅅㅂ', E'ㅆㅂ 뭐야', E'ㅄ', E'병신', E'이 병신아', E'개병신', E'븅신', E'좆같네', E'썅', E'지랄하네', E'니미럴', E'엠창', E'느금마', E'창녀', E'미친놈', E'미친 년', E'존나 빨라', E'개존나', E'염병하네', E'개새끼', E'개 새끼야', E'이 새끼 봐라', E'저새끼', E'애새끼', E'섹스', E'FUCK you', E'fuuuck', E'bullshit', E'Shit', E'bitch', E'porn', E'sex'] loop if not runningbom_private.bad_word_base(t) then raise exception 'FAIL: 막혀야 함 %', t; end if; end loop;
  foreach t in array array[E'다시 발목이 아파요', E'다시발목', E'새끼발가락에 물집', E'이 새끼발가락이 아파요', E'새끼 발톱이 빠졌어요', E'해 보지 마세요', E'뛰어 보지 않을래요', E'아직 자지 마요', E'씨 발 냄새 말고 날씨 발표', E'날씨, 발목 다 좋아요', E'민수씨발목 괜찮아요?', E'김 대리님 씨 발 사이즈', E'아저씨발이 아파요', E'솜씨발휘', E'3시 발산역 앞', E'3시발산역', E'7시 발대식', E'오전 일곱시·발산역', E'출시발표', E'개시발표', E'다시 발바닥 스트레칭', E'시발점은 여의도', E'시발역에서 만나요', E'시발 열차 타요', E'1시 팔당대교', E'시 팔당', E'팔꿈치', E'번개 새벽 러닝', E'번개새벽런', E'무지개 새 신발', E'전염병 조심', E'질병신고', E'발병 신경 쓰여요', E'병신년 대회', E'이쪽 존 나눠서 뛰어요', E'존2로 나가요', E'에섹스', E'서섹스 마라톤', E'섹스폰 공연', E'shiitake', E'shitake', E'unisex 티', E'Essex 10K', E'느금 말고 지금', E'새끼 고양이 봤어요', E'저 새끼 강아지 귀여워', E'새끼줄', E'미친년도 기록', E'아미친구들', E'인터벌 400m 8개', E'빌드업 10km 5:30', E'카본화 신어요', E'젖산 역치', E'VO2max 훈련', E'파틀렉', E'신시도', E'시흥시 발안', E'안양시 팔달', E'수원시 팔달구', E'하남시 팔당', E'창녕군', E'보지도 못한 길', E'발산역', E'병점역', E'신도림', E'좌천역', E'개봉역', E'시청역', E'씨사이드파크', E'씨티병원 앞', E'소요산', E'염창역', E'염전 해안길', E'이병신', E'김시발우', E'박새끼리', E'조나단', E'전나영', E'지란', E'나미', E'이미친', E'강아지', E'병선', E'창녕 조씨', E'김씨 발 치수'] loop if runningbom_private.bad_word_base(t) then raise exception 'FAIL: 멀쩡한 말이 막힘 %', t; end if; end loop;
  perform pg_temp.ok(not runningbom_private.bad_word_base(null) and not runningbom_private.bad_word_base(''), '막을 말은 막고 멀쩡한 말은 지나감');
  foreach t in array array['우리 집', '우리집', '우리집 앞', '저희 집 근처', '내 자취방', '제 원룸', '친구 집', '친구네 집', '여자친구 집', '방장님 집', '집 앞', '집', '자취방', '우리 빌라 앞', '울 집에서', '제 방', '우리 아파트 주차장'] loop
    if not runningbom_private.place_is_home(t) then raise exception 'FAIL: 집 이름이 지나감 %', t; end if; end loop;
  foreach t in array array['집결지', '우리 집결지', '꽃집 앞', '우리 꽃집 앞', '우리집식당', '우리집밥 앞', '할매네집', '전주집 앞', '빵집 옆', '시내 집결지', '경제 집회장', '잠실 롯데 앞', '집현전로 입구', '아파트 앞 공원', '래미안아파트 정문', '오피스텔 앞 광장', '여의도한강공원 물빛광장', '서울숲 방문자센터', '우리은행 앞', '내방역 3번 출구', '제방길 입구', '우리 동네 공원', '친구공원', '제집행정원', '방배역', '숙소 앞 해변', '집 앞 공원'] loop
    if runningbom_private.place_is_home(t) then raise exception 'FAIL: 멀쩡한 곳이 막힘 %', t; end if; end loop;
  perform pg_temp.ok(true, '집이라고 적은 이름만 막힘');
end $$;

insert into auth.users(id, email, email_confirmed_at) select pg_temp.u(i), 'wr' || i || '@example.invalid', now() from generate_series(1, 9) i;
insert into public.member_handles(user_id, handle) select pg_temp.u(i), 'wr_' || i from generate_series(1, 9) i on conflict do nothing;
insert into public.profiles(user_id, nickname, region_code) select pg_temp.u(i), '말시험' || i, '서울 마포구' from generate_series(1, 9) i;
insert into public.profile_private(user_id, birth_year) select pg_temp.u(i), 1990 from generate_series(1, 9) i on conflict (user_id) do update set birth_year = 1990;
insert into public.user_consents(user_id, consent_type, consent_version, action) select pg_temp.u(i), 'COMMUNITY_RULES', '2026-10-18', 'ACCEPTED' from generate_series(1, 9) i;
insert into runningbom_private.admin_users(user_id, role) values (pg_temp.u(9), 'owner');
insert into public.chat_rooms(id, title, kind, is_official, status, owner_id, member_count, room_type) values ('c-wr', '말시험방', 'crew', false, 'open', pg_temp.u(1), 8, 'crew');
insert into public.chat_members(room_id, user_id, role) select 'c-wr', pg_temp.u(i), case i when 1 then 'leader' else 'member' end from generate_series(1, 8) i;

-- 2. 톡
do $$ declare v uuid; begin
  perform pg_temp.as_user(2);
  perform pg_temp.ok(pg_temp.try($q$select public.send_chat('c-wr', '씨발 뭐야')$q$) = 'BANNED_WORD', '톡: 막는 말은 안 보내짐');
  perform pg_temp.ok(pg_temp.try($q$select public.send_chat('c-wr', '다시 발목이 아파요')$q$) = 'ok', '톡: 멀쩡한 말은 보내짐');
  perform pg_temp.ok(not exists (select 1 from public.chat_messages where room_id = 'c-wr' and body like '씨발%'), '톡: 막힌 말은 안 남음');
  update public.feature_flags set enabled = true where key = 'talk.word_filter_off';
  perform pg_temp.ok(pg_temp.try($q$select public.send_chat('c-wr', '병신')$q$) = 'ok', '멈춤 스위치를 켜면 막지 않음');
  update public.feature_flags set enabled = false where key = 'talk.word_filter_off';
  perform pg_temp.ok(exists (select 1 from public.chat_messages where room_id = 'c-wr' and body = '병신'), '옛 글은 다시 막아도 그대로');
  insert into runningbom_private.board_banned_words(word) values ('공짜신발') on conflict do nothing;
  perform pg_temp.as_user(3);
  perform pg_temp.ok(pg_temp.try($q$select public.send_chat('c-wr', '공짜신발 드려요')$q$) = 'BANNED_WORD', '운영자가 더한 말도 톡에서 막힘');
  perform pg_temp.ok(runningbom_private.board_has_banned('개새끼') and runningbom_private.board_has_banned('공짜 신발') and not runningbom_private.board_has_banned('새끼발가락'), '게시판도 같은 목록');
end $$;

do $$ begin
  perform pg_temp.ok(pg_temp.try($q$update public.chat_rooms set title = '병신 모임' where id = 'c-wr'$q$) = 'BANNED_WORD' and pg_temp.try($q$update public.chat_rooms set rules = '지랄 금지' where id = 'c-wr'$q$) = 'BANNED_WORD', '톡방 이름과 규칙');
  perform pg_temp.ok(pg_temp.try($q$update public.chat_rooms set title = '번개 새벽 러닝' where id = 'c-wr'$q$) = 'ok', '멀쩡한 톡방 이름');
end $$;

-- 3. 정모
create temp table mt(k text, id uuid);
do $$ declare r jsonb; j jsonb; begin
  update public.feature_flags set enabled = true where key = 'meet.pin_anywhere';
  perform pg_temp.as_user(4);
  j := jsonb_build_object('pin', jsonb_build_object('lat', 37.55, 'lon', 126.9, 'label', '집결지 앞'), 'starts_at', ((now() at time zone 'Asia/Seoul')::date + 2 + time '12:00') at time zone 'Asia/Seoul', 'title', '저녁 러닝', 'capacity', 8, 'min_members', 3);
  perform pg_temp.ok(pg_temp.try(format('select public.create_meetup_at(%L)', j || '{"title":"개새끼 러닝"}')) = 'BANNED_WORD', '정모 이름');
  perform pg_temp.ok(pg_temp.try(format('select public.create_meetup_at(%L)', j || '{"description":"늦으면 지랄함"}')) = 'BANNED_WORD', '정모 소개');
  perform pg_temp.ok(pg_temp.try(format('select public.create_meetup_at(%L)', jsonb_set(j, '{pin,label}', '"우리 집 앞"'))) = 'PIN_LABEL_PRIVATE', '집이라고 적은 장소');
  perform pg_temp.ok(pg_temp.try(format('select public.create_meetup_at(%L)', jsonb_set(j, '{pin,hint}', '"제 자취방 앞"'))) = 'PIN_HINT_PRIVATE', '집이라고 적은 눈에 띄는 것');
  r := public.create_meetup_at(j); insert into mt values ('a', (r ->> 'meetup_id')::uuid);
  perform pg_temp.ok((select pin_label from public.meetups where id = (select id from mt where k = 'a')) = '집결지 앞', '멀쩡한 이름은 열림');
  perform pg_temp.ok(pg_temp.try(format('update public.meetups set title = %L where id = %L', '씨발 러닝', (select id from mt where k = 'a'))) = 'BANNED_WORD', '고칠 때도 막힘');
end $$;

-- 4. 정모 신고
do $$ declare m uuid := (select id from mt where k = 'a'); s text := format('select public.report_meetup(%L, ''장소가 이상해요'')', m); begin
  perform pg_temp.as_user(8); perform public.join_meetup(m);
  perform pg_temp.as_user(4); perform pg_temp.ok(pg_temp.try(s) = 'REPORT_NOT_ALLOWED', '내 정모는 신고 못 함');
  perform pg_temp.as_user(5); perform pg_temp.ok(pg_temp.try(s) = 'ok', '정모 신고');
  perform pg_temp.ok(pg_temp.try(s) = 'REPORT_ALREADY_OPEN', '한 사람은 한 번');
  perform pg_temp.ok((select priority = 70 and reason like '정모 신고 · 장소가%' from runningbom_private.review_queue where target_type = 'MEETUP' and target_id = m), '운영자 신고함에 위쪽으로');
  perform pg_temp.ok(pg_temp.try(format('select public.cancel_meetup_report(%L)', m)) = 'ok', '정모 신고 취소');
  perform pg_temp.ok(not exists (select 1 from runningbom_private.review_queue where target_type = 'MEETUP' and target_id = m), '취소하면 신고함에서도 거둠');
  perform pg_temp.ok(pg_temp.try(format('select public.cancel_meetup_report(%L)', m)) = 'REPORT_NOT_FOUND', '두 번은 취소 못 함');
  perform pg_temp.ok(pg_temp.try(s) = 'ok', '취소한 뒤 다시 신고');
  perform pg_temp.as_user(6); perform pg_temp.try(s);
  perform pg_temp.ok(pg_temp.sees(2, m) and pg_temp.lists(2, m), '둘까지는 그대로 보임');
  perform pg_temp.as_user(7); perform pg_temp.try(s);
  perform pg_temp.ok(not pg_temp.sees(2, m) and not pg_temp.lists(2, m), '셋이면 목록에서 내려감');
  perform pg_temp.as_user(7);
  perform pg_temp.try(format('select public.cancel_meetup_report(%L)', m));
  perform pg_temp.ok((select priority = 70 and reason like '정모 신고 · %' from runningbom_private.review_queue where target_type = 'MEETUP' and target_id = m), '셋 가운데 하나가 취소하면 아래로');
  perform pg_temp.ok(pg_temp.sees(2, m), '셋보다 적어지면 다시 보임'); perform pg_temp.as_user(7);
  perform pg_temp.try(s);
  perform pg_temp.ok((select priority = 95 and reason like '정모 신고 3명%' from runningbom_private.review_queue where target_type = 'MEETUP' and target_id = m), '세 사람이면 맨 위');
  perform pg_temp.ok((select status in ('recruiting', 'confirmed') from public.meetups where id = m), '정모는 저절로 안 없어짐');
  perform pg_temp.ok(pg_temp.sees(4, m) and pg_temp.sees(8, m) and pg_temp.sees(9, m), '연 사람, 참석한 사람, 운영자에게는 보임');
  perform pg_temp.ok((select status = 'going' from public.meetup_members where meetup_id = m and user_id = pg_temp.u(8)), '참석은 그대로');
  perform pg_temp.as_user(2); perform pg_temp.ok(pg_temp.try(format('select public.join_meetup(%L)', m)) = 'MEETUP_NOT_OPEN', '새 참석은 멈춤');
  perform pg_temp.ok(not exists (select 1 from public.my_held_meetups()), '남은 멈춘 정모를 모름');
  perform pg_temp.as_user(4); perform pg_temp.ok((select count(*) = 1 from public.my_held_meetups() x where x.meetup_id = m and x.state = 'CHECKING'), '연 사람은 앎(확인하는 중)');
  perform pg_temp.as_user(9);
  perform pg_temp.ok((select report_count >= 3 and target_nickname = '말시험4' from public.admin_report_queue() where target_type = 'MEETUP' and target_id = m), '운영자 목록에 보임');
  perform pg_temp.ok(pg_temp.try(format('select public.admin_decide_report(''MEETUP'', %L, false)', m)) = 'ok', '운영자가 괜찮다고 정함');
  perform pg_temp.ok(not exists (select 1 from public.reports where target_type = 'MEETUP' and target_id = m and status = 'OPEN'), '열린 신고가 닫힘');
  perform pg_temp.ok(pg_temp.sees(2, m) and pg_temp.lists(2, m), '괜찮다고 정하면 다시 목록에'); perform pg_temp.as_user(2); perform pg_temp.ok(pg_temp.try(format('select public.join_meetup(%L)', m)) = 'ok', '다시 참석됨');
  perform pg_temp.as_user(6); perform pg_temp.try(s); perform pg_temp.ok(pg_temp.sees(3, m), '되돌린 뒤 한 명으로는 안 내려감');
  perform pg_temp.as_user(5); perform pg_temp.ok(pg_temp.try(format('select public.cancel_meetup_report(%L)', m)) = 'REPORT_DECIDED', '정해진 뒤에는 취소 못 함');
  perform pg_temp.as_user(2);
  perform pg_temp.ok(pg_temp.try('select public.submit_report(''PROFILE'', ' || quote_literal(pg_temp.u(4)) || ', ''욕설'')') = 'ok', '사람 신고는 전과 같음');
end $$;
do $$ begin perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  perform pg_temp.ok(pg_temp.try(format('select public.report_meetup(%L, ''장소가 이상해요'')', (select id from mt where k = 'a'))) = 'AUTH_REQUIRED', '손님은 신고 못 함');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.report_meetup(uuid,text,text)', 'execute'), '손님은 부를 수도 없음'); end $$;

-- 5. 되돌린 톡은 새 신고만 셈. now()는 한 번에 같은 때라 정한 때와 신고한 때를 손으로 벌림.
do $$ declare v uuid := (select id from public.chat_messages where room_id = 'c-wr' and body = '다시 발목이 아파요'); i int;
begin
  for i in 3..5 loop insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(i), v, '욕설'); end loop;
  perform pg_temp.ok((select status = 'QUARANTINED' from public.chat_messages where id = v), '세 사람이면 가려짐(전과 같음)');
  perform pg_temp.as_user(9); perform public.admin_decide_report('CHAT', v, false);
  perform pg_temp.ok((select status = 'ACTIVE' from public.chat_messages where id = v), '운영자가 되돌림');
  update public.chat_reports set created_at = now() - interval '2 hours' where message_id = v;
  update runningbom_private.report_decisions set decided_at = now() - interval '1 hour' where target_type = 'CHAT' and target_id = v;
  insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(6), v, '욕설');
  insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(7), v, '욕설');
  perform pg_temp.ok((select status = 'ACTIVE' from public.chat_messages where id = v), '되돌린 뒤 한두 명으로는 안 가려짐');
  insert into public.chat_reports(reporter_id, message_id, reason) values (pg_temp.u(8), v, '욕설');
  perform pg_temp.ok((select status = 'QUARANTINED' from public.chat_messages where id = v), '새로 세 사람이면 다시 가려짐');
end $$;

-- 5-2. 글과 댓글도 되돌아옴
do $$ declare v uuid; c uuid; i int; begin
  update public.feature_flags set enabled = true where key = 'board.enabled';
  perform pg_temp.as_user(2); v := (public.create_board_post('잡담', '저녁 러닝 이야기', '오늘 좋았어요') ->> 'id')::uuid; c := (public.add_board_comment(v, '저도요') ->> 'id')::uuid;
  for i in 3..5 loop perform pg_temp.as_user(i); perform public.submit_report('COMMENT', c, '욕설'); perform public.submit_report('POST', v, '욕설'); end loop;
  perform pg_temp.ok((select status = 'QUARANTINED' from public.posts where id = v) and (select status = 'QUARANTINED' from public.comments where id = c), '세 사람이면 글과 댓글이 가려짐');
  perform pg_temp.as_user(9); perform public.admin_decide_report('POST', v, false); perform public.admin_decide_report('COMMENT', c, false);
  perform pg_temp.ok((select status = 'ACTIVE' and comment_count = 1 from public.posts where id = v) and (select status = 'ACTIVE' from public.comments where id = c), '괜찮다고 정하면 다시 보임');
  perform pg_temp.as_user(6); perform public.submit_report('POST', v, '욕설'); perform pg_temp.ok((select status = 'ACTIVE' from public.posts where id = v), '그 뒤 한 명으로는 안 가려짐');
  update public.posts set status = 'REMOVED' where id = v; perform pg_temp.as_user(9); perform public.admin_decide_report('POST', v, false);
  perform pg_temp.ok((select status = 'REMOVED' from public.posts where id = v), '지운 글은 안 살아남');
end $$;

-- 6. 바뀐 장소 이름(알림 종류가 아직 없으면 건너뜀)
do $$ declare m uuid := (select id from mt where k = 'a'); begin
  perform runningbom_private.notify(pg_temp.u(5), 'meetup_changed', m::text, '{"title":"저녁 러닝","what":["place"]}');
  perform pg_temp.ok((select payload ->> 'place' = '집결지 앞' from public.meet_notifications where user_id = pg_temp.u(5) and kind = 'meetup_changed'), '바뀐 알림에 새 장소');
  perform runningbom_private.notify(pg_temp.u(6), 'meetup_changed', m::text, '{"title":"저녁 러닝","what":["time"]}');
  perform pg_temp.ok((select not payload ? 'place' from public.meet_notifications where user_id = pg_temp.u(6) and kind = 'meetup_changed'), '때만 바뀌면 장소는 안 넣음');
exception when check_violation then raise notice 'SKIP: 바뀐 알림은 아직 없음'; end $$;
do $$ begin raise notice 'ALL PASS'; end $$;
-- 7. 운영자가 확정한 정모는 그 뒤의 신고 한 번으로 다시 안 나옴
do $$ declare m uuid := (select id from public.meetups where host_id = pg_temp.u(4) order by created_at limit 1); i int; begin
  update public.reports set status = 'DISMISSED' where target_type = 'MEETUP' and target_id = m;
  foreach i in array array[3, 6, 7] loop perform pg_temp.as_user(i); perform public.report_meetup(m, '이상한 장소'); end loop;
  perform pg_temp.as_user(9); perform public.admin_decide_report('MEETUP', m, true, 'light');
  perform pg_temp.ok(not pg_temp.sees(5, m), '확정해도 내려간 채로');
  perform pg_temp.as_user(4); perform pg_temp.ok((select count(*) = 1 from public.my_held_meetups() x where x.meetup_id = m and x.state = 'CONFIRMED'), '연 사람은 확정된 것을 앎');
  perform pg_temp.as_user(6); perform pg_temp.ok(exists (select 1 from public.my_meetup_reports() x where x.meetup_id = m and x.state = 'done' and x.title is null and x.reason = '이상한 장소'), '신고한 사람: 조치 완료, 못 보는 정모의 이름은 빔');
  perform pg_temp.as_user(3); perform public.report_meetup(m, '이상한 장소'); select count(*) into i from public.my_meetup_reports(); perform public.cancel_meetup_report(m);
  perform pg_temp.ok((select count(*) = i - 1 from public.my_meetup_reports()) and not exists (select 1 from public.my_meetup_reports() x where x.state = 'reviewing'), '취소한 신고는 결과에 안 나옴');
  perform pg_temp.ok((select count(*) >= 1 from runningbom_private.meetup_report_cancels where user_id = pg_temp.u(3)), '취소한 때는 횟수에 셈');
  perform pg_temp.ok(not pg_temp.sees(5, m), '확정한 뒤 한 명이 신고하고 취소해도 내려간 채로');
  perform pg_temp.as_user(9); perform public.admin_decide_report('MEETUP', m, false); perform pg_temp.ok(pg_temp.sees(5, m), '운영자가 마음을 바꾸면 돌아옴');
  perform pg_temp.as_user(5); perform public.report_meetup(m, '이상한 장소'); perform pg_temp.ok(exists (select 1 from public.my_meetup_reports() x where x.state = 'reviewing' and x.title is not null), '신고한 사람: 검토 중, 이름이 보임');
  perform pg_temp.as_user(9); perform public.admin_decide_report('MEETUP', m, false); perform pg_temp.as_user(5); perform pg_temp.ok((select bool_or(x.state = 'kept') and not bool_or(x.state = 'reviewing') from public.my_meetup_reports() x), '신고한 사람: 조치 없음');
  perform pg_temp.as_user(2); perform pg_temp.ok(not exists (select 1 from public.my_meetup_reports()), '남의 신고는 안 나옴');
end $$;

rollback;
