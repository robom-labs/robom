-- Applied 20261020154202. Recreate only an empty newly provisioned queue.
do $$begin if exists(select 1 from net.http_request_queue) or exists(select 1 from public.deletion_jobs) then raise exception 'Network queue is in use; defer namespace repair';end if;end$$;
drop extension pg_net;
create extension pg_net with schema extensions;
revoke all on net.http_request_queue,net._http_response from public,anon,authenticated;
