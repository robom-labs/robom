-- 피드 사진도 90일 뒤 파일을 지움(글은 남음). 더하기만. 넣어도 꺼져 있음(언제부터의 사진인지 안 정했으면 아무것도 안 돌려줌).
-- 옛 앱이 같은 통(runningbom-posts)에 올린 사진은 그때 90일을 알리지 않았으므로 건드리지 않는다. feed_from 뒤에 올린 것만.
-- 켜는 차례(피드를 켜기 전에): 20261227091000 의 일꾼을 켠 뒤
--   update runningbom_private.talk_photo_worker set feed_from = '<방침 시행일>';
-- 되돌리기: supabase/rollback/20261227098000_v2s_feed_photo_expire_down.sql
begin;

alter table runningbom_private.talk_photo_worker add column if not exists feed_from timestamptz;

-- 지울 피드 사진: 90일 지난 것 + 글이나 줄이 없어진 채 하루 지난 것 + 탈퇴를 기다리는 사람의 것.
-- 줄(post_media)을 먼저 지우므로 화면에서는 바로 사라지고, 파일 지우기가 실패하면 「줄이 없는 파일」로 다음 번에 다시 나온다(따로 적어 둘 표가 없음).
create or replace function public.feed_photo_trash_take(p_limit integer default 100) returns setof text
language plpgsql security definer set search_path = '' as $$
declare v_from timestamptz; v_paths text[];
begin
  select w.feed_from into v_from from runningbom_private.talk_photo_worker w;
  if v_from is null then return; end if;
  select array_agg(x.name) into v_paths from (
    select o.name from storage.objects o left join public.post_media m on m.object_path = o.name
    where o.bucket_id = 'runningbom-posts' and (to_jsonb(o) ->> 'created_at')::timestamptz >= v_from and (
      (to_jsonb(o) ->> 'created_at')::timestamptz < now() - interval '90 days'
      or (m.id is null and (to_jsonb(o) ->> 'created_at')::timestamptz < now() - interval '1 day')
      or exists (select 1 from public.deletion_jobs j where j.user_id::text = split_part(o.name, '/', 1) and j.status in ('REQUESTED', 'PROCESSING', 'FAILED')))
    order by random() limit least(greatest(coalesce(p_limit, 100), 1), 500)) x;
  if v_paths is null then return; end if;
  delete from public.post_media where object_path = any (v_paths);
  return query select unnest(v_paths);
end $$;
revoke all on function public.feed_photo_trash_take(integer) from public, anon, authenticated;
grant execute on function public.feed_photo_trash_take(integer) to service_role;

commit;
