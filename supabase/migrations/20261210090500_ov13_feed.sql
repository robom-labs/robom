-- ov13 ⑥ 피드: 글쓰기(300자 + 달린 기록 한 줄) · 응원 · 댓글 · 지우기 · 목록 (기획 피드, 12/9 meet.md 3장)
--
-- 새 표를 만들지 않고 앱 0.23.8 이 이미 쓰는 posts · comments · reactions · reports 위에 서버 함수만 더한다
-- (앱과 웹이 같은 피드를 보게). 이미 있는 지킴이: 글 1분 3개 · 같은 글 1시간 · 댓글 1분 10개(guard_social_insert),
-- 소통 규칙 동의(require_community_rules), 신고 1시간 10개 · 서로 다른 3명이면 자동 가림(submit_report · quarantine_reported_content),
-- 차단한 사이는 안 보임(can_view_user).
-- 더하는 것: posts 에 달린 기록 칸 4개 · 글·댓글 연락처 자동 가림(톡방과 같은 거름, 앱 글에도) · 화면용 서버 함수 7개.
-- 되돌리기: supabase/rollback/20261210090500_ov13_feed_down.sql
begin;

alter table public.posts
  add column if not exists run_km numeric(6, 2) check (run_km is null or run_km between 0 and 300),
  add column if not exists run_sec integer check (run_sec is null or run_sec between 60 and 86400),
  add column if not exists run_pace_sec integer check (run_pace_sec is null or run_pace_sec between 60 and 3600),
  add column if not exists activity_id uuid references public.activities(id) on delete set null;
create index if not exists posts_activity_idx on public.posts(activity_id) where activity_id is not null;

-- 1. 연락처 자동 가림(전화·이메일·메신저 아이디 등 — 톡방의 mask_contacts 그대로). 원문은 운영만 보는 masked_originals 에.
--    masked_originals 가 받는 표 이름에 posts·comments 더하기(넓히기만).
alter table runningbom_private.masked_originals drop constraint if exists masked_originals_source_table_check;
alter table runningbom_private.masked_originals add constraint masked_originals_source_table_check
  check (source_table in ('chat_messages', 'chat_rooms', 'meetups', 'posts', 'comments'));
create or replace function runningbom_private.mask_social_body() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from runningbom_private.mask_and_log(tg_table_name, new.id::text, 'body', new.author_id, new.body);
  new.body := r.o_text;
  return new;
end $$;
revoke all on function runningbom_private.mask_social_body() from public, anon, authenticated;
-- 이름이 zz_ 로 시작 → 같은 때의 다른 트리거(규칙 동의·도배 막기) 뒤에 돎
drop trigger if exists zz_mask_contacts on public.posts;
create trigger zz_mask_contacts before insert or update of body on public.posts
  for each row execute function runningbom_private.mask_social_body();
drop trigger if exists zz_mask_contacts on public.comments;
create trigger zz_mask_contacts before insert or update of body on public.comments
  for each row execute function runningbom_private.mask_social_body();

-- 2. 쓰기 전 확인(코드로 돌려주려고 — 트리거도 같은 것을 다시 봄)
create or replace function runningbom_private.require_feed_writer() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from public.member_handles where user_id = v_uid) or not exists (select 1 from public.profiles where user_id = v_uid) then
    perform runningbom_private.fail('PROFILE_REQUIRED', '가입 마무리 필요');
  end if;
  if runningbom_private.is_sanctioned(v_uid) then perform runningbom_private.fail('SANCTIONED', '이용 제한 중'); end if;
  if not exists (select 1 from public.user_consents c where c.user_id = v_uid and c.consent_type = 'COMMUNITY_RULES' and c.consent_version = '2026-10-18' and c.action = 'ACCEPTED'
       and not exists (select 1 from public.user_consents r where r.user_id = c.user_id and r.consent_type = c.consent_type and r.consent_version = c.consent_version
                        and r.action = 'REVOKED' and r.occurred_at >= c.occurred_at)) then
    perform runningbom_private.fail('RULES_REQUIRED', '소통 규칙 동의 필요');
  end if;
  return v_uid;
end $$;
revoke all on function runningbom_private.require_feed_writer() from public, anon, authenticated;

