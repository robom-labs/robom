-- Applied 20261020161842. Keep the same roles, commands and row predicates. Only cache the request's
-- row-independent auth.uid() value; do not cache row-dependent permission helpers.
set lock_timeout='2s';
set statement_timeout='15s';
do $$declare p record;using_expr text;check_expr text;statement text;
begin
 for p in select * from pg_policies where schemaname='public' and tablename in
 ('profiles','profile_private','user_settings','user_consents','saved_items',
  'posts','comments','reactions','post_media','blocks','deletion_jobs')
 loop
  using_expr:=p.qual;check_expr:=p.with_check;
  -- Already-wrapped policies stay byte-for-byte unchanged. This intentionally
  -- skips mixed future predicates rather than rewriting a nested subquery.
  if using_expr is not null and using_expr like '%auth.uid()%' and using_expr not ilike '%select%auth.uid()%' then
   using_expr:=replace(using_expr,'auth.uid()','(select auth.uid())');
  end if;
  if check_expr is not null and check_expr like '%auth.uid()%' and check_expr not ilike '%select%auth.uid()%' then
   check_expr:=replace(check_expr,'auth.uid()','(select auth.uid())');
  end if;
  if using_expr is distinct from p.qual or check_expr is distinct from p.with_check then
   statement:=format('alter policy %I on %I.%I',p.policyname,p.schemaname,p.tablename);
   if using_expr is not null then statement:=statement||' using ('||using_expr||')';end if;
   if check_expr is not null then statement:=statement||' with check ('||check_expr||')';end if;
   execute statement;
  end if;
 end loop;
end;$$;
-- These cover own-feed filtering and account-deletion cascades, including
-- soft-deleted rows. Existing public/topic/region cursor indexes are preserved.
create index if not exists posts_author_cursor_idx on public.posts(author_id,created_at desc,id desc);
create index if not exists comments_author_idx on public.comments(author_id);
create index if not exists post_media_author_idx on public.post_media(author_id);
create index if not exists reactions_user_idx on public.reactions(user_id);
create index if not exists blocks_blocked_idx on public.blocks(blocked_id);
reset statement_timeout;
reset lock_timeout;
