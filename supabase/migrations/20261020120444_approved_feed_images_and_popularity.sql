-- Applied 20261020120444. Private originals use the post visibility/RLS boundary.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('runningbom-posts','runningbom-posts',false,3145728,array['image/jpeg'])
on conflict(id) do nothing;

create table public.post_media (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 position smallint not null check(position between 0 and 5),
 width integer not null check(width between 1 and 2048),
 height integer not null check(height between 1 and 2048),
 byte_size integer not null check(byte_size between 1 and 3145728),
 alt text not null default '' check(char_length(alt)<=200),
 created_at timestamptz not null default now(),
 unique(post_id,position),
 check(object_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
 check(split_part(object_path,'/',1)=author_id::text),
 check(split_part(object_path,'/',2)=post_id::text)
);
create index post_media_post_idx on public.post_media(post_id,position);
alter table public.post_media enable row level security;
grant select on public.post_media to anon,authenticated;
grant insert,delete on public.post_media to authenticated;
create policy post_media_read on public.post_media for select to anon,authenticated
using(exists(select 1 from public.posts p where p.id=post_id and p.status='ACTIVE' and p.visibility='PUBLIC'));
create policy post_media_owner_insert on public.post_media for insert to authenticated
with check(author_id=(select auth.uid()) and runningbom_private.member_can_write()
 and exists(select 1 from public.posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.status='ACTIVE'));
create policy post_media_owner_delete on public.post_media for delete to authenticated
using(author_id=(select auth.uid()));

-- Validate the uploaded object inside a non-callable trigger, avoiding a cyclic
-- post_media -> storage policy -> post_media dependency. No privilege escalation RPC.
create function runningbom_private.validate_post_media_object() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.author_id is distinct from auth.uid() or not runningbom_private.member_can_write() then raise exception 'verified owner required';end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='runningbom-posts' and o.name=new.object_path and (o.metadata->>'size')::bigint=new.byte_size and o.metadata->>'mimetype'='image/jpeg') then raise exception 'verified uploaded image required';end if;
 return new;
end$$;
revoke all on function runningbom_private.validate_post_media_object() from public,anon,authenticated;
create trigger post_media_object_guard before insert on public.post_media for each row execute function runningbom_private.validate_post_media_object();

create policy runningbom_photo_upload on storage.objects for insert to authenticated
with check(bucket_id='runningbom-posts'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
 and runningbom_private.member_can_write()
 and exists(select 1 from public.posts p where p.id::text=(storage.foldername(name))[2] and p.author_id=(select auth.uid()) and p.status='ACTIVE'));
create policy runningbom_photo_read on storage.objects for select to anon,authenticated
using(bucket_id='runningbom-posts' and (
 (storage.foldername(name))[1]=(select auth.uid())::text
 or exists(select 1 from public.post_media m where m.object_path=name)));
create policy runningbom_photo_delete on storage.objects for delete to authenticated
using(bucket_id='runningbom-posts' and (storage.foldername(name))[1]=(select auth.uid())::text);

-- Append a column; do not reorder the existing public view contract.
create or replace view public.public_posts with (security_invoker=true) as
select p.id,p.author_id,pr.nickname as author_nickname,p.body,p.kind,p.visibility,
 p.created_at,p.edited_at,
 coalesce((select jsonb_object_agg(grouped.kind,grouped.reaction_count)
 from (select r.kind,count(*)::integer as reaction_count from public.reactions r where r.post_id=p.id group by r.kind) grouped),'{}'::jsonb) as reaction_counts,
 (select count(*)::integer from public.comments c where c.post_id=p.id and c.status='ACTIVE') as comment_count,
 p.topic,p.region,h.handle as author_handle,
 coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'object_path',m.object_path,'width',m.width,'height',m.height,'alt',m.alt) order by m.position) from public.post_media m where m.post_id=p.id),'[]'::jsonb) as media
from public.posts p join public.profiles pr on pr.user_id=p.author_id
left join public.member_handles h on h.user_id=p.author_id
where p.status='ACTIVE' and p.visibility='PUBLIC';
grant select on public.public_posts to anon,authenticated;

-- No market-wide claims: deidentified first-party unique saves, minimum 3.
-- The small aggregate is the only output; never expose individual saved_items.
create function runningbom_private.shoe_popularity()
returns table(item_id text,rank bigint,saves bigint)
language sql stable security definer set search_path=''
as $$
 select ranked.item_id,row_number() over(order by ranked.saves desc,ranked.item_id),ranked.saves
 from (select s.item_id,count(distinct s.user_id) as saves
 from public.saved_items s join public.profiles p on p.user_id=s.user_id
 where s.kind='shoe' and s.created_at>=now()-interval '30 days'
 and p.profile_visibility='PUBLIC'
 group by s.item_id having count(distinct s.user_id)>=3) ranked
 order by ranked.saves desc,ranked.item_id limit 200
$$;
revoke all on function runningbom_private.shoe_popularity() from public;
grant usage on schema runningbom_private to anon,authenticated;
grant execute on function runningbom_private.shoe_popularity() to anon,authenticated;
create function public.runningbom_shoe_popularity()
returns table(item_id text,rank bigint,saves bigint)
language sql stable security invoker set search_path=''
as $$select * from runningbom_private.shoe_popularity()$$;
revoke all on function public.runningbom_shoe_popularity() from public;
grant execute on function public.runningbom_shoe_popularity() to anon,authenticated;
