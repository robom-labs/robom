-- 되돌리기 ① 20261210090000_ov13_profiles_privacy — 손님 읽기·전체 열 읽기를 12/7 상태로, 기본값 PUBLIC 으로.
-- 자료는 지우지 않음. (선택 단계로 기존 회원을 비공개로 바꿨다면 APPLY.md 의 "선택 되돌리기"도 따로)
begin;
alter table public.profiles alter column profile_visibility set default 'PUBLIC';
drop policy if exists profiles_member_name_read on public.profiles;
revoke select (user_id, nickname, avatar_color, profile_visibility) on public.profiles from authenticated;
grant select on public.profiles to anon, authenticated;
grant select on public.member_handles to anon, authenticated;
create or replace view public.public_profiles with (security_invoker = true) as
select user_id, nickname, bio, avatar_path, featured_badge_id, neighborhood_visibility, created_at
from public.profiles
where profile_visibility = 'PUBLIC';
grant select on public.public_profiles to anon, authenticated;
-- public_posts: 20261022020038 의 정의 그대로
create or replace view public.public_posts with (security_invoker=true) as
select p.id,p.author_id,pr.nickname as author_nickname,p.body,p.kind,p.visibility,p.created_at,p.edited_at,
 coalesce((select jsonb_object_agg(grouped.kind,grouped.reaction_count) from (select r.kind,count(*)::integer as reaction_count from public.reactions r where r.post_id=p.id group by r.kind) grouped),'{}'::jsonb) as reaction_counts,
 (select count(*)::integer from public.comments c where c.post_id=p.id and c.status='ACTIVE') as comment_count,
 p.topic,p.region,h.handle as author_handle,
 coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'object_path',m.object_path,'width',m.width,'height',m.height,'alt',m.alt) order by m.position) from public.post_media m where m.post_id=p.id),'[]'::jsonb) as media,
 p.context_key,
 case when ctx.kind='race' then jsonb_build_object('kind','race','raceId',ctx.race_id,'raceDate',ctx.race_date,'label',ctx.label)
 when ctx.kind='shoe' then jsonb_build_object('kind','shoe','shoeId',ctx.shoe_id,'label',ctx.label) else null end as post_context
from public.posts p join public.profiles pr on pr.user_id=p.author_id left join public.member_handles h on h.user_id=p.author_id
left join public.community_contexts ctx on ctx.context_key=p.context_key
where p.status='ACTIVE' and p.visibility='PUBLIC';
grant select on public.public_posts to anon, authenticated;
drop function if exists public.set_profile_privacy(text, text);
drop function if exists runningbom_private.public_profile_extra(uuid);
drop function if exists runningbom_private.post_author(uuid);
commit;