-- 3. 글쓰기. 달린 기록을 붙이면(p_activity_id = 내 기록) 거리·시간·페이스를 기록에서 가져옴. 아니면 p_run_km·p_run_sec(선택).
--    돌려주는 값: { id, masked, warning }  warning = '연락처는 톡방 안에서만' (가려졌을 때)
create or replace function public.create_feed_post(
  p_body text, p_topic text default null, p_region text default null,
  p_activity_id uuid default null, p_run_km numeric default null, p_run_sec integer default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_body text := trim(coalesce(p_body, '')); v_km numeric := p_run_km; v_sec integer := p_run_sec; v_id uuid; v_saved text; n integer;
begin
  v_uid := runningbom_private.require_feed_writer();
  if char_length(v_body) not between 1 and 300
     or (p_topic is not null and p_topic not in ('러닝일상', '대회후기', '러닝화', '질문', '응원'))
     or (p_region is not null and p_region not in ('서울','경기','인천','부산','대구','대전','광주','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'))
     or (v_km is not null and (v_km < 0 or v_km > 300)) or (v_sec is not null and v_sec not between 60 and 86400) then
    perform runningbom_private.fail('INVALID_INPUT', '글 300자까지');
  end if;
  if p_activity_id is not null then
    select a.distance_km, coalesce(a.duration_sec, a.duration_minutes * 60) into v_km, v_sec from public.activities a where a.id = p_activity_id and a.user_id = v_uid;
    if not found then perform runningbom_private.fail('NOT_FOUND', '기록 없음'); end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 1));
  select count(*) into n from public.posts where author_id = v_uid and created_at > now() - interval '1 minute';
  if n >= 3 then perform runningbom_private.fail('POST_RATE_LIMIT', '잠시 쉬었다 올려 주세요'); end if;
  select count(*) into n from public.posts where author_id = v_uid and created_at > now() - interval '1 day';
  if n >= 30 then perform runningbom_private.fail('POST_RATE_LIMIT', '오늘은 글을 더 올릴 수 없어요'); end if;
  if exists (select 1 from public.posts where author_id = v_uid and body = v_body and created_at > now() - interval '1 hour') then
    perform runningbom_private.fail('POST_DUPLICATE', '같은 글이 이미 있어요');
  end if;
  insert into public.posts(author_id, kind, body, visibility, topic, region, run_km, run_sec, run_pace_sec, activity_id)
  values (v_uid, 'GENERAL', v_body, 'PUBLIC', p_topic, p_region, v_km, v_sec,
          case when v_km is not null and v_km >= 0.1 and v_sec is not null then least(3600, greatest(60, round(v_sec / v_km)::integer)) end, p_activity_id)
  returning id, body into v_id, v_saved;
  return jsonb_build_object('id', v_id, 'masked', v_saved is distinct from v_body,
                            'warning', case when v_saved is distinct from v_body then '연락처는 톡방 안에서만' end);
end $$;
revoke all on function public.create_feed_post(text, text, text, uuid, numeric, integer) from public, anon, authenticated;
grant execute on function public.create_feed_post(text, text, text, uuid, numeric, integer) to authenticated;

