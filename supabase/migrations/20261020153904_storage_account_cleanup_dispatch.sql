-- 저장소 사본: 프로젝트 주소는 <project-ref> 로 가림(사이트 규칙 '프로젝트 주소는 빌드 값으로만'). 운영에는 2026-10-20 에 이미 들어가 있음 — 이 파일을 다시 넣지 말 것.
-- Applied 20261020153904. Use the Storage API, never SQL object-row deletion.
create extension if not exists pg_net;
revoke all on net.http_request_queue,net._http_response from public,anon,authenticated;
alter table public.deletion_jobs add column worker_claimed_at timestamptz;
create table runningbom_private.storage_deletion_capabilities(
 job_id uuid primary key references public.deletion_jobs(id) on delete cascade,
 token_hash text not null check(token_hash ~ '^[a-f0-9]{64}$'),expires_at timestamptz not null
);
alter table runningbom_private.storage_deletion_capabilities enable row level security;
revoke all on runningbom_private.storage_deletion_capabilities from public,anon,authenticated;
grant usage on schema runningbom_private to service_role;
grant select,update,delete on runningbom_private.storage_deletion_capabilities to service_role;

create function public.runningbom_claim_storage_deletion(next_job_id uuid,next_capability text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare target record;
begin
 if current_user<>'service_role' or next_capability is null or next_capability !~ '^[a-f0-9]{64}$' then return null;end if;
 select j.id,j.user_id into target from public.deletion_jobs j
 join runningbom_private.storage_deletion_capabilities c on c.job_id=j.id
 where j.id=next_job_id and j.status='REQUESTED' and j.attempts between 1 and 5
 and c.expires_at>now() and c.token_hash=encode(extensions.digest(next_capability,'sha256'),'hex')
 for update of j,c;
 if not found then return null;end if;
 update public.deletion_jobs set status='PROCESSING',worker_claimed_at=now() where id=target.id;
 delete from runningbom_private.storage_deletion_capabilities where job_id=target.id;
 return jsonb_build_object('job_id',target.id,'user_id',target.user_id);
end;$$;
revoke all on function public.runningbom_claim_storage_deletion(uuid,text) from public,anon,authenticated;
grant execute on function public.runningbom_claim_storage_deletion(uuid,text) to service_role;

create or replace function runningbom_private.process_account_deletions() returns jsonb
language plpgsql security definer set search_path='' as $$
declare j record;done_count integer:=0;failed_count integer:=0;queued_count integer:=0;capability text;
begin
 update public.deletion_jobs set status='FAILED'
 where status='PROCESSING' and worker_claimed_at<now()-interval '10 minutes';
 for j in select id,user_id,attempts from public.deletion_jobs
 where status in ('REQUESTED','FAILED') and next_attempt_at<=now()
 and (attempts<5 or not exists(select 1 from runningbom_private.review_queue q where q.target_type='ACCOUNT_DELETE' and q.target_id=deletion_jobs.id))
 order by requested_at for update skip locked limit 10
 loop
  if j.attempts>=5 then
   update public.deletion_jobs set status='FAILED' where id=j.id;
   insert into runningbom_private.review_queue(target_type,target_id,reason)
   values('ACCOUNT_DELETE',j.id,'계정 삭제 5회 실패: Storage API·연결 상태 확인 필요') on conflict do nothing;
   failed_count:=failed_count+1;continue;
  end if;
  begin
   if exists(select 1 from storage.objects where owner_id=j.user_id::text or owner=j.user_id) then
    capability:=encode(extensions.gen_random_bytes(32),'hex');
    insert into runningbom_private.storage_deletion_capabilities(job_id,token_hash,expires_at)
    values(j.id,encode(extensions.digest(capability,'sha256'),'hex'),now()+interval '30 minutes')
    on conflict(job_id) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at;
    update public.deletion_jobs set status='REQUESTED',attempts=attempts+1,worker_claimed_at=null,
    next_attempt_at=now()+interval '15 minutes'*power(2,j.attempts) where id=j.id;
    perform net.http_post(url:='https://<project-ref>.supabase.co/functions/v1/process-deletion-jobs',
    headers:='{"Content-Type":"application/json"}'::jsonb,
    body:=jsonb_build_object('jobId',j.id,'capability',capability),timeout_milliseconds:=30000);
    queued_count:=queued_count+1;
   else
    update public.deletion_jobs set status='PROCESSING',attempts=attempts+1 where id=j.id;
    insert into public.audit_logs(actor_id,action,target_type,target_id,payload)
    values(null,'ACCOUNT_DELETION_EXECUTED','DELETION_JOB',j.id::text,'{}');
    delete from auth.users where id=j.user_id;done_count:=done_count+1;
   end if;
  exception when others then
   update public.deletion_jobs set status='FAILED',attempts=least(5,j.attempts+1),
   next_attempt_at=now()+interval '15 minutes'*power(2,j.attempts) where id=j.id;
   failed_count:=failed_count+1;
  end;
 end loop;
 return jsonb_build_object('completed',done_count,'failed',failed_count,'queued',queued_count);
end;$$;
revoke all on function runningbom_private.process_account_deletions() from public,anon,authenticated;
