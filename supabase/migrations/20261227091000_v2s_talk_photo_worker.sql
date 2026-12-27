-- 톡 사진 지우기 일꾼을 부르는 쪽. 더하기만. 넣어도 꺼져 있음(주소가 비어 있고, 되풀이 예약도 만들지 않음).
-- 켜는 차례(talk.photo 를 켜기 전에):
--   1) Edge Function talk-photo-trash 를 verify_jwt=false 로 올림
--   2) update runningbom_private.talk_photo_worker set url = '<함수 주소>';
--   3) select cron.schedule('talk-photo-trash', '*/15 * * * *', 'select runningbom_private.talk_photo_trash_tick()');
--   4) 시험 사진 하나를 지워 목록(talk_photo_trash)이 비는지 본 뒤 talk.photo 를 켬
-- 되돌리기: supabase/rollback/20261227091000_v2s_talk_photo_worker_down.sql
begin;

create table if not exists runningbom_private.talk_photo_worker (
  one boolean primary key default true check (one),
  url text check (url is null or url ~ '^https://'),
  token_hash text check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz
);
insert into runningbom_private.talk_photo_worker(one) values (true) on conflict do nothing;
alter table runningbom_private.talk_photo_worker enable row level security;
revoke all on runningbom_private.talk_photo_worker from public, anon, authenticated;

-- 지울 것: 목록에 있는 것 + 90일 지난 것 + 보내지 않고 하루 지난 것 + 탈퇴를 기다리는 사람의 것(탈퇴 일꾼이 이 통을 몰라도 남지 않게).
create or replace function public.photo_trash_take(p_limit integer default 100) returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  perform runningbom_private.talk_photo_expire();
  insert into runningbom_private.talk_photo_trash(object_path)
  select o.name from storage.objects o where o.bucket_id = 'runningbom-talk' and (
    (coalesce((to_jsonb(o) ->> 'created_at')::timestamptz, now()) < now() - interval '1 day'
      and not exists (select 1 from runningbom_private.talk_photos f where f.object_path = o.name))
    or exists (select 1 from public.deletion_jobs j where j.user_id::text = split_part(o.name, '/', 1) and j.status in ('REQUESTED', 'PROCESSING', 'FAILED'))
  ) on conflict do nothing;
  return query update runningbom_private.talk_photo_trash t set tries = least(t.tries + 1, 30000)
    where t.object_path in (select x.object_path from runningbom_private.talk_photo_trash x order by x.tries, x.created_at limit least(greatest(coalesce(p_limit, 100), 1), 500) for update skip locked)
    returning t.object_path;
end $$;

-- 일꾼을 부름. 주소가 없으면 아무 일도 안 함. 표는 한 번만, 10분 안에만 쓸 수 있고 DB 에는 해시만 둠.
create or replace function runningbom_private.talk_photo_trash_tick() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_token text;
begin
  select url into v_url from runningbom_private.talk_photo_worker for update;
  if v_url is null then return false; end if;
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  update runningbom_private.talk_photo_worker set token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), expires_at = now() + interval '10 minutes';
  perform net.http_post(url := v_url, headers := '{"Content-Type":"application/json"}'::jsonb, body := jsonb_build_object('capability', v_token), timeout_milliseconds := 30000);
  return true;
end $$;
revoke all on function runningbom_private.talk_photo_trash_tick() from public, anon, authenticated;

create or replace function public.photo_trash_claim(p_capability text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_capability is null or p_capability !~ '^[a-f0-9]{64}$' then return false; end if;
  update runningbom_private.talk_photo_worker set token_hash = null, expires_at = null
    where expires_at > now() and token_hash = encode(sha256(convert_to(p_capability, 'UTF8')), 'hex');
  return found;
end $$;
revoke all on function public.photo_trash_claim(text), public.photo_trash_take(integer) from public, anon, authenticated;
grant execute on function public.photo_trash_claim(text), public.photo_trash_take(integer) to service_role;

commit;
