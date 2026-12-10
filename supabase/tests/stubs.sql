-- 오프라인 확인용 Supabase 흉내(실제 DB 아님)
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create schema extensions; create schema storage;
create table auth.users(id uuid primary key, email text, aud text, role text, email_confirmed_at timestamptz,
  phone_confirmed_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(),
  deleted_at timestamptz, banned_until timestamptz);
create table auth.identities(id uuid default gen_random_uuid() primary key, provider_id text not null, user_id uuid not null references auth.users on delete cascade, identity_data jsonb not null, provider text not null, unique(provider_id, provider));  -- 운영 Supabase 와 같은 not null 칸(12/7 운영 시험에서 provider_id 빠짐 오류)
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema extensions to anon, authenticated, service_role;
create table storage.objects(owner_id text, owner uuid);
drop table storage.objects;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid, owner_id text, metadata jsonb);
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
grant usage on schema storage to anon, authenticated, service_role;
-- Realtime 흉내(ov13 ⑧ 방 채널 정책 확인용): 운영 Supabase 의 realtime.messages · realtime.topic() · realtime.broadcast_changes 와 같은 이름·인자.
create schema realtime;
create table realtime.messages(id bigserial primary key, topic text not null, extension text not null, event text, payload jsonb, private boolean default true, inserted_at timestamptz not null default now());
alter table realtime.messages enable row level security;
grant usage on schema realtime to anon, authenticated;
grant select on realtime.messages to authenticated;
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$;
grant execute on function realtime.topic() to anon, authenticated;
create function realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text default 'ROW')
returns void language plpgsql security definer as $$
begin
  insert into realtime.messages(topic, extension, event, payload) values (topic_name, 'broadcast', event_name,
    jsonb_build_object('operation', operation, 'table', table_name, 'schema', table_schema, 'record', case when new is null then null else to_jsonb(new) end));
end $$;
