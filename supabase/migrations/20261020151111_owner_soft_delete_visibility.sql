-- Applied 20261020151111. Permit only the owner's AUTHOR_DELETED receipt.
-- PostgreSQL applies SELECT policies to an UPDATE's new tuple. The previous
-- ACTIVE-only rule rejected legitimate soft deletion with SQLSTATE 42501.
-- Public views remain ACTIVE-only; other users gain no read/write access.
create policy posts_owner_deleted_receipt on public.posts
for select to authenticated
using(author_id=(select auth.uid()) and status='AUTHOR_DELETED');
create policy comments_owner_deleted_receipt on public.comments
for select to authenticated
using(author_id=(select auth.uid()) and status='AUTHOR_DELETED');