-- 4. 피드 목록(회원만). p_scope: all(전체) · region(p_region 시·도) · rooms(내 톡방 사람) · mine(내 글)
--    나눠 받기: 마지막 줄의 created_at·id 를 p_before·p_before_id 로. 한 번에 최대 50.
create or replace function public.list_feed(
  p_scope text default 'all', p_region text default null, p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 20
) returns table (
  id uuid, author_id uuid, author_nickname text, author_color text, body text, topic text, region text,
  created_at timestamptz, edited_at timestamptz, run_km numeric, run_sec integer, run_pace_sec integer,
  cheer_count integer, comment_count integer, cheered boolean, mine boolean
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
         p.author_id = v_uid
    from public.posts p
    join public.profiles pr on pr.user_id = p.author_id
   where p.status = 'ACTIVE'
     and (p.visibility = 'PUBLIC' or p.author_id = v_uid)
     and p.visibility <> 'CREW'
     and public.can_view_user(p.author_id)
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
revoke all on function public.list_feed(text, text, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.list_feed(text, text, timestamptz, uuid, integer) to authenticated;

-- 5. 응원(한 번 누르면 켜짐, 다시 누르면 꺼짐 — p_on 으로 정함). 하루 300번.
create or replace function public.cheer_post(p_post_id uuid, p_on boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); n integer;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.can_interact_with_post(p_post_id) then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  if coalesce(p_on, true) then
    select count(*) into n from public.reactions where user_id = v_uid and created_at > now() - interval '1 day';
    if n >= 300 then perform runningbom_private.fail('CHEER_RATE_LIMIT', '오늘 응원은 여기까지'); end if;
    insert into public.reactions(post_id, user_id, kind) values (p_post_id, v_uid, 'CHEER')
    on conflict (post_id, user_id) do update set kind = 'CHEER', updated_at = now();
  else
    delete from public.reactions where post_id = p_post_id and user_id = v_uid and kind = 'CHEER';
  end if;
  return jsonb_build_object('cheered', coalesce(p_on, true),
    'cheer_count', (select count(*) from public.reactions where post_id = p_post_id and kind = 'CHEER'));
end $$;
revoke all on function public.cheer_post(uuid, boolean) from public, anon, authenticated;
grant execute on function public.cheer_post(uuid, boolean) to authenticated;

-- 6. 댓글(200자). 돌려주는 값: { id, masked, warning }
create or replace function public.add_feed_comment(p_post_id uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_body text := trim(coalesce(p_body, '')); v_id uuid; v_saved text; n integer;
begin
  v_uid := runningbom_private.require_feed_writer();
  if char_length(v_body) not between 1 and 200 then perform runningbom_private.fail('INVALID_INPUT', '댓글 200자까지'); end if;
  if not public.can_interact_with_post(p_post_id) then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 1));
  select count(*) into n from public.comments where author_id = v_uid and created_at > now() - interval '1 minute';
  if n >= 10 then perform runningbom_private.fail('COMMENT_RATE_LIMIT', '잠시 쉬었다 남겨 주세요'); end if;
  select count(*) into n from public.comments where author_id = v_uid and created_at > now() - interval '1 day';
  if n >= 200 then perform runningbom_private.fail('COMMENT_RATE_LIMIT', '오늘은 댓글을 더 남길 수 없어요'); end if;
  insert into public.comments(post_id, author_id, body) values (p_post_id, v_uid, v_body) returning id, body into v_id, v_saved;
  return jsonb_build_object('id', v_id, 'masked', v_saved is distinct from v_body,
                            'warning', case when v_saved is distinct from v_body then '연락처는 톡방 안에서만' end);
end $$;
revoke all on function public.add_feed_comment(uuid, text) from public, anon, authenticated;
grant execute on function public.add_feed_comment(uuid, text) to authenticated;

-- 7. 댓글 목록(오래된 것부터, p_after 로 더 보기). 차단한 사이의 댓글은 빠짐.
create or replace function public.list_feed_comments(p_post_id uuid, p_after timestamptz default null, p_limit integer default 50)
returns table (id uuid, post_id uuid, author_id uuid, author_nickname text, author_color text, body text, created_at timestamptz, edited_at timestamptz, mine boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.can_view_post(p_post_id) then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  return query
  select c.id, c.post_id, c.author_id, pr.nickname, pr.avatar_color, c.body, c.created_at, c.edited_at, c.author_id = v_uid
    from public.comments c join public.profiles pr on pr.user_id = c.author_id
   where c.post_id = p_post_id and c.status = 'ACTIVE' and public.can_view_user(c.author_id)
     and (p_after is null or c.created_at > p_after)
   order by c.created_at, c.id
   limit least(greatest(coalesce(p_limit, 50), 1), 100);
end $$;
revoke all on function public.list_feed_comments(uuid, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.list_feed_comments(uuid, timestamptz, integer) to authenticated;

-- 8. 내 글·댓글 지우기(보이지 않게. 운영 기록은 남음)
create or replace function public.delete_feed_post(p_post_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  update public.posts set status = 'AUTHOR_DELETED', edited_at = now() where id = p_post_id and author_id = auth.uid() and status = 'ACTIVE';
  if not found then perform runningbom_private.fail('NOT_FOUND', '글 없음'); end if;
  return true;
end $$;
revoke all on function public.delete_feed_post(uuid) from public, anon, authenticated;
grant execute on function public.delete_feed_post(uuid) to authenticated;

create or replace function public.delete_feed_comment(p_comment_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  update public.comments set status = 'AUTHOR_DELETED', edited_at = now() where id = p_comment_id and author_id = auth.uid() and status = 'ACTIVE';
  if not found then perform runningbom_private.fail('NOT_FOUND', '댓글 없음'); end if;
  return true;
end $$;
revoke all on function public.delete_feed_comment(uuid) from public, anon, authenticated;
grant execute on function public.delete_feed_comment(uuid) to authenticated;

commit;
