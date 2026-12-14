-- v2s(대개편 v2 · 13 서버 2차 나머지) 피드 2차 바탕 — 더하기만: 달린 기록 붙은 글 · 사진 1장 · 저절로 올리기(기본 꺼짐)
--
-- 이미 있는 것(다시 만들지 않음):
--   · 사진 바탕 20261020120444: 버킷 runningbom-posts(비공개 · 3MB · image/jpeg) · post_media 표(글마다 0~5번 자리 · 2048px · 3MB · 경로 <내 id>/<글 id>/<uuid>.jpg)
--     · 올리기/읽기/지우기 Storage 정책 · 올린 파일이 진짜 있는지 보는 트리거 · public_posts.media(손님 보기).
--   · 달린 기록 붙인 글: ov13 create_feed_post(p_activity_id) 가 거리·시간·페이스를 기록에서 가져옴.
--   · 신고: submit_report('POST'|'COMMENT', …) · 서로 다른 3명이면 자동 가림(quarantine_reported_content). 차단: blocks + can_view_user.
-- 더하는 것:
--   1. posts 새 칸 auto_posted(저절로 올라온 글 표시, 기본 false = 옛 글 그대로).
--   2. 회원 피드 설정 표 feed_prefs(달린 기록 저절로 올리기 · 기본 꺼짐) + get_feed_prefs · set_feed_prefs.
--   3. 저절로 올리기: activities 에 기록이 들어오면(앱 직접 · log_run 둘 다) 스위치 feed.auto_post_runs(기본 꺼짐)와
--      회원 설정이 둘 다 켜져 있을 때만 글 하나. 글쓰기 조건(가입 마무리 · 규칙 동의 · 제재 없음 · 도배 한도)이 안 맞으면 조용히 건너뜀 —
--      기록 저장은 절대 막지 않음(예외를 삼킴).
--   4. 사진 1장: attach_feed_photo(0번 자리 하나만 · 올린 파일 확인) · remove_feed_photo. 옛 post_media 직접 넣기 길(앱)은 그대로.
--   5. list_feed2: list_feed 와 같은 인자·거름 + activity_id · auto_posted · photo · 내가 신고한 글은 내 목록에서 빠짐.
--      옛 list_feed 는 그대로(이름·인자·결과 모양 안 바꿈).
-- 되돌리기: supabase/rollback/20261211100000_v2s_feed2_down.sql
begin;

-- 0. 스위치(기본 꺼짐) -----------------------------------------------------------------------------------
insert into public.feature_flags(key, enabled, payload) values
  ('feed.auto_post_runs', false,
   '{"min_km":1,"max_age_hours":48,"note":"켜면 달린 기록 저절로 올리기를 고른 회원의 새 기록(달리기 · min_km 이상 · max_age_hours 안)이 피드 글이 됨"}')
on conflict (key) do nothing;

-- 1. posts 새 칸 --------------------------------------------------------------------------------------------
alter table public.posts add column if not exists auto_posted boolean not null default false;

-- 2. 회원 피드 설정 -----------------------------------------------------------------------------------------
create table if not exists public.feed_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  auto_post_runs boolean not null default false,
  auto_region text check (auto_region is null or auto_region in ('서울','경기','인천','부산','대구','대전','광주','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주')),
  updated_at timestamptz not null default now()
);
alter table public.feed_prefs enable row level security;
revoke all on public.feed_prefs from public, anon, authenticated;   -- 읽기·쓰기는 아래 함수로만

create or replace function public.get_feed_prefs() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.feed_prefs%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  select * into r from public.feed_prefs where user_id = v_uid;
  return jsonb_build_object('auto_post_runs', coalesce(r.auto_post_runs, false), 'auto_region', r.auto_region,
                            'switch_on', runningbom_private.flag_on('feed.auto_post_runs'));
end $$;
revoke all on function public.get_feed_prefs() from public, anon, authenticated;
grant execute on function public.get_feed_prefs() to authenticated;

