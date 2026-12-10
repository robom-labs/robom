-- Applied 20261020122540. Whole-list updates are atomic, including removals.
create or replace function public.runningbom_set_saved_items(next_kind text,next_ids text[])
returns void language plpgsql security invoker set search_path='' as $$
declare owner_id uuid := auth.uid();
begin
 if owner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if next_kind is null or next_kind not in ('race','shoe') or next_ids is null or cardinality(next_ids)>500
   or exists(select 1 from unnest(next_ids) id where id is null or id !~ '^[a-zA-Z0-9_-]{1,150}$')
 then raise exception 'Invalid saved item list' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text||':'||next_kind,0));
 delete from public.saved_items where user_id=owner_id and kind=next_kind and not(item_id=any(next_ids));
 insert into public.saved_items(user_id,kind,item_id)
  select owner_id,next_kind,id from (select distinct unnest(next_ids) id) items
  on conflict(user_id,kind,item_id) do nothing;
end;$$;
revoke all on function public.runningbom_set_saved_items(text,text[]) from public,anon;
grant execute on function public.runningbom_set_saved_items(text,text[]) to authenticated;
