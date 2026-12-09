-- ov13 ① 회원 프로필: 손님(anon)은 회원 목록을 못 받게 · 새 회원은 비공개가 기본 (code-map S2, 피리님 결정 6 · 12/10)
--
-- 지금(바꾸기 전):
--   - 손님이 공개 열쇠만으로 profiles·public_profiles·member_handles 를 통째로 읽음 → 전 회원 닉네임·시군구·가입 시각·회원 번호.
--   - 로그인한 회원도 남의 profiles 줄 전체(동네·가입 시각·회원 번호)를 읽음(공개인 사람).
--   - profile_visibility 기본값이 PUBLIC.
-- 바꾼 뒤:
--   - 손님: profiles · public_profiles · member_handles 읽기 없음. 공개 글 목록(public_posts)은 그대로 보이되,
--     글쓴이 이름은 "공개 글을 쓴 사람"의 닉네임·손잡이만(아래 post_author).
--   - 회원: 남의 profiles 는 닉네임·색·공개 여부 4칸만(톡방·정모·피드에 이름을 띄우는 데 필요한 만큼), 차단한 사이는 안 보임.
--     자기소개·배지·동네 보이기 설정은 공개(PUBLIC)로 둔 사람만 public_profiles 로.
--     동네(region_*)·가입 시각·회원 번호는 본인만(get_signup_state 등 서버 함수로).
--   - 새 회원 기본값 PRIVATE. 이미 있는 회원의 값은 바꾸지 않음(더하기만). 바꾸려면 APPLY.md 의 "선택" 단계.
-- 되돌리기: supabase/rollback/20261210090000_ov13_profiles_privacy_down.sql
begin;

-- 1. 새 회원은 비공개가 기본
alter table public.profiles alter column profile_visibility set default 'PRIVATE';

