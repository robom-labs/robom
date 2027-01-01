-- 20261228092000 되돌리기. 이미 취소된 참석과 뗀 방 연결은 안 돌아옴(다시 참석하면 됨).
begin;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'runningbom-meet-part-ways';
  end if;
end $$;
drop trigger if exists meet_join_gate on public.meetup_members;
drop function if exists runningbom_private.meet_join_gate(), runningbom_private.meet_part_ways(timestamptz), runningbom_private.meet_barred(uuid, uuid, timestamptz);
commit;
