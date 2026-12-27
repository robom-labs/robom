-- 톡 사진 지우기 일꾼 시험 — 꺼짐, 한 번 쓰는 표, 탈퇴를 기다리는 사람의 사진. 끝은 rollback.
begin;
create schema if not exists net;
create temp table sent(body jsonb);
create or replace function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds integer) returns bigint language sql as $$ insert into pg_temp.sent values (body); select 1::bigint $$;
create function pg_temp.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;
do $$
declare t text; u uuid := '00000000-0000-4000-8000-000000000091';
begin
  perform pg_temp.ok(not runningbom_private.talk_photo_trash_tick() and not exists (select 1 from pg_temp.sent), '주소가 없으면 부르지 않음');
  update runningbom_private.talk_photo_worker set url = 'https://example.test/f';
  perform pg_temp.ok(runningbom_private.talk_photo_trash_tick(), '주소가 있으면 부름');
  select body ->> 'capability' into t from pg_temp.sent;
  perform pg_temp.ok((select token_hash <> t from runningbom_private.talk_photo_worker), 'DB 에는 해시만');
  perform pg_temp.ok(not public.photo_trash_claim(repeat('0', 64)) and not public.photo_trash_claim(null), '틀린 표는 안 됨');
  perform pg_temp.ok(public.photo_trash_claim(t), '맞는 표는 됨');
  perform pg_temp.ok(not public.photo_trash_claim(t), '같은 표를 두 번은 안 됨');
  perform runningbom_private.talk_photo_trash_tick();
  update runningbom_private.talk_photo_worker set expires_at = now() - interval '1 second';
  select body ->> 'capability' into t from pg_temp.sent where body ->> 'capability' <> t;
  perform pg_temp.ok(not public.photo_trash_claim(t), '때가 지난 표는 안 됨');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.photo_trash_claim(text)', 'execute')
    and not has_function_privilege('anon', 'public.photo_trash_take(integer)', 'execute')
    and has_function_privilege('service_role', 'public.photo_trash_claim(text)', 'execute')
    and not has_table_privilege('authenticated', 'runningbom_private.talk_photo_worker', 'select'), '회원은 부르거나 볼 수 없음');
  insert into auth.users(id, email) values (u, 'worker-test@example.test');
  insert into storage.objects(bucket_id, name) values ('runningbom-talk', u || '/r/a.jpg'), ('runningbom-posts', u || '/r/b.jpg');
  perform pg_temp.ok(not exists (select 1 from public.photo_trash_take(500) x where x like u || '/%'), '탈퇴하지 않은 사람의 갓 올린 것은 그대로');
  insert into public.deletion_jobs(user_id, status) values (u, 'REQUESTED');
  perform pg_temp.ok((select array_agg(x) from public.photo_trash_take(500) x where x like u || '/%') = array[u || '/r/a.jpg'], '탈퇴를 기다리면 톡 사진 통의 것만 지울 목록에');
  raise notice 'ALL PASS';
end $$;
rollback;