-- 2. 본인이 공개 범위를 바꾸는 창구(직접 update 도 열 권한 안에서 되지만, 화면은 이것 하나만 쓰게)
create or replace function public.set_profile_privacy(p_profile_visibility text default null, p_neighborhood_visibility text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r record;
begin
  if v_uid is null or not runningbom_private.member_can_write() then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if p_profile_visibility is not null and p_profile_visibility not in ('PUBLIC', 'CREW', 'PRIVATE') then
    perform runningbom_private.fail('INVALID_INPUT', '공개 범위 확인');
  end if;
  if p_neighborhood_visibility is not null and p_neighborhood_visibility not in ('DONG', 'SIGUNGU', 'MARK_ONLY', 'PRIVATE') then
    perform runningbom_private.fail('INVALID_INPUT', '동네 공개 범위 확인');
  end if;
  update public.profiles
     set profile_visibility = coalesce(p_profile_visibility, profile_visibility),
         neighborhood_visibility = coalesce(p_neighborhood_visibility, neighborhood_visibility),
         updated_at = now()
   where user_id = v_uid
  returning profile_visibility, neighborhood_visibility into r;
  if not found then perform runningbom_private.fail('PROFILE_REQUIRED', '가입 마무리 필요'); end if;
  return jsonb_build_object('profile_visibility', r.profile_visibility, 'neighborhood_visibility', r.neighborhood_visibility);
end $$;
revoke all on function public.set_profile_privacy(text, text) from public, anon, authenticated;
grant execute on function public.set_profile_privacy(text, text) to authenticated;

-- 3. 공개 글의 글쓴이 이름(닉네임·손잡이). 공개 글이 하나라도 있는 사람만 돌려줌 → 이것으로 회원 목록을 뽑을 수 없음.
create or replace function runningbom_private.post_author(p_user uuid)
returns table (nickname text, handle text)
language sql stable security definer set search_path = '' as $$
  select pr.nickname, h.handle
    from public.profiles pr
    left join public.member_handles h on h.user_id = pr.user_id
   where pr.user_id = p_user
     and exists (select 1 from public.posts p where p.author_id = p_user and p.status = 'ACTIVE' and p.visibility = 'PUBLIC');
$$;
revoke all on function runningbom_private.post_author(uuid) from public, anon, authenticated;
grant execute on function runningbom_private.post_author(uuid) to anon, authenticated;

-- 4. 공개 프로필의 나머지 칸(자기소개·사진·배지·동네 보이기·가입 시각) — PUBLIC 으로 둔 사람만.
create or replace function runningbom_private.public_profile_extra(p_user uuid)
returns table (bio text, avatar_path text, featured_badge_id text, neighborhood_visibility text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select pr.bio, pr.avatar_path, pr.featured_badge_id, pr.neighborhood_visibility, pr.created_at
    from public.profiles pr
   where pr.user_id = p_user and pr.profile_visibility = 'PUBLIC' and public.can_view_user(p_user);
$$;
revoke all on function runningbom_private.public_profile_extra(uuid) from public, anon, authenticated;
grant execute on function runningbom_private.public_profile_extra(uuid) to authenticated;

-- 5. 손님: 회원 목록 읽기 없음
revoke select on public.profiles from anon;
revoke select on public.public_profiles from anon;
revoke select on public.member_handles from anon;

-- 6. 회원: 남의 줄은 4칸만(열 권한). 줄은 차단 사이가 아니면 보임(이름 띄우기용).
revoke select on public.profiles from authenticated;
grant select (user_id, nickname, avatar_color, profile_visibility) on public.profiles to authenticated;
drop policy if exists profiles_member_name_read on public.profiles;
create policy profiles_member_name_read on public.profiles for select to authenticated
  using ((select runningbom_private.member_can_write()) and public.can_view_user(user_id));

-- 7. public_profiles: 이름(user_id·nickname)은 회원끼리 보이고, 나머지 칸은 공개로 둔 사람만 채움(아니면 빈칸).
--    열 이름·순서·형은 그대로(앱 0.23.8 이 user_id·nickname 을 읽음).
create or replace view public.public_profiles with (security_invoker = true) as
select p.user_id, p.nickname, x.bio, x.avatar_path, x.featured_badge_id, x.neighborhood_visibility, x.created_at
  from public.profiles p
  left join lateral runningbom_private.public_profile_extra(p.user_id) x on true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;

-- 8. public_posts: 글쓴이 이름을 post_author 로(손님도 공개 글은 그대로, 프로필 공개 여부와 무관하게 이름이 붙음).
--    열 이름·순서·형은 20261022020038 과 같음.
create or replace view public.public_posts with (security_invoker = true) as
select p.id, p.author_id, a.nickname as author_nickname, p.body, p.kind, p.visibility, p.created_at, p.edited_at,
 coalesce((select jsonb_object_agg(grouped.kind, grouped.reaction_count) from (select r.kind, count(*)::integer as reaction_count from public.reactions r where r.post_id = p.id group by r.kind) grouped), '{}'::jsonb) as reaction_counts,
 (select count(*)::integer from public.comments c where c.post_id = p.id and c.status = 'ACTIVE') as comment_count,
 p.topic, p.region, a.handle as author_handle,
 coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'object_path', m.object_path, 'width', m.width, 'height', m.height, 'alt', m.alt) order by m.position) from public.post_media m where m.post_id = p.id), '[]'::jsonb) as media,
 p.context_key,
 case when ctx.kind = 'race' then jsonb_build_object('kind', 'race', 'raceId', ctx.race_id, 'raceDate', ctx.race_date, 'label', ctx.label)
 when ctx.kind = 'shoe' then jsonb_build_object('kind', 'shoe', 'shoeId', ctx.shoe_id, 'label', ctx.label) else null end as post_context
from public.posts p
cross join lateral runningbom_private.post_author(p.author_id) a
left join public.community_contexts ctx on ctx.context_key = p.context_key
where p.status = 'ACTIVE' and p.visibility = 'PUBLIC';
grant select on public.public_posts to anon, authenticated;

commit;
