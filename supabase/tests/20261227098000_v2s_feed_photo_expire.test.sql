-- 피드 사진 90일 시험. 꺼짐, 옛 앱 사진 그대로, 90일, 남은 파일, 탈퇴. 끝은 rollback.
begin;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
do $$
declare u uuid := '00000000-0000-4000-8000-000000000098'; v uuid := '00000000-0000-4000-8000-000000000099'; p uuid := gen_random_uuid(); q uuid := gen_random_uuid(); k text;
  n_old text; n_90 text; n_89 text; n_lost text; n_new text; n_v text; got text[];
begin
  alter table storage.objects add column if not exists created_at timestamptz default now();
  insert into auth.users(id, email) values (u, 'feed90-a@example.test'), (v, 'feed90-b@example.test');
  alter table public.posts disable trigger user; alter table public.post_media disable trigger user;
  insert into public.posts(id, author_id, body, kind) values (p, u, '글', 'GENERAL'), (q, u, '글 둘', 'GENERAL');
  n_old := u || '/' || p || '/' || gen_random_uuid() || '.jpg'; n_90 := u || '/' || q || '/' || gen_random_uuid() || '.jpg'; n_89 := u || '/' || p || '/' || gen_random_uuid() || '.jpg';
  n_lost := u || '/' || p || '/' || gen_random_uuid() || '.jpg'; n_new := u || '/' || p || '/' || gen_random_uuid() || '.jpg'; n_v := v || '/' || p || '/' || gen_random_uuid() || '.jpg';
  insert into storage.objects(bucket_id, name, created_at) values
    ('runningbom-posts', n_old, now() - interval '200 days'), ('runningbom-posts', n_90, now() - interval '91 days'), ('runningbom-posts', n_89, now() - interval '89 days'),
    ('runningbom-posts', n_lost, now() - interval '2 days'), ('runningbom-posts', n_new, now() - interval '1 hour'), ('runningbom-posts', n_v, now() - interval '3 hours');
  insert into public.post_media(post_id, author_id, object_path, position, width, height, byte_size) values
    (p, u, n_old, 0, 10, 10, 10), (q, u, n_90, 0, 10, 10, 10), (p, u, n_89, 1, 10, 10, 10);
  perform pg_temp.ok(not exists (select 1 from public.feed_photo_trash_take(500)), '언제부터인지 안 정했으면 아무것도 안 지움');
  update runningbom_private.talk_photo_worker set feed_from = now() - interval '100 days';
  select array_agg(x order by x) into got from public.feed_photo_trash_take(500) x where x like u || '/%' or x like v || '/%';
  perform pg_temp.ok(n_90 = any (got), '90일 지난 사진은 지울 것에');
  perform pg_temp.ok(n_lost = any (got), '글에 안 붙은 채 하루 지난 파일도');
  perform pg_temp.ok(not n_89 = any (got), '89일 된 사진은 그대로');
  perform pg_temp.ok(not n_new = any (got), '방금 올린 것은 그대로');
  perform pg_temp.ok(not n_old = any (got) and exists (select 1 from public.post_media where object_path = n_old), '정한 날 전에 옛 앱이 올린 사진은 그대로');
  perform pg_temp.ok(not exists (select 1 from public.post_media where object_path = n_90) and exists (select 1 from public.posts where id = q and status = 'ACTIVE'), '사진 줄은 없어지고 글은 남음');
  perform pg_temp.ok(n_90 in (select public.feed_photo_trash_take(500)), '파일 지우기가 실패했으면 다음에 다시 나옴');
  insert into public.deletion_jobs(user_id, status) values (v, 'REQUESTED');
  perform pg_temp.ok(n_v in (select public.feed_photo_trash_take(500)), '탈퇴를 기다리는 사람의 것');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.feed_photo_trash_take(integer)', 'execute')
    and not has_function_privilege('anon', 'public.feed_photo_trash_take(integer)', 'execute')
    and has_function_privilege('service_role', 'public.feed_photo_trash_take(integer)', 'execute'), '회원은 못 부름');
  raise notice 'ALL PASS';
end $$;
rollback;