-- null = 그대로. p_auto_region '' = 지역 비움.
create or replace function public.set_feed_prefs(p_auto_post_runs boolean default null, p_auto_region text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_region text := nullif(trim(coalesce(p_auto_region, '')), '');
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if v_region is not null and v_region not in ('서울','경기','인천','부산','대구','대전','광주','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주') then
    perform runningbom_private.fail('INVALID_INPUT', '지역 확인');
  end if;
  insert into public.feed_prefs(user_id, auto_post_runs, auto_region)
  values (v_uid, coalesce(p_auto_post_runs, false), v_region)
  on conflict (user_id) do update
    set auto_post_runs = coalesce(p_auto_post_runs, public.feed_prefs.auto_post_runs),
        auto_region = case when p_auto_region is null then public.feed_prefs.auto_region else v_region end,
        updated_at = now();
  return public.get_feed_prefs();
end $$;
revoke all on function public.set_feed_prefs(boolean, text) from public, anon, authenticated;
grant execute on function public.set_feed_prefs(boolean, text) to authenticated;

-- 3. 달린 기록 저절로 올리기(스위치 + 회원 설정 둘 다 켜져야) ------------------------------------------------
-- 글: "달리기 9.0km · 45:00 · 5:00/km"(기록 제목이 있으면 맨 앞). 메모(note)는 개인 글이라 안 씀. 장소·좌표도 안 씀.
create or replace function runningbom_private.feed_auto_post_body(p_title text, p_km numeric, p_sec integer) returns text
language sql immutable set search_path = '' as $$
  select left(concat_ws(' · ',
           coalesce(nullif(trim(p_title), ''), '달리기') || case when p_km is not null then ' ' || to_char(p_km, 'FM990.0') || 'km' else '' end,
           case when p_sec is not null then case when p_sec >= 3600 then (p_sec / 3600)::text || ':' || lpad(((p_sec % 3600) / 60)::text, 2, '0')
                                                  else (p_sec / 60)::text end || ':' || lpad((p_sec % 60)::text, 2, '0') end,
           case when p_km >= 0.1 and p_sec is not null then (round(p_sec / p_km)::integer / 60)::text || ':' || lpad((round(p_sec / p_km)::integer % 60)::text, 2, '0') || '/km' end),
         300)
$$;
revoke all on function runningbom_private.feed_auto_post_body(text, numeric, integer) from public, anon, authenticated;

create or replace function runningbom_private.feed_auto_post_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  f public.feature_flags%rowtype; p public.feed_prefs%rowtype; v_min_km numeric; v_max_h integer; v_km numeric; v_sec integer; n integer;
begin
  select * into f from public.feature_flags where key = 'feed.auto_post_runs';
  if not coalesce(f.enabled, false) or new.kind <> 'run' then return null; end if;
  select * into p from public.feed_prefs where user_id = new.user_id;
  if not coalesce(p.auto_post_runs, false) then return null; end if;
  v_min_km := case when f.payload ->> 'min_km' ~ '^[0-9]{1,3}(\.[0-9]+)?$' then (f.payload ->> 'min_km')::numeric else 1 end;
  v_max_h := case when f.payload ->> 'max_age_hours' ~ '^[0-9]{1,4}$' then (f.payload ->> 'max_age_hours')::integer else 48 end;
  v_km := new.distance_km;
  v_sec := coalesce(new.duration_sec, new.duration_minutes * 60);
  if v_km is null or v_km < v_min_km or v_km > 300 or v_sec is null or v_sec not between 60 and 86400
     or new.completed_at < now() - make_interval(hours => v_max_h) or new.completed_at > now() + interval '10 minutes' then
    return null;                                                   -- 옛 기록 가져오기 · 짧은 기록은 올리지 않음
  end if;
  if new.user_id is distinct from auth.uid() then return null; end if;   -- 본인 요청으로 들어온 기록만(운영 가져오기 · 관리자 넣기 제외)
  if exists (select 1 from public.posts where activity_id = new.id) then return null; end if;
  select count(*) into n from public.posts where author_id = new.user_id and created_at > now() - interval '1 day';
  if n >= 30 then return null; end if;
  begin
    insert into public.posts(author_id, kind, body, visibility, region, run_km, run_sec, run_pace_sec, activity_id, auto_posted)
    values (new.user_id, 'GENERAL', runningbom_private.feed_auto_post_body(new.title, v_km, v_sec), 'PUBLIC', p.auto_region,
            v_km, v_sec, case when v_km >= 0.1 then least(3600, greatest(60, round(v_sec / v_km)::integer)) end, new.id, true);
  exception when others then
    return null;                                                   -- 규칙 동의 전 · 제재 · 도배 한도 · 가입 마무리 전 → 조용히 건너뜀(기록은 그대로 저장)
  end;
  return null;
end $$;
revoke all on function runningbom_private.feed_auto_post_activity() from public, anon, authenticated;
drop trigger if exists zz_feed_auto_post on public.activities;
create trigger zz_feed_auto_post after insert on public.activities
  for each row execute function runningbom_private.feed_auto_post_activity();

-- 4. 사진 1장 ------------------------------------------------------------------------------------------------
-- 쓰는 법(화면): ① create_feed_post → 글 id ② Storage 버킷 runningbom-posts 에 '<내 id>/<글 id>/<새 uuid>.jpg' 로 올림(JPEG · 3MB · 2048px 이하)
--               ③ attach_feed_photo(글 id, 그 경로, 너비, 높이, 바이트, 대체 글). 글을 올린 지 1시간 안 · 글마다 1장.
create or replace function public.attach_feed_photo(
  p_post_id uuid, p_object_path text, p_width integer, p_height integer, p_byte_size integer, p_alt text default ''
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_alt text := trim(coalesce(p_alt, '')); v_id uuid;
begin
  v_uid := runningbom_private.require_feed_writer();
  if p_object_path is null or p_object_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
     or split_part(p_object_path, '/', 1) <> v_uid::text or split_part(p_object_path, '/', 2) <> p_post_id::text
     or p_width is null or p_width not between 1 and 2048 or p_height is null or p_height not between 1 and 2048
     or p_byte_size is null or p_byte_size not between 1 and 3145728 or char_length(v_alt) > 200 then
    perform runningbom_private.fail('FEED_PHOTO_INVALID', '사진 JPEG · 3MB · 2048px 까지');
  end if;
  if not exists (select 1 from public.posts where id = p_post_id and author_id = v_uid and status = 'ACTIVE') then
    perform runningbom_private.fail('NOT_FOUND', '글 없음');
  end if;
  if exists (select 1 from public.posts where id = p_post_id and created_at < now() - interval '1 hour') then
    perform runningbom_private.fail('FEED_PHOTO_LATE', '사진은 글을 올린 뒤 1시간 안에');
  end if;
  if exists (select 1 from public.post_media where post_id = p_post_id) then
    perform runningbom_private.fail('FEED_PHOTO_ONE', '사진은 글마다 1장');
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'runningbom-posts' and o.name = p_object_path
                  and (o.metadata ->> 'size')::bigint = p_byte_size and o.metadata ->> 'mimetype' = 'image/jpeg') then
    perform runningbom_private.fail('FEED_PHOTO_NOT_UPLOADED', '사진 올리기를 다시');
  end if;
  insert into public.post_media(post_id, author_id, object_path, position, width, height, byte_size, alt)
  values (p_post_id, v_uid, p_object_path, 0, p_width, p_height, p_byte_size, v_alt)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'object_path', p_object_path);
end $$;
revoke all on function public.attach_feed_photo(uuid, text, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.attach_feed_photo(uuid, text, integer, integer, integer, text) to authenticated;

-- 사진 떼기(줄만 지움 — Storage 파일은 화면이 runningbom_photo_delete 정책으로 지움). 돌려주는 값: 지운 경로(화면이 파일도 지우게).
create or replace function public.remove_feed_photo(p_post_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_paths text[];
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  with gone as (delete from public.post_media where post_id = p_post_id and author_id = v_uid returning object_path)
  select coalesce(array_agg(object_path), '{}') into v_paths from gone;
  if cardinality(v_paths) = 0 then perform runningbom_private.fail('NOT_FOUND', '사진 없음'); end if;
  return jsonb_build_object('removed', to_jsonb(v_paths));
end $$;
revoke all on function public.remove_feed_photo(uuid) from public, anon, authenticated;
grant execute on function public.remove_feed_photo(uuid) to authenticated;

-- 5. 피드 목록 2판(회원만) — list_feed 와 같은 인자 · 같은 거름(ov13 ④ 그대로 옮김) + 사진 첫 장 · 기록 id(내 글만) · 저절로 표시.
--    더한 거름 하나: 내가 신고한 글(열린 신고)은 내 목록에서 빠짐(숨김).
create or replace function public.list_feed2(
  p_scope text default 'all', p_region text default null, p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, author_id uuid, author_nickname text, author_color text, body text, topic text, region text,
  created_at timestamptz, edited_at timestamptz, run_km numeric, run_sec integer, run_pace_sec integer,
  cheer_count integer, comment_count integer, cheered boolean, mine boolean,
  activity_id uuid, auto_posted boolean, photo jsonb
)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if coalesce(p_scope, 'all') not in ('all', 'region', 'rooms', 'mine') or (p_scope = 'region' and p_region is null) then
    perform runningbom_private.fail('INVALID_INPUT', '보기 확인');
  end if;
  return query
  select p.id, p.author_id, pr.nickname, pr.avatar_color, p.body, p.topic, p.region, p.created_at, p.edited_at,
         p.run_km, p.run_sec, p.run_pace_sec,
         (select count(*)::integer from public.reactions r where r.post_id = p.id and r.kind = 'CHEER'),
         (select count(*)::integer from public.comments c where c.post_id = p.id and c.status = 'ACTIVE' and public.can_view_user(c.author_id)),
         exists (select 1 from public.reactions r where r.post_id = p.id and r.user_id = v_uid and r.kind = 'CHEER'),
         p.author_id = v_uid,
         case when p.author_id = v_uid then p.activity_id end,     -- 기록 id 는 내 글에서만(남의 기록 id 는 안 보임)
         p.auto_posted,
         (select jsonb_build_object('object_path', m.object_path, 'width', m.width, 'height', m.height, 'alt', m.alt)
            from public.post_media m where m.post_id = p.id order by m.position limit 1)
    from public.posts p
    join public.profiles pr on pr.user_id = p.author_id
   where p.status = 'ACTIVE'
     and (p.visibility = 'PUBLIC' or p.author_id = v_uid)
     and p.visibility <> 'CREW'
     and public.can_view_user(p.author_id)
     and not exists (select 1 from public.reports x where x.reporter_id = v_uid and x.target_type = 'POST' and x.target_id = p.id
                      and x.status in ('OPEN', 'REVIEWING'))
     and (p_before is null or (p.created_at, p.id) < (p_before, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
     and case coalesce(p_scope, 'all')
           when 'mine' then p.author_id = v_uid
           when 'region' then p.region = p_region
           when 'rooms' then exists (select 1 from public.chat_members a join public.chat_members b on b.room_id = a.room_id
                                      where a.user_id = v_uid and b.user_id = p.author_id)
           else true end
   order by p.created_at desc, p.id desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
end $$;
revoke all on function public.list_feed2(text, text, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.list_feed2(text, text, timestamptz, uuid, integer) to authenticated;

commit;
